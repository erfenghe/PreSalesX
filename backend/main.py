from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import auth, customers, projects, documents, dashboard, admin

Base.metadata.create_all(bind=engine)

app = FastAPI(title="PreSalesX API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["认证"])
app.include_router(customers.router, prefix="/api/customers", tags=["客户管理"])
app.include_router(projects.router, prefix="/api/projects", tags=["项目管理"])
app.include_router(documents.router, prefix="/api/documents", tags=["知识库"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["仪表盘"])
app.include_router(admin.router, prefix="/api/admin", tags=["后台管理"])


@app.get("/api/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
