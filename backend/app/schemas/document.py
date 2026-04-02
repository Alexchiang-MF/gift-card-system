from datetime import date, datetime
from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: int
    doc_type: str
    original_name: str
    file_size: int | None
    upload_date: date
    uploaded_by: str | None
    is_current: bool
    created_at: datetime

    model_config = {"from_attributes": True}
