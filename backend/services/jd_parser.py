"""
services/jd_parser.py — Job Description parser.
Extracts structured fields from raw JD text.
No DB calls. Pure text processing.
"""
from __future__ import annotations

import re
from typing import Any

from skills_taxonomy import match_skills, SKILLS_MAP

# ── Patterns ──────────────────────────────────────────────────────────────────
_EXP_RE = re.compile(
    r"(\d+)\+?\s*(?:–|-|to)\s*(\d+)?\s*years?|"
    r"(\d+)\+?\s*years?\s+(?:of\s+)?experience",
    re.IGNORECASE,
)
_NICE_KEYWORDS = re.compile(
    r"\b(nice[\s\-]to[\s\-]have|preferred|bonus|plus|advantageous|desirable)\b",
    re.IGNORECASE,
)


def parse_jd(jd_text: str) -> dict[str, Any]:
    """
    Parse a JD text string into structured fields.

    Returns:
        {
            role_title: str,
            required_skills: list[str],
            nice_to_have_skills: list[str],
            min_experience_years: float,
            raw_text: str,
        }
    """
    role_title = _extract_role_title(jd_text)
    min_exp = _extract_min_experience(jd_text)
    required_skills, nice_skills = _extract_skills_split(jd_text)

    return {
        "role_title": role_title,
        "required_skills": required_skills,
        "nice_to_have_skills": nice_skills,
        "min_experience_years": min_exp,
        "raw_text": jd_text,
    }


# ── Extractors ────────────────────────────────────────────────────────────────

def _extract_role_title(text: str) -> str | None:
    """Use the first non-empty line as the role title heuristic."""
    for line in text.split("\n"):
        line = line.strip()
        if line and len(line) < 100:
            return line
    return None


def _extract_min_experience(text: str) -> float:
    """Find the minimum years of experience required."""
    matches = _EXP_RE.findall(text)
    years: list[float] = []
    for m in matches:
        # m is a tuple of 3 groups
        for group in m:
            if group:
                try:
                    years.append(float(group))
                except ValueError:
                    pass
    return min(years) if years else 0.0


def _extract_skills_split(text: str) -> tuple[list[str], list[str]]:
    """
    Split JD into required vs nice-to-have sections then extract skills.
    Falls back to treating all skills as required if no nice-to-have section found.
    """
    lines = text.split("\n")
    required_lines: list[str] = []
    nice_lines: list[str] = []
    in_nice = False

    for line in lines:
        if _NICE_KEYWORDS.search(line):
            in_nice = True
        if in_nice:
            nice_lines.append(line)
        else:
            required_lines.append(line)

    required_text = " ".join(required_lines)
    nice_text = " ".join(nice_lines)

    required_skills = _skills_from_text(required_text)
    nice_skills = _skills_from_text(nice_text)

    # Remove skills that appear in required from nice (avoid duplication)
    req_set = set(required_skills)
    nice_skills = [s for s in nice_skills if s not in req_set]

    return required_skills, nice_skills


def _skills_from_text(text: str) -> list[str]:
    """Extract taxonomy-matched skills from arbitrary text."""
    tokens = re.split(r"[,\n|•·/\\()\[\]]", text)
    tokens = [t.strip() for t in tokens if t.strip()]
    return match_skills(tokens)
