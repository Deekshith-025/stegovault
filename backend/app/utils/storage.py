# FILE: backend/app/utils/storage.py
import os
import uuid
import aiofiles
from pathlib import Path
from app.config import get_settings

settings = get_settings()

STORAGE_DIR = Path(settings.STORAGE_DIR)
UPLOADS_DIR = STORAGE_DIR / "uploads"
OUTPUTS_DIR = STORAGE_DIR / "outputs"

for d in [UPLOADS_DIR, OUTPUTS_DIR]:
    d.mkdir(parents=True, exist_ok=True)


def generate_unique_filename(original_filename: str = "", ext: str = "") -> str:
    uid = str(uuid.uuid4())
    if not ext and original_filename:
        ext = Path(original_filename).suffix
    return uid + ext


async def save_upload(file_bytes: bytes, filename: str) -> str:
    """Save raw bytes to uploads dir. Returns absolute path."""
    dest = UPLOADS_DIR / filename
    async with aiofiles.open(dest, "wb") as f:
        await f.write(file_bytes)
    return str(dest.resolve())


async def save_output(file_bytes: bytes, filename: str) -> str:
    """Save raw bytes to outputs dir. Returns absolute path."""
    dest = OUTPUTS_DIR / filename
    async with aiofiles.open(dest, "wb") as f:
        await f.write(file_bytes)
    return str(dest.resolve())


async def read_file(path: str) -> bytes:
    async with aiofiles.open(path, "rb") as f:
        return await f.read()
