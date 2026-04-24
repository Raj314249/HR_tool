"""
services/parser.py — PDF/DOCX resume parsing with spaCy NER.
Returns a structured ResumeData dict. No DB calls here.
"""
from __future__ import annotations

import io
import re
import logging
from typing import Any

import pdfplumber
import spacy
from docx import Document

from skills_taxonomy import match_skills

logger = logging.getLogger(__name__)

# ── Load spaCy model once at import time ──────────────────────────────────────
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    raise RuntimeError(
        "spaCy model not found. Run: python -m spacy download en_core_web_sm"
    )

# ── Regex patterns ────────────────────────────────────────────────────────────
_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
_PHONE_RE = re.compile(
    r"(\+?\d{1,3}[\s\-.]?)?(\(?\d{2,4}\)?[\s\-.]?)?\d{3,4}[\s\-.]?\d{4}"
)
_DURATION_RE = re.compile(
    r"(\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4})"
    r"\s*(?:–|—|-|to)\s*"
    r"(\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}"
    r"|present|current|now)",
    re.IGNORECASE,
)
_YEAR_RE = re.compile(r"\b(19|20)\d{2}\b")

# Section header keywords
_EXP_HEADERS = {
    "experience", "work experience", "employment", "work history",
    "professional experience", "career", "positions held",
}
_EDU_HEADERS = {
    "education", "academic background", "qualifications",
    "educational background", "academic qualifications",
}
_CERT_HEADERS = {
    "certifications", "certificates", "licenses", "awards",
    "professional certifications",
}
_SKILL_HEADERS = {
    "skills", "technical skills", "core competencies", "competencies",
    "technologies", "tech stack", "tools",
}


# ── Public API ────────────────────────────────────────────────────────────────

def parse_resume_bytes(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """
    Entry point. Accepts raw bytes + filename extension.
    Returns structured ResumeData dict.
    Raises ValueError for unsupported types, RuntimeError for corrupt files.
    """
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "pdf":
        text = _extract_pdf(file_bytes)
    elif ext in ("docx", "doc"):
        text = _extract_docx(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: .{ext}. Upload PDF or DOCX.")

    if not text or len(text.strip()) < 50:
        raise RuntimeError("Could not extract readable text from the file. It may be image-based or corrupt.")

    return _parse_text(text)


# ── Text extraction ───────────────────────────────────────────────────────────

def _extract_pdf(data: bytes) -> str:
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            pages = [page.extract_text() or "" for page in pdf.pages]
        return "\n".join(pages)
    except Exception as e:
        raise RuntimeError(f"Failed to read PDF: {e}") from e


def _extract_docx(data: bytes) -> str:
    try:
        doc = Document(io.BytesIO(data))
        return "\n".join(p.text for p in doc.paragraphs)
    except Exception as e:
        raise RuntimeError(f"Failed to read DOCX: {e}") from e


# ── Core parser ───────────────────────────────────────────────────────────────

def _parse_text(text: str) -> dict[str, Any]:
    doc = nlp(text[:100_000])  # cap for performance

    name = _extract_name(doc)
    email = _extract_email(text)
    phone = _extract_phone(text)

    sections = _split_sections(text)

    skills = _extract_skills(text, sections)
    experience, total_months = _extract_experience(text, sections)
    education = _extract_education(sections)
    certifications = _extract_certifications(sections)

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "skills": skills,
        "experience": experience,
        "education": education,
        "certifications": certifications,
        "total_experience_months": total_months,
    }


# ── Field extractors ──────────────────────────────────────────────────────────

def _extract_name(doc) -> str | None:
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            parts = ent.text.strip().split()
            # Return first + last only (skip middle names like "Raj Mayurbhai Patel" → "Raj Patel")
            if len(parts) >= 2:
                return f"{parts[0]} {parts[-1]}"
            return ent.text.strip()
    # Fallback: first non-empty line that looks like a name
    for line in doc.text.split("\n"):
        line = line.strip()
        if line and len(line.split()) <= 5 and not _EMAIL_RE.search(line):
            parts = line.split()
            return f"{parts[0]} {parts[-1]}" if len(parts) >= 2 else line
    return None


def _extract_email(text: str) -> str | None:
    m = _EMAIL_RE.search(text)
    return m.group() if m else None


def _extract_phone(text: str) -> str | None:
    m = _PHONE_RE.search(text)
    return m.group().strip() if m else None


def _split_sections(text: str) -> dict[str, str]:
    """Split resume text into named sections by detecting header lines."""
    lines = text.split("\n")
    sections: dict[str, list[str]] = {"_header": []}
    current = "_header"

    for line in lines:
        stripped = line.strip().rstrip(":").lower()
        if stripped in (
            _EXP_HEADERS | _EDU_HEADERS | _CERT_HEADERS | _SKILL_HEADERS
        ):
            current = stripped
            sections[current] = []
        else:
            sections.setdefault(current, []).append(line)

    return {k: "\n".join(v) for k, v in sections.items()}


def _section_text(sections: dict[str, str], headers: set[str]) -> str:
    for header in headers:
        if header in sections:
            return sections[header]
    return ""


def _extract_skills(text: str, sections: dict[str, str]) -> list[str]:
    skill_section = _section_text(sections, _SKILL_HEADERS)
    source = skill_section if skill_section else text
    tokens = re.split(r"[,\n|•·/\\]", source)
    tokens = [t.strip() for t in tokens if t.strip()]
    return match_skills(tokens)


def _extract_experience(
    text: str, sections: dict[str, str]
) -> tuple[list[dict], int]:
    exp_text = _section_text(sections, _EXP_HEADERS)
    if not exp_text:
        exp_text = text

    experiences: list[dict] = []
    total_months = 0

    # Split by duration patterns to find job blocks
    blocks = re.split(r"\n{2,}", exp_text.strip())
    for block in blocks:
        if not block.strip():
            continue
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue

        role = lines[0] if lines else None
        company = lines[1] if len(lines) > 1 else None
        description = " ".join(lines[2:]) if len(lines) > 2 else ""

        duration_months = _estimate_duration(block)
        total_months += duration_months

        experiences.append({
            "company": company,
            "role": role,
            "duration_months": duration_months,
            "description": description[:500],
        })

    # If no structured blocks found, estimate from year mentions
    if total_months == 0:
        years_found = [int(y) for y in _YEAR_RE.findall(text)]
        if len(years_found) >= 2:
            total_months = (max(years_found) - min(years_found)) * 12

    return experiences[:10], total_months  # cap at 10 jobs


def _estimate_duration(text: str) -> int:
    """Estimate duration in months from text containing date ranges."""
    from datetime import datetime
    matches = _DURATION_RE.findall(text)
    total = 0
    for start_str, end_str in matches:
        try:
            start = _parse_month_year(start_str.strip())
            if re.search(r"present|current|now", end_str, re.IGNORECASE):
                end = datetime.now()
            else:
                end = _parse_month_year(end_str.strip())
            if start and end:
                delta = (end.year - start.year) * 12 + (end.month - start.month)
                total += max(0, delta)
        except Exception:
            pass
    return total


def _parse_month_year(s: str):
    from datetime import datetime
    formats = ["%b %Y", "%B %Y", "%b. %Y"]
    for fmt in formats:
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            continue
    return None


def _extract_education(sections: dict[str, str]) -> list[dict]:
    edu_text = _section_text(sections, _EDU_HEADERS)
    if not edu_text:
        return []

    entries = []
    blocks = re.split(r"\n{2,}", edu_text.strip())
    for block in blocks:
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue
        degree = lines[0]
        institution = lines[1] if len(lines) > 1 else None
        years = _YEAR_RE.findall(block)
        year = int(years[-1]) if years else None
        entries.append({"degree": degree, "institution": institution, "year": year})

    return entries[:5]


def _extract_certifications(sections: dict[str, str]) -> list[str]:
    cert_text = _section_text(sections, _CERT_HEADERS)
    if not cert_text:
        return []
    lines = [l.strip().lstrip("•·-").strip() for l in cert_text.split("\n") if l.strip()]
    return [l for l in lines if len(l) > 3][:10]
