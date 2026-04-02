from datetime import date
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.services.export_service import build_postal_report_export
from app.utils.postal_encoding import compute_postal_encoding

router = APIRouter(prefix="/postal", tags=["postal"])


class PostalRow(BaseModel):
    sequence_no: int
    postal_code: str
    name: str
    sender_address: str
    weight: float | None = None
    postage: float | None = None


@router.post("/encoding")
async def get_encoding(postal_code: str):
    return {"encoding": compute_postal_encoding(postal_code)}


@router.post("/export")
async def export_postal_report(rows: list[PostalRow]):
    data = [
        {
            "sequence_no": r.sequence_no,
            "postal_code": r.postal_code,
            "encoding": compute_postal_encoding(r.postal_code),
            "name": r.name,
            "sender_address": r.sender_address,
            "weight": r.weight,
            "postage": r.postage,
        }
        for r in rows
    ]
    content = build_postal_report_export(data)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=postal_report.xlsx"},
    )
