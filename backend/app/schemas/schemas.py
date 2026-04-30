# FILE: backend/app/schemas/schemas.py
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, Any, Dict, List
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

    @field_validator("username")
    @classmethod
    def username_alphanumeric(cls, v: str) -> str:
        if not v.replace("_", "").replace("-", "").isalnum():
            raise ValueError("Username must be alphanumeric (underscores/hyphens allowed)")
        if len(v) < 3 or len(v) > 32:
            raise ValueError("Username must be 3–32 characters")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    email: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class TokenData(BaseModel):
    user_id: Optional[str] = None


# ── Artifacts & Metrics ───────────────────────────────────────────────────────
class ArtifactOut(BaseModel):
    id: str
    artifact_type: str
    original_filename: Optional[str]
    file_size: Optional[int]
    mime_type: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class MetricsOut(BaseModel):
    id: str
    psnr: Optional[float]
    mse: Optional[float]
    payload_bytes: Optional[int]
    capacity_bytes: Optional[int]
    embed_ratio: Optional[float]
    histogram_original: Optional[Dict[str, Any]]
    histogram_stego: Optional[Dict[str, Any]]
    image_width: Optional[int]
    image_height: Optional[int]

    class Config:
        from_attributes = True


# ── Jobs ──────────────────────────────────────────────────────────────────────
class JobOut(BaseModel):
    id: str
    job_type: str
    status: str
    payload_type: Optional[str]
    original_filename: Optional[str]
    error_message: Optional[str]
    created_at: datetime
    completed_at: Optional[datetime]
    artifacts: List[ArtifactOut] = []
    metrics: Optional[MetricsOut] = None

    class Config:
        from_attributes = True


# ── Operation responses ───────────────────────────────────────────────────────
class EncodeResponse(BaseModel):
    job: JobOut
    stego_artifact_id: str
    message: str = "Encoding successful"


class DecodeResponse(BaseModel):
    job: JobOut
    payload_type: str
    recovered_text: Optional[str] = None
    extracted_artifact_id: Optional[str] = None
    message: str = "Decoding successful"


class AuditLogOut(BaseModel):
    id: str
    action: str
    resource_id: Optional[str]
    ip_address: Optional[str]
    status: str
    detail: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
