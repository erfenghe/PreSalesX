from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.models import Customer, Project, Document, User
from app.services.auth import get_current_user

router = APIRouter()


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    customer_count = db.query(func.count(Customer.id)).scalar()
    project_count = db.query(func.count(Project.id)).scalar()
    document_count = db.query(func.count(Document.id)).scalar()
    following_count = db.query(func.count(Project.id)).filter(Project.status == "following").scalar()
    quoting_count = db.query(func.count(Project.id)).filter(Project.status == "quoted").scalar()
    bidding_count = db.query(func.count(Project.id)).filter(Project.status == "bidding").scalar()
    won_count = db.query(func.count(Project.id)).filter(Project.status == "won").scalar()

    return {
        "customers": customer_count,
        "projects": project_count,
        "documents": document_count,
        "projects_by_status": {
            "following": following_count,
            "quoted": quoting_count,
            "bidding": bidding_count,
            "won": won_count,
        },
    }


@router.get("/recent-projects")
def get_recent_projects(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    projects = db.query(Project).order_by(Project.created_at.desc()).limit(10).all()
    result = []
    for p in projects:
        result.append({
            "id": p.id,
            "name": p.name,
            "customer_name": p.customer.name if p.customer else None,
            "status": p.status,
            "estimated_amount": p.estimated_amount,
            "bid_deadline": p.bid_deadline.isoformat() if p.bid_deadline else None,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        })
    return result


@router.get("/recent-documents")
def get_recent_documents(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    docs = db.query(Document).order_by(Document.created_at.desc()).limit(10).all()
    return [
        {
            "id": d.id,
            "file_name": d.file_name,
            "category": d.category,
            "file_size": d.file_size,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in docs
    ]
