#!/usr/bin/env python
import sys
import traceback
from sqlalchemy.orm import Session
from app.database import SessionLocal, Base, engine
from app.models.models import User, AuditLog
from app.schemas.schemas import UserCreate
from app.core.security import hash_password
from app.utils.audit import log_action
from app.config import get_settings
import uuid

try:
    print("Testing registration flow...")
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created/verified")
    
    # Get a session
    db = SessionLocal()
    print("✓ Database session created")
    
    # Create a test user payload
    payload = UserCreate(
        username="testuser789",
        email="testuser789@example.com",
        password="password123"
    )
    print(f"✓ Validation passed: {payload}")
    
    # Check uniqueness
    existing = db.query(User).filter(User.username == payload.username).first()
    if existing:
        print(f"✗ Username already taken")
    else:
        print("✓ Username is unique")
    
    # Create user
    user = User(
        id=str(uuid.uuid4()),
        username=payload.username,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    print(f"✓ User created: {user.id}")
    
    # Log action (without Request object for testing)
    entry = AuditLog(
        id=str(uuid.uuid4()),
        user_id=user.id,
        action="REGISTER",
        resource_id=user.id,
        status="SUCCESS",
        detail=f"New user: {user.username}",
    )
    db.add(entry)
    db.commit()
    print("✓ Audit log created")
    
    print("\n✓✓✓ Registration flow works perfectly!")
    db.close()
    
except Exception as e:
    print(f"\n✗ Error: {e}")
    traceback.print_exc()
    sys.exit(1)
