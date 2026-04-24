# Resume Analyzer

> **For AI IDEs (Cursor, Windsurf, Copilot, etc.):**
> Read `PROJECT_DEFINITION.md` first. It contains the full architecture, all endpoint specs, DB schema, and stage-by-stage implementation plan. Implement one stage at a time. Do NOT start Stage 2 until Stage 1 is working end-to-end.

---

## Quick Setup

### 1. Clone & prepare env

```bash
cp .env.example backend/.env
# Edit backend/.env with your actual values
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### 4. PostgreSQL

```bash
# Create database
createdb resume_analyzer
# Tables are created automatically via SQLAlchemy on first run
```

### 5. ChromaDB (Stage 4 only)

```bash
# ChromaDB runs embedded — no separate server needed.
# Set CHROMA_PERSIST_DIR in backend/.env
```

### 6. Ollama / Qwen 2.5 (Stage 4 only)

```bash
# Install Ollama: https://ollama.com
ollama pull qwen2.5:14b
ollama serve   # runs on http://localhost:11434
```

---

## Environment Variables Needed Per Stage

| Stage | Required `.env` keys |
|---|---|
| Stage 1 | `DATABASE_URL`, `UPLOAD_DIR` |
| Stage 2 | `VITE_API_BASE_URL` (in `frontend/.env`) |
| Stage 3 | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `HR_EMAIL`, `EMAIL_FROM` |
| Stage 4 | `CHROMA_PERSIST_DIR`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |

Full variable reference → see `.env.example`

---

## Implementation Stages

| Stage | Feature | Est. Time |
|---|---|---|
| **Stage 1** | PDF/DOCX parsing, NLP entity extraction, JD parser, weighted scorer | 2–3 days |
| **Stage 2** | React dashboard, candidate table, radar chart, stage tracker, Kanban | 2–3 days |
| **Stage 3** | Bulk upload, multi-job routing, email notifications, CRUD for positions | 2–3 days |
| **Stage 4** | Vector embeddings, bias audit, cohort analytics, LLM summaries | 2–3 days |

---

## API Overview

| Method | Endpoint | Stage | Description |
|---|---|---|---|
| POST | `/parse-resume` | 1 | Upload + parse PDF/DOCX |
| POST | `/score-resume` | 1 | Score resume against a JD |
| GET | `/candidates` | 2 | List candidates for a JD |
| POST | `/candidate/{id}/stage` | 2 | Update candidate stage |
| GET/POST | `/positions` | 3 | CRUD job positions |
| POST | `/upload-bulk` | 3 | ZIP bulk resume upload |
| POST | `/score-resume-multi-job` | 3 | Score against all open jobs |
| POST | `/find-similar-candidates` | 4 | Vector similarity search |
| POST | `/find-similar-resumes` | 4 | Talent pool matching |
| GET | `/bias-report` | 4 | Bias audit for a JD |
| GET | `/analytics/funnel` | 4 | Stage drop-off funnel |
| GET | `/analytics/skill-heatmap` | 4 | Skill demand heatmap |
| POST | `/summarize-candidate` | 4 | LLM HR summary |

---

## Architecture Rules (for AI IDEs)

1. **Modular** — `parser.py`, `scorer.py`, `embeddings.py`, `bias_audit.py` are standalone. Routers only call services.
2. **Async** — All route handlers use `async def`. DB calls use async drivers.
3. **Background tasks** — Email sending and embedding generation use FastAPI `BackgroundTasks`.
4. **Stage independence** — Each stage works without the next. Stage 4 degrades gracefully if Ollama/ChromaDB is unavailable.
5. **Config via env** — Zero hardcoded secrets. All config from `backend/.env`.

---

## Full Architecture Reference

→ See [`PROJECT_DEFINITION.md`](./PROJECT_DEFINITION.md)
