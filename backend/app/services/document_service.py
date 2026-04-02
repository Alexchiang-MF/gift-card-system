import os
import aiofiles
from datetime import date, datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.document import UploadedDocument
from app.config import settings


async def upload_document(
    session: AsyncSession,
    doc_type: str,  # sorting_detail | invoice
    original_name: str,
    content: bytes,
    uploaded_by: str | None = None,
) -> UploadedDocument:
    # Mark previous documents of this type as not current
    existing = await session.execute(
        select(UploadedDocument).where(
            UploadedDocument.doc_type == doc_type,
            UploadedDocument.is_current == True,
        )
    )
    for doc in existing.scalars().all():
        doc.is_current = False
        doc.replaced_at = datetime.now(timezone.utc)

    # Save file to storage
    subfolder = "sorting_details" if doc_type == "sorting_detail" else "invoices"
    storage_dir = os.path.join(settings.storage_path, "documents", subfolder)
    os.makedirs(storage_dir, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    safe_name = f"{timestamp}_{original_name}"
    storage_path = os.path.join(storage_dir, safe_name)

    async with aiofiles.open(storage_path, "wb") as f:
        await f.write(content)

    doc = UploadedDocument(
        doc_type=doc_type,
        original_name=original_name,
        storage_path=storage_path,
        file_size=len(content),
        upload_date=date.today(),
        uploaded_by=uploaded_by,
        is_current=True,
    )
    session.add(doc)
    await session.commit()
    await session.refresh(doc)
    return doc


async def list_documents(
    session: AsyncSession,
    doc_type: str | None = None,
    only_current: bool = False,
) -> list[UploadedDocument]:
    q = select(UploadedDocument)
    if doc_type:
        q = q.where(UploadedDocument.doc_type == doc_type)
    if only_current:
        q = q.where(UploadedDocument.is_current == True)
    q = q.order_by(UploadedDocument.created_at.desc())
    result = await session.execute(q)
    return list(result.scalars().all())


async def delete_document(session: AsyncSession, doc_id: int) -> bool:
    doc = await session.get(UploadedDocument, doc_id)
    if not doc:
        return False
    # Remove file from disk
    if os.path.exists(doc.storage_path):
        os.remove(doc.storage_path)
    await session.delete(doc)
    await session.commit()
    return True
