from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Customer, Contact, User, Project
from app.services.auth import get_current_user

router = APIRouter()


class ContactIn(BaseModel):
    name: str
    title: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_primary: bool = False


class CustomerCreate(BaseModel):
    name: str
    short_name: Optional[str] = None
    industry: Optional[str] = None
    level: Optional[str] = "C"
    address: Optional[str] = None
    contacts: Optional[List[ContactIn]] = []


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    short_name: Optional[str] = None
    industry: Optional[str] = None
    level: Optional[str] = None
    address: Optional[str] = None


class ContactOut(BaseModel):
    id: int
    name: str
    title: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    is_primary: bool


class CustomerOut(BaseModel):
    id: int
    name: str
    short_name: Optional[str] = None
    industry: Optional[str] = None
    level: Optional[str] = None
    address: Optional[str] = None
    created_at: Optional[str] = None
    contacts: List[ContactOut] = []

    class Config:
        from_attributes = True

    @staticmethod
    def from_customer(c):
        return CustomerOut(
            id=c.id, name=c.name, short_name=c.short_name, industry=c.industry,
            level=c.level, address=c.address,
            created_at=c.created_at.isoformat() if c.created_at else None,
            contacts=[ContactOut(id=ct.id, name=ct.name, title=ct.title, phone=ct.phone, email=ct.email, is_primary=ct.is_primary) for ct in (c.contacts or [])],
        )


@router.get("", response_model=List[CustomerOut])
def list_customers(skip: int = 0, limit: int = 50, search: Optional[str] = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Customer)
    if search:
        q = q.filter(Customer.name.contains(search) | Customer.short_name.contains(search))
    return [CustomerOut.from_customer(c) for c in q.order_by(Customer.created_at.desc()).offset(skip).limit(limit).all()]


@router.post("", response_model=CustomerOut)
def create_customer(req: CustomerCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    c = Customer(name=req.name, short_name=req.short_name, industry=req.industry, level=req.level, address=req.address, created_by=current_user.id)
    db.add(c)
    db.flush()
    for ct in (req.contacts or []):
        db.add(Contact(customer_id=c.id, name=ct.name, title=ct.title, phone=ct.phone, email=ct.email, is_primary=ct.is_primary))
    db.commit()
    db.refresh(c)
    return CustomerOut.from_customer(c)


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="客户不存在")
    return CustomerOut.from_customer(c)


@router.put("/{customer_id}", response_model=CustomerOut)
def update_customer(customer_id: int, req: CustomerUpdate, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="客户不存在")
    for k, v in req.dict(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return CustomerOut.from_customer(c)


@router.delete("/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="客户不存在")
    project_count = db.query(Project).filter(Project.customer_id == customer_id).count()
    if project_count > 0:
        raise HTTPException(status_code=400, detail=f"该客户下有 {project_count} 个关联项目，无法删除")
    db.delete(c)
    db.commit()
    return {"ok": True}
