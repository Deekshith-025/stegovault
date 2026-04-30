# FILE: backend/app/routers/download.py
import os
import mimetypes
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Artifact, Job
from app.core.security import get_current_user
from app.utils.audit import log_action

router = APIRouter(prefix="/download", tags=["download"])


@router.get("/{artifact_id}")
async def download_artifact(
    artifact_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = db.query(Artifact).filter(Artifact.id == artifact_id).first()
    if not artifact:
        raise HTTPException(status_code=404, detail="Artifact not found")

    # Ensure ownership
    job = db.query(Job).filter(Job.id == artifact.job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=403, detail="Access denied")

    if not os.path.exists(artifact.file_path):
        raise HTTPException(status_code=404, detail="File not found on disk")

    media_type = artifact.mime_type or mimetypes.guess_type(artifact.file_path)[0] or "application/octet-stream"
    filename = artifact.original_filename or os.path.basename(artifact.file_path)

    log_action(db, "DOWNLOAD", user_id=current_user.id, resource_id=artifact_id,
               detail=f"file={filename}", request=request)

    # Return file with proper headers
    return FileResponse(
        path=artifact.file_path,
        media_type=media_type,
        filename=filename,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-cache",
        },
    )
