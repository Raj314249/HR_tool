@echo off
setlocal enabledelayedexpansion
title HR Intelligence — Starting Services

echo.
echo ============================================================
echo   HR Intelligence Platform — Starting...
echo ============================================================
echo.

:: ── Check venv exists ─────────────────────────────────────────
if not exist "backend\venv\Scripts\activate.bat" (
    echo [ERROR] Virtual environment not found.
    echo         Please run workspace_setup.bat first.
    pause & exit /b 1
)

:: ── Check .env exists ─────────────────────────────────────────
if not exist "backend\.env" (
    echo [ERROR] backend\.env not found.
    echo         Please place your .env file in the backend\ folder.
    pause & exit /b 1
)

:: ── Kill any existing processes on ports 8008 and 5178 ────────
echo [1/3] Cleaning up old processes...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":8008"') do (
    taskkill /F /PID %%a >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":5178"') do (
    taskkill /F /PID %%a >nul 2>&1
)
echo [OK] Ports cleared.

:: ── Start Backend ─────────────────────────────────────────────
echo [2/3] Starting FastAPI Backend on port 8008...
start "HR Backend" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate.bat && uvicorn main:app --host 127.0.0.1 --port 8008 --reload"
timeout /t 3 /nobreak >nul

:: ── Start Frontend ────────────────────────────────────────────
echo [3/3] Starting Vite Frontend on port 5178...
start "HR Frontend" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 5178"
timeout /t 4 /nobreak >nul

:: ── Done ──────────────────────────────────────────────────────
echo.
echo ============================================================
echo   HR Intelligence Platform is Online!
echo.
echo   Frontend:  http://localhost:5178
echo   Backend:   http://localhost:8008
echo   API Docs:  http://localhost:8008/docs
echo.
echo   Two terminal windows have opened.
echo   Close them or press Ctrl+C in each to stop the servers.
echo ============================================================
echo.
pause
