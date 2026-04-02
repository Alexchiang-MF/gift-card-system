from datetime import date, datetime
from pydantic import BaseModel, field_validator
from app.utils.barcode import parse_barcode


class BarcodeIn(BaseModel):
    barcode: str

    @field_validator("barcode")
    @classmethod
    def validate_barcode(cls, v: str) -> str:
        parse_barcode(v)  # raises ValueError on invalid
        return v.strip()


class ReceiptCreate(BaseModel):
    barcodes: list[str]
    receipt_date: date
    operator: str | None = None
    notes: str | None = None

    @field_validator("barcodes")
    @classmethod
    def validate_barcodes(cls, v: list[str]) -> list[str]:
        for b in v:
            parse_barcode(b)
        return [b.strip() for b in v]


class GiftCardOut(BaseModel):
    id: int
    barcode: str
    denomination: int
    denom_code: str
    seq_digits: str
    status: str
    received_date: date
    created_at: datetime

    model_config = {"from_attributes": True}


class DuplicateDetail(BaseModel):
    barcode: str
    existing_date: date


class InvalidDetail(BaseModel):
    barcode: str
    error: str


class BatchImportResult(BaseModel):
    inserted: int
    duplicates: list[DuplicateDetail]
    invalid: list[InvalidDetail]
