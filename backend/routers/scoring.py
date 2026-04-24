"""
routers/scoring.py — JD scoring endpoint.
POST /score-resume
"""
from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from database import get_session
from models.db_models import Candidate, Position, ResumeScore
from services.jd_parser import parse_jd
from services.scorer import score_resume

router = APIRouter(prefix="/api", tags=["Scoring"])
logger = logging.getLogger(__name__)


# ── Request / Response schemas ────────────────────────────────────────────────

class ScoreRequest(BaseModel):
    candidate_id: str = Field(..., description="UUID returned by /parse-resume")
    jd_text: str = Field(..., min_length=50, description="Raw job description text")
    position_id: str | None = Field(None, description="Optional position UUID to link score")


class ScoreResponse(BaseModel):
    score_id: str
    candidate_id: str
    position_id: str | None
    total_score: float
    skills_score: float
    experience_score: float
    semantic_score: float
    skills_matched: list[str]
    skills_missing: list[str]
    jd_parsed: dict


# ── Endpoint ──────────────────────────────────────────────────────────────────

@router.post("/score-resume", response_model=ScoreResponse, summary="Score a resume against a JD")
async def score_resume_endpoint(body: ScoreRequest):
    """
    Accepts a candidate_id (from /parse-resume) and raw JD text.
    Parses the JD, runs weighted scoring, stores result in DB.
    """
    # ── Load candidate ────────────────────────────────────────────────────────
    async with get_session() as session:
        result = await session.execute(
            select(Candidate).where(Candidate.id == body.candidate_id)
        )
        candidate = result.scalar_one_or_none()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail=f"Candidate '{body.candidate_id}' not found. Upload the resume first.",
        )

    parsed_resume = candidate.parsed_json
    if not parsed_resume:
        raise HTTPException(
            status_code=422,
            detail="Candidate has no parsed resume data.",
        )

    # ── Parse JD ──────────────────────────────────────────────────────────────
    try:
        parsed_jd = parse_jd(body.jd_text)
    except Exception as e:
        logger.exception("JD parsing failed")
        raise HTTPException(status_code=422, detail=f"JD parsing failed: {e}")

    # ── Score ─────────────────────────────────────────────────────────────────
    try:
        result_scores = score_resume(parsed_resume, parsed_jd)
    except Exception as e:
        logger.exception("Scoring failed")
        raise HTTPException(status_code=500, detail=f"Scoring failed: {e}")

    # ── Persist score ─────────────────────────────────────────────────────────
    score_id = str(uuid.uuid4())
    breakdown = {
        "skills_score": result_scores["skills_score"],
        "experience_score": result_scores["experience_score"],
        "semantic_score": result_scores["semantic_score"],
        "skills_matched": result_scores["skills_matched"],
        "skills_missing": result_scores["skills_missing"],
        "jd_role_title": parsed_jd.get("role_title"),
        "jd_required_skills": parsed_jd.get("required_skills"),
        "jd_min_experience_years": parsed_jd.get("min_experience_years"),
    }

    async with get_session() as session:
        score_record = ResumeScore(
            id=score_id,
            candidate_id=body.candidate_id,
            position_id=body.position_id,
            total_score=result_scores["total_score"],
            skills_score=result_scores["skills_score"],
            experience_score=result_scores["experience_score"],
            semantic_score=result_scores["semantic_score"],
            breakdown_json=breakdown,
        )
        session.add(score_record)

    logger.info(
        f"Scored candidate={body.candidate_id} score={result_scores['total_score']}"
    )

    return ScoreResponse(
        score_id=score_id,
        candidate_id=body.candidate_id,
        position_id=body.position_id,
        total_score=result_scores["total_score"],
        skills_score=result_scores["skills_score"],
        experience_score=result_scores["experience_score"],
        semantic_score=result_scores["semantic_score"],
        skills_matched=result_scores["skills_matched"],
        skills_missing=result_scores["skills_missing"],
        jd_parsed=parsed_jd,
    )
