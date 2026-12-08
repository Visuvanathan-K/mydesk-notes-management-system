
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from app.core.config import settings

from app.routers import auth, notes , users

app = FastAPI(
    title="MyDesk API",
    description="Personal Notes Manager Backend",
    version="1.0.0"
)

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads"
)

# Allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(users.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to MyDesk API"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
