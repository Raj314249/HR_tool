import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Building2, Users, Loader2, ArrowRight } from 'lucide-react';
import client from '../api/client';

export default function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration Only State
  const [hrName, setHrName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [totalEmployees, setTotalEmployees] = useState('');
  const [maleCount, setMaleCount] = useState('');
  const [femaleCount, setFemaleCount] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const res = await client.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.access_token);
        localStorage.setItem('user_id', res.data.user_id);
        localStorage.setItem('company_id', res.data.company_id);
        localStorage.setItem('hr_name', res.data.name || email);
        onLoginSuccess();
      } else {
        const res = await client.post('/auth/register', {
          email,
          password,
          name: hrName,
          company_name: companyName,
          total_employees: parseInt(totalEmployees) || 0,
          male_count: parseInt(maleCount) || 0,
          female_count: parseInt(femaleCount) || 0
        });
        localStorage.setItem('token', res.data.access_token);
        localStorage.setItem('user_id', res.data.user_id);
        localStorage.setItem('company_id', res.data.company_id);
        localStorage.setItem('hr_name', res.data.name || hrName);
        onLoginSuccess();
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-slate-900 px-8 py-10 text-center text-white">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight mb-1">HR Intelligence OS</h1>
          <p className="text-sm text-slate-300 font-medium">
            {isLogin ? 'Sign in to your workspace' : 'Set up your company workspace'}
          </p>
        </div>

        <div className="p-8">
          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm mb-6 border border-red-100 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                placeholder="hr@company.com" />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                placeholder="••••••••" />
            </div>

            {!isLogin && (
              <div className="pt-4 mt-4 border-t border-slate-100 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Your Name (HR Manager)</label>
                  <input type="text" required value={hrName} onChange={e => setHrName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="e.g. Raj Patel" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Company Name</label>
                  <input type="text" required value={companyName} onChange={e => setCompanyName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Acme Corp" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Total Staff</label>
                    <input type="number" required value={totalEmployees} onChange={e => setTotalEmployees(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Male Count</label>
                    <input type="number" required value={maleCount} onChange={e => setMaleCount(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Female Count</label>
                    <input type="number" required value={femaleCount} onChange={e => setFemaleCount(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none" />
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full mt-6 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold transition-colors disabled:opacity-70">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              {isLogin ? 'Sign In' : 'Create Workspace'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 text-center">
            <button onClick={() => { setIsLogin(!isLogin); setError(''); }} 
              className="text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors">
              {isLogin ? "Don't have a workspace? Set one up." : "Already have a workspace? Sign in."}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
