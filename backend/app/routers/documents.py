from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.document import DocumentOut
from app.services import document_service

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("/", response_model=list[DocumentOut])
async def list_documents(
    doc_type: str | None = None,
    only_current: bool = False,
    db: AsyncSession = Depends(get_db),
):
    return await document_service.list_documents(db, doc_type, only_current)


@router.post("/upload", response_model=DocumentOut)
async def upload_document(
    doc_type: str,
    file: UploadFile = File(...),
    uploaded_by: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="僅接受 PDF 檔案")
    content = await file.read()
    doc = await document_service.upload_document(
        db,
        doc_type=doc_type,
        original_name=file.filename,
        content=content,
        uploaded_by=uploaded_by,
    )
    return doc


@router.delete("/{doc_id}")
async def delete_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await document_service.delete_document(db, doc_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="文件不存在")
    return {"deleted": True}


@router.get("/{doc_id}/download")
async def download_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    from app.models.document import UploadedDocument
    doc = await db.get(UploadedDocument, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="文件不存在")
    return FileResponse(doc.storage_path, filename=doc.original_name, media_type="application/pdf")
