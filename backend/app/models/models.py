# FILE: backend/app/models/models.py
import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, BigInteger, Float, Text,
    DateTime, Enum, ForeignKey, Boolean, JSON
)
from sqlalchemy.orm import relationship
from app.database import Base
import enum


def generate_uuid():
    return str(uuid.uuid4())


class JobType(str, enum.Enum):
    ENCODE = "ENCODE"
    DECODE = "DECODE"


class JobStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class PayloadType(str, enum.Enum):
    TEXT = "TEXT"
    FILE = "FILE"


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    username = Column(String(64), unique=True, nullable=False, index=True)
    email = Column(String(128), unique=True, nullable=False, index=True)
    hashed_password = Column(String(256), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    jobs = relationship("Job", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    job_type = Column(Enum(JobType), nullable=False)
    status = Column(Enum(JobStatus), default=JobStatus.PENDING, nullable=False)
    payload_type = Column(Enum(PayloadType), nullable=True)
    original_filename = Column(String(256), nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="jobs")
    artifacts = relationship("Artifact", back_populates="job", cascade="all, delete-orphan")
    metrics = relationship("Metrics", back_populates="job", uselist=False, cascade="all, delete-orphan")


class Artifact(Base):
    __tablename__ = "artifacts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    job_id = Column(String(36), ForeignKey("jobs.id"), nullable=False, index=True)
    artifact_type = Column(String(32), nullable=False)   # cover_image, stego_image, extracted_file
    file_path = Column(String(512), nullable=False)
    original_filename = Column(String(256), nullable=True)
    file_size = Column(BigInteger, nullable=True)
    mime_type = Column(String(64), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    job = relationship("Job", back_populates="artifacts")


class Metrics(Base):
    __tablename__ = "metrics"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    job_id = Column(String(36), ForeignKey("jobs.id"), nullable=False, unique=True, index=True)
    psnr = Column(Float, nullable=True)           # Peak Signal-to-Noise Ratio (dB)
    mse = Column(Float, nullable=True)            # Mean Squared Error
    payload_bytes = Column(BigInteger, nullable=True)   # bytes actually embedded
    capacity_bytes = Column(BigInteger, nullable=True)  # max bytes image can hold
    embed_ratio = Column(Float, nullable=True)    # payload_bytes / capacity_bytes
    histogram_original = Column(JSON, nullable=True)    # {r:[], g:[], b:[]}
    histogram_stego = Column(JSON, nullable=True)
    image_width = Column(Integer, nullable=True)
    image_height = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    job = relationship("Job", back_populates="metrics")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(64), nullable=False)   # LOGIN, REGISTER, ENCODE, DECODE, DOWNLOAD
    resource_id = Column(String(36), nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(256), nullable=True)
    status = Column(String(16), nullable=False, default="SUCCESS")  # SUCCESS / FAILURE
    detail = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="audit_logs")
