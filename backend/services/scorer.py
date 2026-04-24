"""
services/scorer.py — Weighted resume-to-JD scoring engine.

Scoring formula:
  total_score = (skills_score * 0.5) + (experience_score * 0.3) + (semantic_score * 0.2)

All scores are 0–100 floats.
Model is loaded once at import time (lazy, thread-safe).
"""
from __future__ import annotations

import logging
from functools import lru_cache
from typing import Any

logger = logging.getLogger(__name__)

# ── Sentence-Transformers (lazy-loaded) ───────────────────────────────────────
_MODEL = None


def _get_model():
    global _MODEL
    if _MODEL is None:
        from sentence_transformers import SentenceTransformer
        logger.info("Loading sentence-transformers model...")
        _MODEL = SentenceTransformer("all-MiniLM-L6-v2")
        logger.info("Model loaded.")
    return _MODEL


# ── Public API ────────────────────────────────────────────────────────────────

def score_resume(
    parsed_resume: dict[str, Any],
    parsed_jd: dict[str, Any],
) -> dict[str, Any]:
    """
    Score a parsed resume against a parsed JD.

    Args:
        parsed_resume: Output of services.parser.parse_resume_bytes()
        parsed_jd:     Output of services.jd_parser.parse_jd()

    Returns:
        {
            total_score: float,          # 0–100
            skills_score: float,         # 0–100
            experience_score: float,     # 0–100
            semantic_score: float,       # 0–100
            skills_matched: list[str],
            skills_missing: list[str],
        }
    """
    skills_score, matched, missing = _skills_score(parsed_resume, parsed_jd)
    experience_score = _experience_score(parsed_resume, parsed_jd)
    semantic_score = _semantic_score(parsed_resume, parsed_jd)

    total = round(
        (skills_score * 0.5) + (experience_score * 0.3) + (semantic_score * 0.2),
        2,
    )

    return {
        "total_score": min(total, 100.0),
        "skills_score": round(skills_score, 2),
        "experience_score": round(experience_score, 2),
        "semantic_score": round(semantic_score, 2),
        "skills_matched": matched,
        "skills_missing": missing,
    }


# ── Component scorers ─────────────────────────────────────────────────────────

def _skills_score(
    resume: dict, jd: dict
) -> tuple[float, list[str], list[str]]:
    """Jaccard similarity between resume skills and required JD skills."""
    resume_skills = set(s.lower() for s in resume.get("skills", []))
    required = set(s.lower() for s in jd.get("required_skills", []))

    if not required:
        return 50.0, [], []  # No skills in JD → neutral score

    intersection = resume_skills & required
    union = resume_skills | required

    jaccard = len(intersection) / len(union) if union else 0.0

    matched = [s for s in jd.get("required_skills", []) if s.lower() in resume_skills]
    missing = [s for s in jd.get("required_skills", []) if s.lower() not in resume_skills]

    return jaccard * 100, matched, missing


def _experience_score(resume: dict, jd: dict) -> float:
    """
    Normalized ratio: resume_years / jd_min_years, capped at 1.0.
    Returns 100 if JD has no experience requirement.
    """
    jd_min_years: float = jd.get("min_experience_years", 0.0)
    resume_months: int = resume.get("total_experience_months", 0)
    resume_years = resume_months / 12.0

    if jd_min_years <= 0:
        return 100.0  # No requirement → full score

    ratio = min(resume_years / jd_min_years, 1.0)
    return ratio * 100


def _semantic_score(resume: dict, jd: dict) -> float:
    """
    Cosine similarity between the resume summary embedding
    and the JD text embedding using sentence-transformers.
    Falls back to 50.0 if model unavailable.
    """
    try:
        import numpy as np
        model = _get_model()

        resume_text = _resume_summary_text(resume)
        jd_text = jd.get("raw_text", "")[:2000]

        if not resume_text or not jd_text:
            return 50.0

        embeddings = model.encode([resume_text, jd_text], normalize_embeddings=True)
        cosine_sim = float(np.dot(embeddings[0], embeddings[1]))
        # cosine_sim is in [-1, 1] → map to [0, 100]
        return round(((cosine_sim + 1) / 2) * 100, 2)

    except Exception as e:
        logger.warning(f"Semantic scoring failed, using default 50: {e}")
        return 50.0


def _resume_summary_text(resume: dict) -> str:
    """Build a short text blob from resume for embedding."""
    parts = []
    if resume.get("name"):
        parts.append(resume["name"])
    if resume.get("skills"):
        parts.append("Skills: " + ", ".join(resume["skills"][:30]))
    for exp in resume.get("experience", [])[:3]:
        if exp.get("role"):
            parts.append(exp["role"])
        if exp.get("description"):
            parts.append(exp["description"][:200])
    for edu in resume.get("education", [])[:2]:
        if edu.get("degree"):
            parts.append(edu["degree"])
    return " ".join(parts)[:1000]
