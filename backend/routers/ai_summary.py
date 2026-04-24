"""
routers/ai_summary.py — Gemini-powered candidate summary endpoint.
POST /api/ai-summary/{candidate_id}
Uses the new google-genai SDK (replaces deprecated google-generativeai).
"""
from __future__ import annotations

import json
import logging
import re
import time

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from config import get_settings
from database import get_session
from models.db_models import Candidate, ResumeScore

router = APIRouter(prefix="/api", tags=["AI Summary"])
logger = logging.getLogger(__name__)
settings = get_settings()


@router.post("/ai-summary/{candidate_id}", summary="Generate AI summary for a candidate")
async def generate_ai_summary(candidate_id: str, position_id: str | None = None):
    """
    Uses Gemini to generate a natural-language hiring recommendation.
    - Returns cached summary if already generated (avoids repeat API calls).
    - Retries up to 3 times with backoff on 429 quota errors.
    - Uses new google-genai SDK (not deprecated google-generativeai).
    """
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key not configured. Add GEMINI_API_KEY to backend/.env"
        )

    # ── Load candidate + latest score ─────────────────────────────────────────
    async with get_session() as session:
        result = await session.execute(
            select(Candidate).where(Candidate.id == candidate_id)
        )
        candidate = result.scalar_one_or_none()

        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found.")

        # ── Return cached summary instantly ───────────────────────────────────
        if candidate.llm_summary:
            try:
                return json.loads(candidate.llm_summary)
            except Exception:
                pass  # If corrupt JSON, regenerate

        # Fetch latest score (optionally by position)
        score_query = select(ResumeScore).where(ResumeScore.candidate_id == candidate_id)
        if position_id:
            score_query = score_query.where(ResumeScore.position_id == position_id)
        score_query = score_query.order_by(ResumeScore.created_at.desc()).limit(1)
        score_result = await session.execute(score_query)
        score = score_result.scalar_one_or_none()

    parsed = candidate.parsed_json or {}
    breakdown = score.breakdown_json if score else {}

    # ── Build prompt ──────────────────────────────────────────────────────────
    skills = ", ".join(parsed.get("skills", [])) or "Not detected"
    experience_months = parsed.get("total_experience_months", 0)
    experience_years = round(experience_months / 12, 1) if experience_months else 0
    education = "; ".join(
        f"{e.get('degree', '')} from {e.get('institution', '')}"
        for e in parsed.get("education", [])
    ) or "Not specified"
    certifications = ", ".join(parsed.get("certifications", [])) or "None"
    matched = ", ".join(breakdown.get("skills_matched", [])) or "None"
    missing = ", ".join(breakdown.get("skills_missing", [])) or "None"
    total_score = score.total_score if score else "N/A"

    prompt = f"""You are an expert HR recruiter AI. Analyze the following candidate data and provide a structured hiring recommendation.

Candidate: {candidate.name or 'Unknown'}
Email: {candidate.email or 'N/A'}
Total Experience: {experience_years} years
Education: {education}
Certifications: {certifications}
Detected Skills: {skills}
Skills Matched to JD: {matched}
Skills Missing from JD: {missing}
AI Match Score: {total_score}/100

Respond ONLY in this exact JSON format (no markdown, no extra text):
{{
  "recommendation": "Strongly Recommend | Recommend | Maybe | Not Recommended",
  "summary": "2-3 sentence overall assessment",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "interview_questions": ["question 1", "question 2", "question 3"]
}}"""

    # ── Call Gemini with retry + exponential backoff ───────────────────────────
    max_retries = 3
    last_error = None

    for attempt in range(max_retries):
        try:
            from google import genai

            client = genai.Client(api_key=settings.gemini_api_key)
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
            )
            raw = response.text.strip()

            # Strip markdown fences if present
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            raw = raw.strip()

            result_json = json.loads(raw)

            # ── Persist summary to DB so next call returns instantly ───────────
            async with get_session() as session:
                res2 = await session.execute(
                    select(Candidate).where(Candidate.id == candidate_id)
                )
                c = res2.scalar_one_or_none()
                if c:
                    c.llm_summary = json.dumps(result_json)
                    session.add(c)
                    await session.commit()

            return result_json

        except Exception as e:
            last_error = e
            err_str = str(e)

            if "429" in err_str or "quota" in err_str.lower() or "rate" in err_str.lower():
                # Extract suggested retry delay from error message (e.g. "retry in 19s")
                wait = 20 * (attempt + 1)  # fallback: 20s, 40s, 60s
                m = re.search(r"retry[^\d]*(\d+)", err_str, re.IGNORECASE)
                if m:
                    wait = int(m.group(1)) + 3  # add 3s buffer
                logger.warning(
                    f"Gemini rate limited (attempt {attempt + 1}/{max_retries}). "
                    f"Waiting {wait}s before retry..."
                )
                time.sleep(wait)
            else:
                # Non-rate-limit error — fail fast
                logger.exception("Gemini call failed with non-retryable error")
                break

    raise HTTPException(
        status_code=429 if "429" in str(last_error) else 500,
        detail=(
            f"AI Summary temporarily unavailable — Gemini quota exceeded. "
            f"Please wait ~1 minute and try again. "
            f"(Free tier: 15 requests/minute)"
        ),
    )
