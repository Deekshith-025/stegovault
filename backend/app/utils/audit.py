# FILE: backend/app/utils/audit.py
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.models import AuditLog
from fastapi import Request
import uuid


def log_action(
    db: Session,
    action: str,
    status: str = "SUCCESS",
    user_id: str = None,
    resource_id: str = None,
    detail: str = None,
    request: Request = None,
):
    """Write an audit log entry to the database."""
    ip = None
    user_agent = None
    if request:
        ip = request.client.host if request.client else None
        user_agent = request.headers.get("user-agent", "")[:256]

    entry = AuditLog(
        id=str(uuid.uuid4()),
        user_id=user_id,
        action=action,
        resource_id=resource_id,
        ip_address=ip,
        user_agent=user_agent,
        status=status,
        detail=detail,
        created_at=datetime.utcnow(),
    )
    db.add(entry)
    db.commit()
    return entry
