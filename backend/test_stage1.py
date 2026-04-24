#!/usr/bin/env python3
"""
test_stage1.py — Quick smoke-test for Stage 1 endpoints.
Run from backend/ with the server already running:
    python test_stage1.py

Requires: pip install httpx
"""
import sys
import json
import httpx

BASE = "http://localhost:8000/api"


def log(label: str, data):
    print(f"\n{'='*60}")
    print(f"  {label}")
    print(f"{'='*60}")
    print(json.dumps(data, indent=2, default=str))


def test_health():
    r = httpx.get("http://localhost:8000/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    log("HEALTH CHECK", r.json())


def test_create_position():
    payload = {
        "title": "Senior Python Engineer",
        "department": "Engineering",
        "jd_text": (
            "Senior Python Engineer\n"
            "We are looking for a Senior Python Engineer with 5+ years of experience.\n"
            "Required Skills: Python, FastAPI, PostgreSQL, Docker, AWS, Redis\n"
            "Nice to have: Kubernetes, Terraform, React\n"
            "You will design and build scalable microservices."
        ),
        "status": "open",
    }
    r = httpx.post(f"{BASE}/positions", json=payload)
    assert r.status_code == 201, f"Create position failed: {r.text}"
    data = r.json()
    log("CREATE POSITION", data)
    return data["id"]


def test_list_positions():
    r = httpx.get(f"{BASE}/positions")
    assert r.status_code == 200, f"List positions failed: {r.text}"
    log("LIST POSITIONS", r.json())


def test_parse_resume(filepath: str, position_id: str):
    with open(filepath, "rb") as f:
        ext = filepath.rsplit(".", 1)[-1]
        mime = "application/pdf" if ext == "pdf" else (
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
        r = httpx.post(
            f"{BASE}/parse-resume",
            files={"file": (filepath, f, mime)},
            timeout=60,
        )
    assert r.status_code == 200, f"Parse resume failed: {r.text}"
    data = r.json()
    log("PARSE RESUME", data)
    return data["candidate_id"]


def test_score_resume(candidate_id: str, position_id: str):
    jd_text = (
        "Senior Python Engineer\n"
        "We are looking for a Senior Python Engineer with 5+ years of experience.\n"
        "Required Skills: Python, FastAPI, PostgreSQL, Docker, AWS, Redis\n"
    )
    r = httpx.post(
        f"{BASE}/score-resume",
        json={
            "candidate_id": candidate_id,
            "jd_text": jd_text,
            "position_id": position_id,
        },
        timeout=120,
    )
    assert r.status_code == 200, f"Score resume failed: {r.text}"
    log("SCORE RESUME", r.json())


def test_list_candidates(position_id: str):
    r = httpx.get(f"{BASE}/candidates", params={"jd_id": position_id})
    assert r.status_code == 200, f"List candidates failed: {r.text}"
    log("LIST CANDIDATES", r.json())


if __name__ == "__main__":
    resume_file = sys.argv[1] if len(sys.argv) > 1 else None

    print("\n🚀 Resume Analyzer — Stage 1 Smoke Test")
    print("Make sure the server is running: uvicorn main:app --reload --port 8000\n")

    try:
        test_health()
        pos_id = test_create_position()
        test_list_positions()

        if resume_file:
            cand_id = test_parse_resume(resume_file, pos_id)
            test_score_resume(cand_id, pos_id)
            test_list_candidates(pos_id)
        else:
            print("\n⚠️  No resume file provided. Pass a PDF/DOCX path as argument:")
            print("   python test_stage1.py /path/to/resume.pdf")

        print("\n✅  All tests passed!")

    except AssertionError as e:
        print(f"\n❌  Test failed: {e}")
        sys.exit(1)
    except httpx.ConnectError:
        print("\n❌  Cannot connect to server. Run: uvicorn main:app --reload --port 8000")
        sys.exit(1)
