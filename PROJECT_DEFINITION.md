# Resume Analyzer — Project Definition & Architecture
> **AI IDE Prompt Pack** — Read this file before writing any code.
> Implement stage by stage. Each stage is independently shippable.
> Do NOT merge modules into one fat file. Keep parser, scorer, analytics separate.

---

## Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI (Python 3.11+) |
| Frontend | React + Vite + TailwindCSS |
| Structured DB | PostgreSQL |
| Vector Store | ChromaDB |
| NLP | spaCy `en_core_web_sm` |
| Embeddings | `sentence-transformers` `all-MiniLM-L6-v2` |
| ML | scikit-learn, scipy |
| LLM | Ollama (local Qwen 2.5 14B) |
| Email | smtplib + Jinja2 templates |

---

## Folder Structure (target)

```
Resume_Analizer/
├── backend/
│   ├── main.py                  # FastAPI app entry point
│   ├── routers/
│   │   ├── resume.py            # /parse-resume, /upload-bulk
│   │   ├── scoring.py           # /score-resume, /score-resume-multi-job
│   │   ├── candidates.py        # /candidates, /candidate/{id}/stage
│   │   ├── positions.py         # CRUD for job positions
│   │   ├── analytics.py         # /bias-report, /summarize-candidate
│   │   └── notifications.py     # email triggers
│   ├── services/
│   │   ├── parser.py            # PDF/DOCX parsing logic
│   │   ├── jd_parser.py         # JD text extraction
│   │   ├── scorer.py            # Weighted scoring engine
│   │   ├── embeddings.py        # ChromaDB + sentence-transformers
│   │   └── llm.py               # Ollama API calls
│   ├── analysis/
│   │   └── bias_audit.py        # Bias detection module
│   ├── models/
│   │   └── db_models.py         # SQLAlchemy ORM models
│   ├── skills_taxonomy.py       # ~200 curated tech/soft skills
│   ├── email_templates/
│   │   ├── stage_change.html
│   │   ├── high_score_alert.html
│   │   └── weekly_digest.html
│   ├── .env                     # secrets (never commit)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CandidateTable.jsx
│   │   │   ├── CandidateDrawer.jsx
│   │   │   ├── RadarChart.jsx
│   │   │   ├── StageStepper.jsx
│   │   │   ├── KanbanBoard.jsx
│   │   │   ├── BiasAuditTab.jsx
│   │   │   └── FunnelChart.jsx
│   │   ├── pages/
│   │   │   └── Dashboard.jsx
│   │   ├── api/
│   │   │   └── client.js        # Axios base client
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── .env.example                 # Template — copy to backend/.env
└── PROJECT_DEFINITION.md        # This file
```

---

## Stage 1 — Ingestion & Scoring Engine

### 1.1 Resume Parser Service

**File:** `backend/routers/resume.py` + `backend/services/parser.py`

**Endpoint:** `POST /parse-resume`
- Accepts: `multipart/form-data` with `file` field (PDF or DOCX)
- Uses `pdfplumber` for PDFs, `python-docx` for DOCX
- NER via spaCy `en_core_web_sm`
- Post-process skills against `skills_taxonomy.py`

**Returns:**
```json
{
  "name": "string",
  "email": "string",
  "phone": "string",
  "skills": ["Python", "SQL"],
  "experience": [
    { "company": "string", "role": "string", "duration_months": 12, "description": "string" }
  ],
  "education": [
    { "degree": "string", "institution": "string", "year": 2020 }
  ],
  "certifications": ["AWS Solutions Architect"],
  "total_experience_months": 36
}
```

**Error handling:** Return `422` with message for corrupt/unreadable files.

**`skills_taxonomy.py`:** Create a Python list `SKILLS` with ~200 common tech skills:
- Programming: Python, Java, JavaScript, TypeScript, Go, Rust, C++, SQL, R
- Frameworks: React, FastAPI, Django, Flask, Spring Boot, Node.js, Next.js
- Cloud: AWS, GCP, Azure, Docker, Kubernetes, Terraform
- Data: Pandas, NumPy, scikit-learn, TensorFlow, PyTorch, Spark, Kafka
- Soft: Leadership, Communication, Agile, Scrum, Project Management
- (expand to 200+)

---

### 1.2 JD Parser + Match Scorer

**File:** `backend/routers/scoring.py` + `backend/services/scorer.py` + `backend/services/jd_parser.py`

**Endpoint:** `POST /score-resume`

**Input:**
```json
{ "resume_id": "uuid", "jd_text": "string" }
```

**Scoring formula:**
| Component | Weight | Method |
|---|---|---|
| Skills match | 0.5 | Jaccard similarity: resume skills ∩ required skills |
| Experience match | 0.3 | `min(resume_years / jd_min_years, 1.0)` |
| Semantic similarity | 0.2 | cosine similarity via `all-MiniLM-L6-v2` |

**Returns:**
```json
{
  "total_score": 82.5,
  "skills_matched": ["Python", "SQL"],
  "skills_missing": ["Kubernetes", "Terraform"],
  "experience_score": 90.0,
  "semantic_score": 75.0
}
```

**DB:** Store in `resume_scores(resume_id, jd_id, score, breakdown_json, created_at)`

---

## Stage 2 — HR Dashboard UI

### 2.1 Frontend Dashboard

**Stack:** React + Vite + TailwindCSS + `recharts`

**Layout:**
- Left sidebar: list of job positions (fetch `GET /positions`)
- Right main: candidate table for selected job (fetch `GET /candidates?jd_id=X`)

**Candidate table columns:**
- Rank | Name | Score (badge: red <50, amber 50–75, green >75) | Skills Match % | Experience Match % | Current Stage | Actions

**Row click → Right drawer with:**
- Parsed resume summary
- Radar chart (`recharts`) — 5 axes: Skills, Experience, Semantic, Education, Certifications
- Stage progression stepper with timestamps
- Skills gap list (missing skills in red)

---

### 2.2 Stage Tracker

**Endpoint:** `POST /candidate/{id}/stage`
```json
{ "stage": "screening|interview|offer|hired|rejected", "notes": "string" }
```

**DB:** `candidate_stages(candidate_id, stage, notes, changed_by, changed_at)`

**Frontend:**
- Interactive stage stepper in drawer — HR clicks to advance
- Each transition is logged as an audit entry
- Kanban view toggle: columns = stages, cards = candidates

---

## Stage 3 — Workflow Pipeline

### 3.1 Bulk Upload + Multi-Job Routing

**Endpoint:** `POST /upload-bulk`
- Accepts: ZIP file of resumes
- Unzip → parse each → score all against `jd_id`
- Store all results in DB

**Endpoint:** `POST /score-resume-multi-job`
- Input: `{ resume_id }`
- Scores resume against ALL open positions
- Returns ranked list: best-fit position first

**Frontend:** "Score against all jobs" button on candidate profile drawer

**Job CRUD:** `GET/POST/PUT/DELETE /positions`
- Fields: `title`, `department`, `jd_text`, `status` (open/closed)

---

### 3.2 Email Notifications

**File:** `backend/routers/notifications.py`

**Triggers (FastAPI BackgroundTasks):**
1. Candidate stage change → email candidate
2. Score > 80 on upload → email HR
3. Weekly digest → top 5 candidates per open position (use APScheduler)

**Templates:** Jinja2 HTML in `email_templates/`
- `stage_change.html` — Dear {{name}}, your application has moved to {{stage}}...
- `high_score_alert.html` — Alert: {{name}} scored {{score}} for {{position}}
- `weekly_digest.html` — Weekly digest table

**DB:** `email_log(id, recipient, trigger_type, sent_at, status)`

**Config:** SMTP via `.env` — supports Gmail + SendGrid (see `.env.example`)

---

## Stage 4 — ML/DS Intelligence Layer

### 4.1 Vector Similarity Upgrade

**File:** `backend/services/embeddings.py`

**On resume upload:**
- Generate embedding of full resume text via `all-MiniLM-L6-v2`
- Store in ChromaDB collection `"resumes"`

**On JD creation:**
- Generate embedding of JD text
- Store in ChromaDB collection `"jds"`

**Endpoint:** `POST /find-similar-candidates?jd_id=X&top_k=10`
- Query ChromaDB for top-k by cosine similarity
- Merge score: `final_score = 0.6 * rule_score + 0.4 * vector_similarity`

**Endpoint:** `POST /find-similar-resumes?resume_id=X`
- Talent pooling: find profiles similar to a given resume

---

### 4.2 Bias Audit Module

**File:** `backend/analysis/bias_audit.py`

**Endpoint:** `GET /bias-report?jd_id=X`

**Logic:**
1. Group candidates by institution tier (top-20 vs others)
2. Run `scipy.stats.f_oneway` on score distributions → detect variance
3. Scan JD text for proxy-discriminatory keywords
4. Produce: `{ score_variance, flagged_terms: [], recommendation: "string" }`

**Frontend:** "Bias Audit" tab in job view — bar chart of score distributions

---

### 4.3 Cohort Analytics + LLM Summaries

**File:** `backend/routers/analytics.py`

**Analytics endpoints:**

| Endpoint | Description |
|---|---|
| `GET /analytics/funnel?jd_id=X` | Drop-off rate per stage |
| `GET /analytics/skill-heatmap` | CountVectorizer on all JD skills → heatmap data |
| `GET /analytics/time-to-hire?jd_id=X` | Days from applied to hired |
| `POST /summarize-candidate?id=X` | LLM 3-sentence HR summary |

**LLM Summary prompt (Ollama / Qwen 2.5 14B):**
```
Given this resume JSON: {{resume_json}}
And their score breakdown: {{score_breakdown}}
Write a 3-sentence HR summary covering:
1. Key strengths
2. Skill/experience gaps
3. Hiring recommendation
Keep it professional and concise.
```

**Cache** LLM summaries in DB column `candidate_summaries(candidate_id, summary, generated_at)`

**Frontend:** Funnel chart + skill heatmap in Analytics tab. LLM summary shown above radar chart in drawer.

---

## Database Schema (PostgreSQL)

```sql
-- Core tables
CREATE TABLE positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    department TEXT,
    jd_text TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT,
    email TEXT,
    phone TEXT,
    parsed_json JSONB,
    resume_file_path TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE resume_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidates(id),
    position_id UUID REFERENCES positions(id),
    score FLOAT,
    breakdown_json JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE candidate_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidates(id),
    position_id UUID REFERENCES positions(id),
    stage TEXT NOT NULL,
    notes TEXT,
    changed_by TEXT,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE email_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient TEXT,
    trigger_type TEXT,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT
);

CREATE TABLE candidate_summaries (
    candidate_id UUID PRIMARY KEY REFERENCES candidates(id),
    summary TEXT,
    generated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Key Architecture Rules

1. **Separation of concerns** — `parser.py`, `scorer.py`, `embeddings.py`, `bias_audit.py` are standalone modules. Routers only import from services.
2. **No fat files** — Each router file handles one domain only.
3. **Async first** — Use `async def` for all FastAPI route handlers. Use `asyncpg` or SQLAlchemy async for DB.
4. **Background tasks** — Email sending, embedding generation = FastAPI `BackgroundTasks`.
5. **Error handling** — All endpoints return structured `{ error, message, code }` on failure.
6. **CORS** — Enable for `http://localhost:5173` in dev.
7. **Stage independence** — Stage 2 can run with mock data if Stage 1 isn't complete. Stage 4 degrades gracefully if ChromaDB is unavailable.

---

## Environment Variables Reference

See `.env.example` in project root. Copy to `backend/.env` before running.

Required for each stage:
- **Stage 1:** `DATABASE_URL`, `UPLOAD_DIR`
- **Stage 2:** `VITE_API_BASE_URL`
- **Stage 3:** `SMTP_*` variables, `HR_EMAIL`
- **Stage 4:** `OLLAMA_BASE_URL`, `CHROMA_PERSIST_DIR`
