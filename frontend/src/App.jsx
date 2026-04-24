import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CandidateAnalysisPage from './pages/CandidateAnalysisPage';
import AuthPage from './pages/AuthPage';
import client from './api/client';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await client.get('/auth/me');
          setIsAuthenticated(true);
        } catch (e) {
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  if (loading) return <div className="h-screen bg-slate-50 flex items-center justify-center">Loading...</div>;

  if (!isAuthenticated) {
    return (
      <Router>
        <Routes>
          <Route path="*" element={<AuthPage onLoginSuccess={() => setIsAuthenticated(true)} />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
        <Routes>
          <Route path="/" element={<Dashboard onLogout={() => { localStorage.removeItem('token'); setIsAuthenticated(false); }} />} />
          <Route path="/candidate/:id" element={<CandidateAnalysisPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
