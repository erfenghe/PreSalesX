import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Document, User
from app.services.auth import get_current_user

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".png", ".jpg", ".jpeg", ".txt", ".md"}


class DocumentOut(BaseModel):
    id: int
    file_name: str
    file_size: Optional[int] = None
    file_type: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    status: Optional[str] = None
    version: int = 1
    uploaded_by_name: Optional[str] = None
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


def _safe_ext(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    return ext if ext in ALLOWED_EXTENSIONS else ""


def _resolve_user(token: Optional[str], db: Session) -> User:
    from jose import JWTError, jwt
    from app.services.auth import SECRET_KEY, ALGORITHM
    if not token:
        raise HTTPException(status_code=401, detail="未认证")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="无效凭证")
    except JWTError:
        raise HTTPException(status_code=401, detail="无效凭证")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise HTTPException(status_code=401, detail="用户不存在")
    return user


def _doc_to_out(d: Document, db: Session) -> DocumentOut:
    uploader_name = None
    if d.uploaded_by:
        uploader = db.query(User).filter(User.id == d.uploaded_by).first()
        if uploader:
            uploader_name = uploader.display_name
    return DocumentOut(
        id=d.id, file_name=d.file_name, file_size=d.file_size,
        file_type=d.file_type, category=d.category, tags=d.tags,
        status=d.status, version=d.version,
        uploaded_by_name=uploader_name,
        created_at=d.created_at.isoformat() if d.created_at else None,
    )


@router.get("", response_model=List[DocumentOut])
def list_documents(skip: int = 0, limit: int = 50, category: Optional[str] = None, search: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Document)
    if category:
        q = q.filter(Document.category == category)
    if search:
        q = q.filter(Document.file_name.contains(search))
    docs = q.order_by(Document.created_at.desc()).offset(skip).limit(limit).all()
    return [_doc_to_out(d, db) for d in docs]


@router.post("/upload", response_model=DocumentOut)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form("其他"),
    tags: str = Form(""),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = _safe_ext(file.filename or "")
    if not ext:
        raise HTTPException(status_code=400, detail=f"不支持的文件类型，允许：{', '.join(sorted(ALLOWED_EXTENSIONS))}")
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="文件大小超过 50MB 限制")
    stored_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, stored_name)
    with open(file_path, "wb") as f:
        f.write(content)
    doc = Document(
        file_name=file.filename, file_path=stored_name, file_size=len(content),
        file_type=ext.lstrip("."), category=category, tags=tags,
        status="ready", uploaded_by=current_user.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return _doc_to_out(doc, db)


@router.get("/download/{doc_id}")
def download_document(doc_id: int, token: Optional[str] = Query(None), db: Session = Depends(get_db)):
    _resolve_user(token, db)
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="文档不存在")
    file_path = os.path.join(UPLOAD_DIR, doc.file_path)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="文件不存在")
    return FileResponse(file_path, filename=doc.file_name)


@router.get("/{doc_id}")
def get_document(doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="文档不存在")
    return _doc_to_out(doc, db)


@router.delete("/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="文档不存在")
    file_path = os.path.join(UPLOAD_DIR, doc.file_path)
    if os.path.exists(file_path):
        os.remove(file_path)
    db.delete(doc)
    db.commit()
    return {"ok": True}
