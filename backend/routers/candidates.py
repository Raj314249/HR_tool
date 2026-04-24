"""
routers/candidates.py — Candidate listing and retrieval.
GET  /candidates?jd_id=X        — ranked list for a position
GET  /candidates/{id}           — single candidate detail
GET  /candidates/{id}/scores    — all scores for a candidate
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload

from database import get_session
from models.db_models import Candidate, ResumeScore

router = APIRouter(prefix="/api", tags=["Candidates"])
logger = logging.getLogger(__name__)


# ── Schemas ───────────────────────────────────────────────────────────────────

class ScoreOut(BaseModel):
    score_id: str
    position_id: str | None
    total_score: float
    breakdown: dict | None
    created_at: str


class StageOut(BaseModel):
    stage: str
    notes: str | None
    changed_by: str | None
    changed_at: str


class StageUpdateRequest(BaseModel):
    pipeline_stage: str


class CandidateListItem(BaseModel):
    id: str
    name: str | None
    email: str | None
    score: float | None
    skills_match_pct: float | None
    experience_score: float | None
    current_stage: str | None
    pipeline_stage: str
    created_at: str


class CandidateDetail(BaseModel):
    id: str
    name: str | None
    email: str | None
    phone: str | None
    parsed_json: dict | None
    pipeline_stage: str
    scores: list[ScoreOut]
    stages: list[StageOut]
    created_at: str


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.patch("/candidates/{candidate_id}/stage")
async def update_pipeline_stage(candidate_id: str, body: StageUpdateRequest):
    async with get_session() as session:
        result = await session.execute(select(Candidate).where(Candidate.id == candidate_id))
        candidate = result.scalar_one_or_none()
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found.")
        
        candidate.pipeline_stage = body.pipeline_stage
        await session.commit()
        return {"status": "success", "pipeline_stage": candidate.pipeline_stage}

@router.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: str):
    async with get_session() as session:
        result = await session.execute(select(Candidate).where(Candidate.id == candidate_id))
        candidate = result.scalar_one_or_none()
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found.")
        await session.delete(candidate)
        await session.commit()
        return {"status": "success"}


@router.get(
    "/candidates",
    response_model=list[CandidateListItem],
    summary="List candidates ranked by score for a position",
)
async def list_candidates(
    position_id: str | None = Query(None, alias="jd_id"),
    limit: int = Query(50, le=200),
    offset: int = Query(0, ge=0),
):
    """
    Returns candidates ranked by score (highest first).
    Pass jd_id to filter by position. Omit to return all candidates.
    """
    async with get_session() as session:
        if position_id:
            # Join candidates with their score for this position
            q = (
                select(Candidate, ResumeScore)
                .join(
                    ResumeScore,
                    (ResumeScore.candidate_id == Candidate.id)
                    & (ResumeScore.position_id == position_id),
                    isouter=False,
                )
                .order_by(desc(ResumeScore.total_score))
                .limit(limit)
                .offset(offset)
            )
            rows = (await session.execute(q)).all()
            items = []
            for candidate, score in rows:
                breakdown = score.breakdown_json if score else None
                items.append(
                    CandidateListItem(
                        id=candidate.id,
                        name=candidate.name,
                        email=candidate.email,
                        score=round(score.total_score, 1) if score else None,
                        skills_match_pct=round(breakdown.get("skills_score", 0), 1)
                        if breakdown else None,
                        experience_score=round(breakdown.get("experience_score", 0), 1)
                        if breakdown else None,
                        current_stage=candidate.current_stage,
                        pipeline_stage=candidate.pipeline_stage,
                        created_at=str(candidate.created_at),
                    )
                )
            return items
        else:
            q = (
                select(Candidate)
                .order_by(desc(Candidate.created_at))
                .limit(limit)
                .offset(offset)
            )
            candidates = (await session.execute(q)).scalars().all()
            return [
                CandidateListItem(
                    id=c.id,
                    name=c.name,
                    email=c.email,
                    score=None,
                    skills_match_pct=None,
                    experience_score=None,
                    current_stage=c.current_stage,
                    pipeline_stage=c.pipeline_stage,
                    created_at=str(c.created_at),
                )
                for c in candidates
            ]


@router.get(
    "/candidates/{candidate_id}",
    response_model=CandidateDetail,
    summary="Get full candidate detail",
)
async def get_candidate(candidate_id: str):
    async with get_session() as session:
        result = await session.execute(
            select(Candidate)
            .options(
                selectinload(Candidate.scores)
            )
            .where(Candidate.id == candidate_id)
        )
        candidate = result.scalar_one_or_none()

    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    return CandidateDetail(
        id=candidate.id,
        name=candidate.name,
        email=candidate.email,
        phone=candidate.phone,
        parsed_json=candidate.parsed_json,
        pipeline_stage=candidate.pipeline_stage,
        scores=[
            ScoreOut(
                score_id=s.id,
                position_id=s.position_id,
                total_score=s.total_score,
                breakdown=s.breakdown_json,
                created_at=str(s.created_at),
            )
            for s in sorted(candidate.scores, key=lambda x: x.created_at, reverse=True)
        ],
        stages=[],
        created_at=str(candidate.created_at),
    )
