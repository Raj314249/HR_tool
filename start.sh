#!/bin/bash
# start.sh — One-command setup and launch for Resume Analyzer backend
# Usage: bash start.sh

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/backend"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║      Resume Analyzer — Backend Start     ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── 1. Virtual env ──────────────────────────────────────────
if [ ! -d "venv" ]; then
  echo "📦 Creating virtual environment..."
  python3 -m venv venv
fi
source venv/bin/activate

# ── 2. Dependencies ─────────────────────────────────────────
echo "📥 Installing dependencies..."
pip install -q --upgrade pip
pip install -q -r requirements.txt

# ── 3. spaCy model ──────────────────────────────────────────
if ! python -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null; then
  echo "🧠 Downloading spaCy model..."
  python -m spacy download en_core_web_sm
fi

# ── 4. .env check ───────────────────────────────────────────
if [ ! -f ".env" ]; then
  echo "⚠️  No .env found. Copying from ../.env.example"
  cp ../.env.example .env
  echo "   → Edit backend/.env with your DATABASE_URL before continuing."
  exit 1
fi

# ── 5. Uploads dir ──────────────────────────────────────────
mkdir -p uploads chroma_data

# ── 6. Launch ───────────────────────────────────────────────
echo ""
echo "🚀 Starting FastAPI server on http://localhost:8000"
echo "   Docs: http://localhost:8000/docs"
echo ""
uvicorn main:app --reload --host 0.0.0.0 --port 8000
