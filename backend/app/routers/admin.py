from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.models import Customer, Project, Document, User
from app.services.auth import get_current_user, get_password_hash

router = APIRouter()


class UserOut(BaseModel):
    id: int
    username: str
    display_name: str
    role: str
    is_active: bool

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    display_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


def _require_admin(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="仅管理员可访问")
    return user


@router.get("/stats")
def admin_stats(db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    return {
        "total_users": db.query(func.count(User.id)).scalar(),
        "active_users": db.query(func.count(User.id)).filter(User.is_active == True).scalar(),
        "total_customers": db.query(func.count(Customer.id)).scalar(),
        "total_projects": db.query(func.count(Project.id)).scalar(),
        "total_documents": db.query(func.count(Document.id)).scalar(),
        "total_storage": db.query(func.sum(Document.file_size)).scalar() or 0,
        "projects_by_status": {
            s: db.query(func.count(Project.id)).filter(Project.status == s).scalar()
            for s in ["following", "quoted", "bidding", "won", "lost"]
        },
    }


@router.get("/users", response_model=List[UserOut])
def list_users(db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    users = db.query(User).order_by(User.id).all()
    return [UserOut(id=u.id, username=u.username, display_name=u.display_name, role=u.role, is_active=u.is_active) for u in users]


@router.put("/users/{user_id}", response_model=UserOut)
def update_user(user_id: int, req: UserUpdate, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    updates = req.dict(exclude_unset=True)
    if "password" in updates:
        user.hashed_password = get_password_hash(updates.pop("password"))
    for k, v in updates.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return UserOut(id=user.id, username=user.username, display_name=user.display_name, role=user.role, is_active=user.is_active)


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(_require_admin)):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="不能删除自己")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    db.delete(user)
    db.commit()
    return {"ok": True}


@router.get("/customers", response_model=List[dict])
def admin_list_customers(skip: int = 0, limit: int = 100, search: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    q = db.query(Customer)
    if search:
        q = q.filter(Customer.name.contains(search))
    customers = q.order_by(Customer.created_at.desc()).offset(skip).limit(limit).all()
    return [
        {
            "id": c.id, "name": c.name, "short_name": c.short_name,
            "industry": c.industry, "level": c.level, "address": c.address,
            "project_count": db.query(func.count(Project.id)).filter(Project.customer_id == c.id).scalar(),
            "created_at": c.created_at.isoformat() if c.created_at else None,
        } for c in customers
    ]


@router.delete("/customers/{customer_id}")
def admin_delete_customer(customer_id: int, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="客户不存在")
    project_count = db.query(Project).filter(Project.customer_id == customer_id).count()
    if project_count > 0:
        raise HTTPException(status_code=400, detail=f"该客户下有 {project_count} 个关联项目，请先处理")
    db.delete(c)
    db.commit()
    return {"ok": True}


@router.get("/projects", response_model=List[dict])
def admin_list_projects(skip: int = 0, limit: int = 100, status: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    q = db.query(Project)
    if status:
        q = q.filter(Project.status == status)
    projects = q.order_by(Project.created_at.desc()).offset(skip).limit(limit).all()
    result = []
    for p in projects:
        owner = db.query(User).filter(User.id == p.owner_id).first() if p.owner_id else None
        result.append({
            "id": p.id, "name": p.name,
            "customer_name": p.customer.name if p.customer else None,
            "project_type": p.project_type, "business_line": p.business_line,
            "estimated_amount": p.estimated_amount,
            "bid_deadline": p.bid_deadline.isoformat() if p.bid_deadline else None,
            "status": p.status,
            "owner_name": owner.display_name if owner else None,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        })
    return result


@router.delete("/projects/{project_id}")
def admin_delete_project(project_id: int, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="项目不存在")
    db.delete(p)
    db.commit()
    return {"ok": True}


@router.get("/documents", response_model=List[dict])
def admin_list_documents(skip: int = 0, limit: int = 100, category: Optional[str] = None, search: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    q = db.query(Document)
    if category:
        q = q.filter(Document.category == category)
    if search:
        q = q.filter(Document.file_name.contains(search))
    docs = q.order_by(Document.created_at.desc()).offset(skip).limit(limit).all()
    result = []
    for d in docs:
        uploader = db.query(User).filter(User.id == d.uploaded_by).first() if d.uploaded_by else None
        result.append({
            "id": d.id, "file_name": d.file_name, "file_size": d.file_size,
            "file_type": d.file_type, "category": d.category, "tags": d.tags,
            "status": d.status, "version": d.version,
            "uploaded_by_name": uploader.display_name if uploader else None,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        })
    return result


@router.delete("/documents/{doc_id}")
def admin_delete_document(doc_id: int, db: Session = Depends(get_db), _: User = Depends(_require_admin)):
    import os
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="文档不存在")
    upload_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
    file_path = os.path.join(upload_dir, doc.file_path)
    if os.path.exists(file_path):
        os.remove(file_path)
    db.delete(doc)
    db.commit()
    return {"ok": True}
