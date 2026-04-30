# FILE: backend/app/routers/encode.py
"""
POST /encode
Accepts: cover_image (file), password (form), secret_text (form, optional),
         secret_file (file, optional)
Returns: EncodeResponse with job, stego artifact id, and metrics.
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from fastapi import status as http_status
from sqlalchemy.orm import Session
from typing import Optional
import uuid

from app.database import get_db
from app.models.models import User, Job, Artifact, Metrics, JobType, JobStatus, PayloadType
from app.schemas.schemas import EncodeResponse
from app.core.security import get_current_user
from app.core import crypto, steganography
from app.core.image_metrics import compute_all_metrics
from app.utils.storage import save_upload, save_output, generate_unique_filename
from app.utils.audit import log_action
from app.config import get_settings

router = APIRouter(prefix="", tags=["encode"])
settings = get_settings()

ALLOWED_TYPES = {"image/png", "image/jpeg", "image/jpg"}


@router.post("/encode", response_model=EncodeResponse)
async def encode(
    request: Request,
    cover_image: UploadFile = File(..., description="Cover image (PNG recommended; JPEG allowed with warning)"),
    password: str = Form(..., min_length=1),
    secret_text: Optional[str] = Form(None),
    secret_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # ── Input validation ──────────────────────────────────────────────────────
    if not secret_text and not secret_file:
        raise HTTPException(status_code=400, detail="Provide either secret_text or secret_file.")
    if secret_text and secret_file:
        raise HTTPException(status_code=400, detail="Provide only one of secret_text or secret_file.")

    mime = cover_image.content_type or ""
    if mime not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported image format: {mime}. Use PNG or JPEG.")

    is_jpeg = mime in {"image/jpeg", "image/jpg"}
    jpeg_warning = "⚠️ JPEG compression may corrupt hidden data. PNG is strongly recommended." if is_jpeg else None

    # ── Create Job record ──────────────────────────────────────────────────────
    job = Job(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        job_type=JobType.ENCODE,
        status=JobStatus.PROCESSING,
    )
    db.add(job)
    db.commit()

    try:
        # ── Read cover image ──────────────────────────────────────────────────
        cover_bytes = await cover_image.read()
        img_orig = steganography.open_image(cover_bytes)

        capacity = steganography.image_capacity_bytes(img_orig)

        # ── Prepare plaintext payload ────────────────────────────────────────
        if secret_text:
            plaintext = secret_text.encode("utf-8")
            payload_type = PayloadType.TEXT
            original_filename = ""
        else:
            file_bytes = await secret_file.read()
            if len(file_bytes) > settings.MAX_PAYLOAD_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=f"File too large: {len(file_bytes)} bytes exceeds {settings.MAX_PAYLOAD_BYTES} byte limit."
                )
            plaintext = file_bytes
            payload_type = PayloadType.FILE
            original_filename = secret_file.filename or "extracted_file"

        job.payload_type = payload_type
        job.original_filename = original_filename or None

        # ── Encrypt ───────────────────────────────────────────────────────────
        encrypted = crypto.encrypt(plaintext, password)

        # ── Build structured payload ──────────────────────────────────────────
        ptype_byte = steganography.TYPE_TEXT if payload_type == PayloadType.TEXT else steganography.TYPE_FILE
        raw_payload = steganography.build_payload(encrypted, ptype_byte, original_filename)

        if len(raw_payload) > capacity:
            raise HTTPException(
                status_code=413,
                detail=f"Payload ({len(raw_payload)} bytes) exceeds image capacity ({capacity} bytes)."
            )

        # ── LSB Embed ─────────────────────────────────────────────────────────
        stego_img = steganography.embed(img_orig, raw_payload)
        stego_bytes = steganography.image_to_png_bytes(stego_img)

        # ── Compute metrics ───────────────────────────────────────────────────
        from PIL import Image
        from io import BytesIO
        img_for_metrics = Image.open(BytesIO(cover_bytes)).convert("RGB")
        m = compute_all_metrics(img_for_metrics, stego_img.convert("RGB"), len(raw_payload), capacity)

        # ── Save files ────────────────────────────────────────────────────────
        cover_fn = generate_unique_filename(cover_image.filename, ".png")
        stego_fn = generate_unique_filename("stego", ".png")
        cover_path = await save_upload(cover_bytes, cover_fn)
        stego_path = await save_output(stego_bytes, stego_fn)

        # ── Persist artifacts ─────────────────────────────────────────────────
        cover_artifact = Artifact(
            id=str(uuid.uuid4()), job_id=job.id, artifact_type="cover_image",
            file_path=cover_path, original_filename=cover_image.filename,
            file_size=len(cover_bytes), mime_type=mime
        )
        stego_artifact = Artifact(
            id=str(uuid.uuid4()), job_id=job.id, artifact_type="stego_image",
            file_path=stego_path, original_filename="stego_" + (cover_image.filename or "image.png"),
            file_size=len(stego_bytes), mime_type="image/png"
        )
        db.add(cover_artifact)
        db.add(stego_artifact)

        # ── Persist metrics ───────────────────────────────────────────────────
        metrics_row = Metrics(
            id=str(uuid.uuid4()), job_id=job.id, **m
        )
        db.add(metrics_row)

        # ── Finalize job ──────────────────────────────────────────────────────
        job.status = JobStatus.COMPLETED
        job.completed_at = datetime.utcnow()
        db.commit()
        db.refresh(job)

        log_action(db, "ENCODE", user_id=current_user.id, resource_id=job.id,
                   detail=f"payload_type={payload_type}, bytes={len(raw_payload)}", request=request)

        response = EncodeResponse(job=job, stego_artifact_id=stego_artifact.id)
        if jpeg_warning:
            response.message = jpeg_warning
        return response

    except HTTPException:
        job.status = JobStatus.FAILED
        db.commit()
        raise
    except Exception as e:
        job.status = JobStatus.FAILED
        job.error_message = str(e)
        db.commit()
        log_action(db, "ENCODE", user_id=current_user.id, resource_id=job.id,
                   status="FAILURE", detail=str(e), request=request)
        raise HTTPException(status_code=500, detail=f"Encoding failed: {str(e)}")
