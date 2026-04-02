from datetime import date
from pydantic import BaseModel


class InventorySnapshotOut(BaseModel):
    snapshot_date: date
    denomination: int
    opening_stock: int
    inflow: int
    outflow: int
    closing_stock: int

    model_config = {"from_attributes": True}


class StockSummaryOut(BaseModel):
    denomination: int
    total: int
    status: str  # ok | warning | critical


class WithdrawalCreate(BaseModel):
    withdrawal_date: date
    start_barcode: str
    end_barcode: str
    reason: str | None = None
    operator: str | None = None


class ThresholdUpdate(BaseModel):
    denomination: int
    warning_level: int
    critical_level: int


class SequenceRangeOut(BaseModel):
    denomination: int
    ranges: list[dict]
    total_in_stock: int
