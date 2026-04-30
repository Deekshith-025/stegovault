# FILE: backend/app/routers/jobs.py
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.models import User, Job
from app.schemas.schemas import JobOut
from app.core.security import get_current_user

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("", response_model=List[JobOut])
async def list_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    jobs = (
        db.query(Job)
        .filter(Job.user_id == current_user.id)
        .order_by(Job.created_at.desc())
        .all()
    )
    return jobs


@router.get("/{job_id}", response_model=JobOut)
async def get_job(
    job_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.delete("")
async def clear_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete all jobs (and their artifact files) for the current user."""
    import os

    jobs = db.query(Job).filter(Job.user_id == current_user.id).all()

    for job in jobs:
        # attempt to remove artifact files from disk
        for art in getattr(job, "artifacts", []) or []:
            try:
                if art and art.file_path and os.path.exists(art.file_path):
                    os.remove(art.file_path)
            except Exception:
                # best-effort removal; don't fail entire request on IO errors
                pass
        db.delete(job)

    db.commit()
    return Response(status_code=204)
