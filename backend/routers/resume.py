"""
routers/resume.py — Resume upload and parsing endpoint.
POST /parse-resume
"""
from __future__ import annotations

import logging
import os
import uuid
from pathlib import Path

import aiofiles
from fastapi import APIRouter, File, HTTPException, UploadFile
from sqlalchemy import select

from config import get_settings
from database import get_session
from models.db_models import Candidate
from services.parser import parse_resume_bytes

router = APIRouter(prefix="/api", tags=["Resume"])
logger = logging.getLogger(__name__)
settings = get_settings()

ALLOWED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
}
ALLOWED_EXTENSIONS = {"pdf", "docx", "doc"}


@router.post("/parse-resume", summary="Upload and parse a resume (PDF or DOCX)")
async def parse_resume(
    file: UploadFile = File(...),
    candidate_name: str | None = None,
):
    """
    Upload a PDF or DOCX resume.
    Parses it with spaCy NER + skills taxonomy.
    Stores the candidate in DB.
    Returns structured JSON.
    """
    # ── Validate ──────────────────────────────────────────────────────────────
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported file type '.{ext}'. Upload a PDF or DOCX.",
        )

    file_bytes = await file.read()
    size_mb = len(file_bytes) / (1024 * 1024)
    if size_mb > settings.max_upload_size_mb:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({size_mb:.1f} MB). Max allowed: {settings.max_upload_size_mb} MB.",
        )

    # ── Parse ─────────────────────────────────────────────────────────────────
    try:
        parsed = parse_resume_bytes(file_bytes, file.filename)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.exception("Unexpected parse error")
        raise HTTPException(status_code=500, detail=f"Parse failed: {e}")

    # ── Save file to disk ─────────────────────────────────────────────────────
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_id = str(uuid.uuid4())
    save_path = upload_dir / f"{file_id}.{ext}"
    async with aiofiles.open(save_path, "wb") as f:
        await f.write(file_bytes)

    # ── Persist candidate to DB ───────────────────────────────────────────────
    # If user manually entered a name, use it (overrides NLP extraction)
    final_name = candidate_name.strip() if candidate_name and candidate_name.strip() else parsed.get("name")
    async with get_session() as session:
        candidate = Candidate(
            id=file_id,
            name=final_name,
            email=parsed.get("email"),
            phone=parsed.get("phone"),
            parsed_json={**parsed, "name": final_name},
            resume_file_path=str(save_path),
        )
        session.add(candidate)

    logger.info(f"Parsed resume: {parsed.get('name')} ({file_id})")
    return {"candidate_id": file_id, **parsed}
