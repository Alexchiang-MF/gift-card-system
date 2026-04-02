from datetime import date, datetime
from pydantic import BaseModel


class AllocationOrderCreate(BaseModel):
    order_date: date
    order_type: str  # 共約 | 傳真 | FP
    sequence_no: int
    customer_name: str
    unified_id: str | None = None
    address: str | None = None
    recipient: str | None = None
    phone: str | None = None
    denomination: int
    quantity: int
    envelope_type: str | None = None


class AllocationOrderOut(BaseModel):
    id: int
    order_date: date
    order_type: str
    sequence_no: int
    customer_name: str
    unified_id: str | None
    address: str | None
    recipient: str | None
    phone: str | None
    denomination: int
    quantity: int
    envelope_type: str | None
    audit_status: str
    audit_at: datetime | None
    postal_tracking: str | None
    start_barcode: str | None
    end_barcode: str | None

    model_config = {"from_attributes": True}


class AllocationImportResult(BaseModel):
    inserted: int
    duplicates: list[dict]
    import_batch_id: int


class AuditIn(BaseModel):
    order_id: int
    start_barcode: str
    end_barcode: str
    postal_tracking: str | None = None


class AutoAllocateIn(BaseModel):
    order_date: date
    order_type: str | None = None
