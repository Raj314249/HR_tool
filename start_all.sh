#!/bin/bash

echo "====================================="
echo "🚀 Starting AI Resume Analyzer..."
echo "====================================="

echo "🧹 Cleaning up old processes..."
pkill -f "uvicorn main:app" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true
sleep 1

# Function to clean up background processes on exit
cleanup() {
    echo ""
    echo "🛑 Stopping all services..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    echo "✅ All services stopped."
    exit 0
}

# Trap Ctrl+C (SIGINT) and SIGTERM to run the cleanup function
trap cleanup SIGINT SIGTERM

# 1. Start the FastAPI Backend
echo "[1/2] Booting FastAPI Backend on port 8008..."
cd backend
source venv/bin/activate
uvicorn main:app --port 8008 --reload &
BACKEND_PID=$!

# 2. Start the React Frontend
echo "[2/2] Booting React Vite Frontend on port 5178..."
cd ../frontend
npm run dev -- --host &
FRONTEND_PID=$!

# Print success message
echo ""
echo "====================================="
echo "✨ System is Online!"
echo "🖥️  Frontend: http://localhost:5178"
echo "⚙️  Backend:  http://localhost:8008"
echo "====================================="
echo "(Press Ctrl+C to stop both servers)"

# Wait for background processes so the script doesn't exit immediately
wait $BACKEND_PID $FRONTEND_PID
