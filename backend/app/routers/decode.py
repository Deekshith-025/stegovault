# FILE: backend/app/routers/decode.py
"""
POST /decode
Accepts: stego_image (file), password (form)
Returns: DecodeResponse with recovered text or extracted file artifact id.
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.orm import Session
from typing import Optional
import uuid

from app.database import get_db
from app.models.models import User, Job, Artifact, JobType, JobStatus, PayloadType
from app.schemas.schemas import DecodeResponse
from app.core.security import get_current_user
from app.core import crypto, steganography
from app.utils.storage import save_upload, save_output, generate_unique_filename
from app.utils.audit import log_action

router = APIRouter(prefix="", tags=["decode"])


@router.post("/decode", response_model=DecodeResponse)
async def decode(
    request: Request,
    stego_image: UploadFile = File(...),
    password: str = Form(..., min_length=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mime = stego_image.content_type or ""
    if mime not in {"image/png", "image/jpeg", "image/jpg"}:
        raise HTTPException(status_code=400, detail=f"Unsupported image format: {mime}")

    job = Job(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        job_type=JobType.DECODE,
        status=JobStatus.PROCESSING,
    )
    db.add(job)
    db.commit()

    try:
        stego_bytes = await stego_image.read()
        img = steganography.open_image(stego_bytes)

        # ── Extract raw payload ───────────────────────────────────────────────
        try:
            ptype_byte, original_filename, encrypted_data = steganography.extract_and_parse(img)
        except ValueError as e:
            raise HTTPException(status_code=422, detail=str(e))

        # ── Decrypt ───────────────────────────────────────────────────────────
        try:
            plaintext = crypto.decrypt(encrypted_data, password)
        except ValueError as e:
            raise HTTPException(status_code=401, detail=str(e))

        # ── Save stego upload ─────────────────────────────────────────────────
        stego_fn = generate_unique_filename(stego_image.filename, ".png")
        stego_path = await save_upload(stego_bytes, stego_fn)

        stego_artifact = Artifact(
            id=str(uuid.uuid4()), job_id=job.id, artifact_type="stego_image",
            file_path=stego_path, original_filename=stego_image.filename,
            file_size=len(stego_bytes), mime_type=mime
        )
        db.add(stego_artifact)

        # ── Handle result ─────────────────────────────────────────────────────
        if ptype_byte == steganography.TYPE_TEXT:
            payload_type = PayloadType.TEXT
            recovered_text = plaintext.decode("utf-8")
            extracted_artifact_id = None
        else:
            payload_type = PayloadType.FILE
            recovered_text = None
            out_fn = generate_unique_filename(original_filename or "extracted")
            out_path = await save_output(plaintext, out_fn)
            ext_artifact = Artifact(
                id=str(uuid.uuid4()), job_id=job.id, artifact_type="extracted_file",
                file_path=out_path, original_filename=original_filename,
                file_size=len(plaintext)
            )
            db.add(ext_artifact)
            db.flush()
            extracted_artifact_id = ext_artifact.id

        job.payload_type = payload_type
        job.original_filename = original_filename or None
        job.status = JobStatus.COMPLETED
        job.completed_at = datetime.utcnow()
        db.commit()
        db.refresh(job)

        log_action(db, "DECODE", user_id=current_user.id, resource_id=job.id,
                   detail=f"payload_type={payload_type}", request=request)

        return DecodeResponse(
            job=job,
            payload_type=payload_type.value,
            recovered_text=recovered_text,
            extracted_artifact_id=extracted_artifact_id,
        )

    except HTTPException:
        job.status = JobStatus.FAILED
        db.commit()
        raise
    except Exception as e:
        job.status = JobStatus.FAILED
        job.error_message = str(e)
        db.commit()
        log_action(db, "DECODE", user_id=current_user.id, resource_id=job.id,
                   status="FAILURE", detail=str(e), request=request)
        raise HTTPException(status_code=500, detail=f"Decoding failed: {str(e)}")
