from datetime import date
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
import io
from openpyxl import load_workbook
from app.database import get_db
from app.schemas.allocation import (
    AllocationOrderCreate, AllocationOrderOut, AllocationImportResult,
    AuditIn, AutoAllocateIn
)
from app.services import allocation_service
from app.services.export_service import build_daily_report_export, build_shipping_labels_export
from app.socket.manager import broadcast

router = APIRouter(prefix="/allocation", tags=["allocation"])


@router.get("/", response_model=list[AllocationOrderOut])
async def list_orders(
    order_date: date | None = None,
    order_type: str | None = None,
    audit_status: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    return await allocation_service.get_orders(db, order_date, order_type, audit_status)


@router.post("/import", response_model=AllocationImportResult)
async def import_orders_xlsx(
    file: UploadFile = File(...),
    order_type: str = "FP",
    order_date: date | None = None,
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    wb = load_workbook(io.BytesIO(content))
    ws = wb.active

    orders = []
    headers = [cell.value for cell in ws[1]]
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not any(row):
            continue
        row_dict = dict(zip(headers, row))
        try:
            order = AllocationOrderCreate(
                order_date=order_date or date.today(),
                order_type=order_type,
                sequence_no=int(row_dict.get("序號", 0)),
                customer_name=str(row_dict.get("客戶名稱", "")),
                unified_id=str(row_dict.get("統編", "")) or None,
                address=str(row_dict.get("地址", "")) or None,
                recipient=str(row_dict.get("收件人", "")) or None,
                phone=str(row_dict.get("電話", "")) or None,
                denomination=int(row_dict.get("面額", 0)),
                quantity=int(row_dict.get("數量", 0)),
                envelope_type=str(row_dict.get("信封類型", "")) or None,
            )
            orders.append(order)
        except (ValueError, TypeError) as e:
            raise HTTPException(status_code=422, detail=f"資料格式錯誤：{e}")

    result = await allocation_service.import_orders(db, orders, filename=file.filename)
    await broadcast("room:allocation", "allocation_updated", {"imported": result.inserted})
    return result


@router.post("/auto-allocate")
async def auto_allocate(data: AutoAllocateIn, db: AsyncSession = Depends(get_db)):
    result = await allocation_service.auto_allocate(db, data.order_date, data.order_type)
    await broadcast("room:allocation", "allocation_updated", result)
    return result


@router.post("/audit", response_model=AllocationOrderOut)
async def audit_order(data: AuditIn, db: AsyncSession = Depends(get_db)):
    try:
        order = await allocation_service.audit_order(db, data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    await broadcast("room:allocation", "allocation_updated", {"audited": order.id})
    await broadcast("room:inventory", "inventory_updated", {"order_id": order.id})
    return order


@router.get("/export/daily-report")
async def export_daily_report(
    report_date: date,
    db: AsyncSession = Depends(get_db),
):
    orders = await allocation_service.get_orders(db, order_date=report_date, audit_status="audited")
    rows = [
        {
            "sequence_no": o.sequence_no,
            "customer_name": o.customer_name,
            "unified_id": o.unified_id or "",
            "address": o.address or "",
            "recipient": o.recipient or "",
            "phone": o.phone or "",
            "denomination": o.denomination,
            "quantity": o.quantity,
            "postal_code": "",
            "start_barcode": o.start_barcode or "",
            "end_barcode": o.end_barcode or "",
        }
        for o in orders
    ]
    content = build_daily_report_export(rows)
    filename = f"daily_report_{report_date}.xlsx"
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/export/shipping-labels")
async def export_shipping_labels(
    order_date: date | None = None,
    import_batch_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    orders = await allocation_service.get_orders(db, order_date=order_date)
    rows = [
        {
            "sequence_no": o.sequence_no,
            "customer_name": o.customer_name,
            "unified_id": o.unified_id or "",
            "address": o.address or "",
            "recipient": o.recipient or "",
            "phone": o.phone or "",
        }
        for o in orders
    ]
    content = build_shipping_labels_export(rows)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=shipping_labels.xlsx"},
    )


@router.get("/template/order")
async def download_order_template():
    from app.services.export_service import ExportBuilder
    builder = ExportBuilder("訂單範本")
    builder.add_header_row(["序號", "客戶名稱", "統編", "地址", "收件人", "電話", "面額", "數量", "信封類型"])
    builder.set_column_widths([8, 20, 12, 30, 15, 15, 10, 8, 12])
    content = builder.to_bytes()
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=order_template.xlsx"},
    )
