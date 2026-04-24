@echo off
echo =====================================
echo  Starting AI Resume Analyzer...
echo =====================================

echo [1/2] Booting FastAPI Backend on port 8000...
start "Resume Analyzer - Backend" cmd /k "cd backend && call venv\Scripts\activate.bat && uvicorn main:app --port 8000 --reload"

echo [2/2] Booting React Vite Frontend on port 5173...
start "Resume Analyzer - Frontend" cmd /k "cd frontend && npm run dev -- --host"

echo.
echo =====================================
echo  System is Online in separate windows!
echo  Frontend: http://localhost:5173
echo  Backend:  http://localhost:8000
echo =====================================
echo (Close the popped-up windows to stop the servers)
pause
