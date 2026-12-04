from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy import inspect, text

from app.auth import router as auth_router
from app.database import Base, engine
from app.routers import academics, activities, student_portal, students


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if inspector.has_table("fee_payments"):
        cols = {c["name"] for c in inspector.get_columns("fee_payments")}
        if "transaction_number" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE fee_payments ADD COLUMN transaction_number VARCHAR(100)"))
    if inspector.has_table("students"):
        cols = {c["name"] for c in inspector.get_columns("students")}
        if "hashed_password" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE students ADD COLUMN hashed_password VARCHAR(255)"))
    yield


app = FastAPI(
    title="Institute Student Management System",
    version="1.0.0",
    description=(
        "Simple FastAPI + SQLite backend for managing students, courses, batches, "
        "enrollments, attendance, fees, examinations, and student reports.\n\n"
        "**Swagger Quick Start:** Register via `POST /api/v1/auth/register`, "
        "click **Authorize**, and log in to test all endpoints."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"
app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(students.router, prefix=API_PREFIX)
app.include_router(academics.router, prefix=API_PREFIX)
app.include_router(activities.router, prefix=API_PREFIX)
app.include_router(student_portal.router, prefix=API_PREFIX)


@app.get("/", include_in_schema=False)
def root():
    """Redirect root URL to Swagger UI."""
    return RedirectResponse(url="/docs")


@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint for EC2."""
    return {"status": "ok"}
