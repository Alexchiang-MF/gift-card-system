from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.inventory import (
    InventorySnapshotOut, StockSummaryOut, SequenceRangeOut,
    WithdrawalCreate, ThresholdUpdate
)
from app.services import inventory_service
from app.socket.manager import broadcast

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("/snapshots", response_model=list[InventorySnapshotOut])
async def get_monthly_snapshots(
    year: int,
    month: int,
    db: AsyncSession = Depends(get_db),
):
    return await inventory_service.get_monthly_snapshots(db, year, month)


@router.get("/summary", response_model=list[StockSummaryOut])
async def get_stock_summary(db: AsyncSession = Depends(get_db)):
    return await inventory_service.get_stock_summary(db)


@router.get("/ranges/{denomination}", response_model=SequenceRangeOut)
async def get_sequence_ranges(denomination: int, db: AsyncSession = Depends(get_db)):
    return await inventory_service.get_sequence_ranges(db, denomination)


@router.post("/withdraw")
async def withdraw(data: WithdrawalCreate, db: AsyncSession = Depends(get_db)):
    try:
        withdrawal = await inventory_service.withdraw_by_range(db, data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    await broadcast("room:inventory", "inventory_updated", {"withdrawal_id": withdrawal.id})
    return {"id": withdrawal.id, "quantity": withdrawal.quantity}


@router.put("/threshold")
async def update_threshold(data: ThresholdUpdate, db: AsyncSession = Depends(get_db)):
    t = await inventory_service.update_threshold(
        db, data.denomination, data.warning_level, data.critical_level
    )
    return {"denomination": t.denomination, "warning_level": t.warning_level, "critical_level": t.critical_level}
