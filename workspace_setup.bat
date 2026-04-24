# =====================================================================
# HR Intelligence Platform — Windows Setup Script
# =====================================================================
# Run this ONCE after cloning the repo on a new Windows machine.
# Place your backend\.env file before running this.
# =====================================================================
@echo off
setlocal enabledelayedexpansion
title HR Intelligence — Workspace Setup

echo.
echo ============================================================
echo   HR Intelligence Platform — First-Time Setup
echo ============================================================
echo.

:: ── Verify Prerequisites ──────────────────────────────────────
echo [1/6] Checking prerequisites...

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python 3.11+ not found. Download from https://python.org
    echo         Make sure to check "Add Python to PATH" during install.
    pause & exit /b 1
)

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Download from https://nodejs.org
    pause & exit /b 1
)

where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm not found. It comes with Node.js.
    pause & exit /b 1
)

python --version
node --version
npm --version
echo [OK] All prerequisites found.
echo.

:: ── Check for .env file ───────────────────────────────────────
echo [2/6] Checking for backend\.env file...
if not exist "backend\.env" (
    echo [ERROR] backend\.env not found!
    echo.
    echo   Please create backend\.env based on backend\.env.example
    echo   Minimum required:
    echo     GEMINI_API_KEY=your_key_here
    echo     SECRET_KEY=any_random_long_string
    echo     DATABASE_URL=sqlite+aiosqlite:///./resume_analyzer.db
    echo.
    pause & exit /b 1
)
echo [OK] backend\.env found.
echo.

:: ── Python Virtual Environment ────────────────────────────────
echo [3/6] Setting up Python virtual environment...
if not exist "backend\venv" (
    echo Creating venv...
    python -m venv backend\venv
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create venv.
        pause & exit /b 1
    )
    echo [OK] venv created.
) else (
    echo [OK] venv already exists, skipping.
)
echo.

:: ── Install Python Dependencies ───────────────────────────────
echo [4/6] Installing Python packages (this may take a few minutes)...
call backend\venv\Scripts\activate.bat
pip install --upgrade pip --quiet
pip install -r backend\requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] pip install failed. Check your internet connection.
    pause & exit /b 1
)
echo [OK] Python packages installed.
echo.

:: ── Download spaCy language model ─────────────────────────────
echo       Downloading spaCy English model...
python -m spacy download en_core_web_sm --quiet
echo [OK] spaCy model ready.
echo.

:: ── Install Node Dependencies ─────────────────────────────────
echo [5/6] Installing Node.js packages...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed.
    cd ..
    pause & exit /b 1
)
cd ..
echo [OK] Node packages installed.
echo.

:: ── Done ──────────────────────────────────────────────────────
echo [6/6] Setup complete!
echo.
echo ============================================================
echo   Setup finished successfully!
echo.
echo   Next step: run  start_all.bat  to launch the platform.
echo ============================================================
echo.
pause
