from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Project, User, Customer
from app.services.auth import get_current_user

router = APIRouter()


class ProjectCreate(BaseModel):
    name: str
    customer_id: Optional[int] = None
    project_type: Optional[str] = None
    business_line: Optional[str] = None
    estimated_amount: Optional[float] = None
    bid_deadline: Optional[date] = None
    status: Optional[str] = "following"


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    customer_id: Optional[int] = None
    project_type: Optional[str] = None
    business_line: Optional[str] = None
    estimated_amount: Optional[float] = None
    bid_deadline: Optional[date] = None
    status: Optional[str] = None


class ProjectOut(BaseModel):
    id: int
    name: str
    customer_id: Optional[int] = None
    customer_name: Optional[str] = None
    project_type: Optional[str] = None
    business_line: Optional[str] = None
    estimated_amount: Optional[float] = None
    bid_deadline: Optional[str] = None
    status: Optional[str] = None
    owner_id: Optional[int] = None
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


def _project_to_out(p):
    return ProjectOut(
        id=p.id, name=p.name, customer_id=p.customer_id,
        customer_name=p.customer.name if p.customer else None,
        project_type=p.project_type, business_line=p.business_line,
        estimated_amount=p.estimated_amount,
        bid_deadline=p.bid_deadline.isoformat() if p.bid_deadline else None,
        status=p.status, owner_id=p.owner_id,
        created_at=p.created_at.isoformat() if p.created_at else None,
    )


@router.get("", response_model=List[ProjectOut])
def list_projects(skip: int = 0, limit: int = 50, status: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Project)
    if status:
        q = q.filter(Project.status == status)
    return [_project_to_out(p) for p in q.order_by(Project.created_at.desc()).offset(skip).limit(limit).all()]


@router.post("", response_model=ProjectOut)
def create_project(req: ProjectCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if req.customer_id is not None:
        if not db.query(Customer).filter(Customer.id == req.customer_id).first():
            raise HTTPException(status_code=400, detail="关联客户不存在")
    p = Project(**req.dict(), owner_id=current_user.id)
    db.add(p)
    db.commit()
    db.refresh(p)
    return _project_to_out(p)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="项目不存在")
    return _project_to_out(p)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(project_id: int, req: ProjectUpdate, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="项目不存在")
    updates = req.dict(exclude_unset=True)
    if "customer_id" in updates and updates["customer_id"] is not None:
        if not db.query(Customer).filter(Customer.id == updates["customer_id"]).first():
            raise HTTPException(status_code=400, detail="关联客户不存在")
    for k, v in updates.items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return _project_to_out(p)


@router.delete("/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="项目不存在")
    db.delete(p)
    db.commit()
    return {"ok": True}
