from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.receipt import ReceiptCreate, GiftCardOut, BatchImportResult
from app.services import receipt_service
from app.services.export_service import build_receipt_export
from app.socket.manager import broadcast

router = APIRouter(prefix="/receipt", tags=["receipt"])


@router.post("/", response_model=BatchImportResult)
async def add_barcodes(
    data: ReceiptCreate,
    force_duplicates: list[str] | None = None,
    db: AsyncSession = Depends(get_db),
):
    result = await receipt_service.add_barcodes(
        db,
        barcodes=data.barcodes,
        receipt_date=data.receipt_date,
        operator=data.operator,
        notes=data.notes,
        force_insert_duplicates=force_duplicates,
    )
    if result.inserted > 0:
        await broadcast("room:receipt", "receipt_updated", {"inserted": result.inserted})
    return result


@router.get("/", response_model=list[GiftCardOut])
async def list_receipts(
    start_date: date | None = None,
    end_date: date | None = None,
    denomination: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    return await receipt_service.get_receipts(db, start_date, end_date, denomination)


@router.delete("/")
async def delete_cards(
    card_ids: list[int],
    db: AsyncSession = Depends(get_db),
):
    deleted = await receipt_service.delete_cards(db, card_ids)
    if deleted > 0:
        await broadcast("room:receipt", "receipt_updated", {"deleted": deleted})
    return {"deleted": deleted}


@router.get("/export")
async def export_receipts(
    start_date: date | None = None,
    end_date: date | None = None,
    denomination: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    cards = await receipt_service.get_receipts(db, start_date, end_date, denomination)
    rows = [
        {
            "barcode": c.barcode,
            "denomination": c.denomination,
            "denom_code": c.denom_code,
            "seq_digits": c.seq_digits,
            "status": c.status,
            "received_date": str(c.received_date),
        }
        for c in cards
    ]
    content = build_receipt_export(rows, denomination)
    filename = f"receipt_{denomination or 'all'}.xlsx"
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
