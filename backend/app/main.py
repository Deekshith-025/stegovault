# FILE: backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import Base, engine
from app.routers import auth, encode, decode, jobs, download

# Create all tables (for dev convenience — use Alembic in production)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Image Steganography API",
    description="Hybrid Cryptography + LSB Image Steganography — Final Year Major Project",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "Content-Type", "Content-Length"],
)

# Routers
app.include_router(auth.router)
app.include_router(encode.router)
app.include_router(decode.router)
app.include_router(jobs.router)
app.include_router(download.router)


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "service": "StegoAPI v1.0"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "healthy"}
