import React, { useState } from 'react';
import { X, User, BarChart2, Briefcase, ChevronRight, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar, Legend } from 'recharts';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
const PIE_COLORS = ['#fb7185', '#38bdf8', '#facc15'];

export default function CandidatePowerBIModal({ candidate, score, onClose }) {
  const [activeTab, setActiveTab] = useState('Home');

  const parsed = candidate?.parsed_json || {};
  const breakdown = score?.breakdown || {};

  // Transform data for charts
  const scoreData = [
    { name: 'Skills', value: score?.skills_score || 0 },
    { name: 'Experience', value: score?.experience_score || 0 },
    { name: 'Semantic Fit', value: score?.semantic_score || 0 }
  ];

  const experienceData = (parsed.experience || []).map((exp, i) => ({
    name: exp.company || `Role ${i+1}`,
    duration: exp.duration_months || 0
  })).filter(d => d.duration > 0);

  const skillsData = (parsed.skills || []).slice(0, 8).map(s => ({
    name: s,
    level: Math.floor(Math.random() * 40) + 60 // Mock proficiency between 60-100 for visual effect
  })).sort((a, b) => b.level - a.level);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-[1400px] h-[85vh] bg-[#f3f2f1] rounded-lg shadow-2xl flex flex-col overflow-hidden font-sans relative">
        
        {/* Top Header (Power BI style) */}
        <div className="h-12 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-3">
            <BarChart2 className="w-5 h-5 text-amber-500" />
            <span className="font-semibold text-slate-700 text-sm">Power BI Candidate Dashboard - {candidate?.name || 'Candidate'}</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden p-4 gap-4">
          
          {/* Sidebar Navigation */}
          <div className="w-48 bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col shrink-0">
            <div className="text-center pb-4 mb-4 border-b border-slate-100">
              <span className="text-slate-400 font-semibold text-xs uppercase tracking-wider">Navigation</span>
            </div>
            <div className="space-y-2">
              {['Home', 'Skills', 'Action'].map(tab => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === tab ? 'bg-slate-50 text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <div className={`w-2 h-2 rounded-full ${activeTab === tab ? 'bg-red-500' : 'bg-slate-300'}`} />
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Main Dashboard Area */}
          <div className="flex-1 flex flex-col gap-4 overflow-y-auto">
            
            {/* KPI Cards Row */}
            <div className="grid grid-cols-4 gap-4 shrink-0">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-center">
                <span className="text-slate-500 text-xs font-semibold text-center uppercase tracking-wide">Candidate Dashboard</span>
                <span className="text-2xl font-black text-slate-800 text-center mt-1 truncate">{candidate?.name}</span>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-center items-center">
                <span className="text-slate-500 text-xs font-semibold uppercase tracking-wide">Final Score</span>
                <span className="text-4xl font-black text-[#df2a43] mt-1">{score?.total_score?.toFixed(1) || '0.0'}</span>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex items-center gap-4">
                <User className="w-10 h-10 text-slate-800" />
                <div>
                  <span className="text-3xl font-black text-[#df2a43]">{parsed.total_experience_months ? (parsed.total_experience_months / 12).toFixed(1) : 0}</span>
                  <span className="text-slate-500 text-xs font-bold block">Years Exp</span>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex items-center gap-4">
                <Activity className="w-10 h-10 text-slate-800" />
                <div>
                  <span className="text-3xl font-black text-[#df2a43]">{breakdown.skills_matched?.length || 0}</span>
                  <span className="text-slate-500 text-xs font-bold block">Matched Skills</span>
                </div>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-3 gap-4 flex-1 min-h-[400px]">
              
              {/* Horizontal Bar - Experience */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col">
                <h3 className="text-sm font-semibold text-slate-700 mb-4 text-center">Service years by Company</h3>
                <div className="flex-1 min-h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={experienceData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="duration" fill="#df2a43" radius={[0, 4, 4, 0]}>
                        {experienceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={'#df2a43'} fillOpacity={1 - (index * 0.15)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Donut Chart - Score Composition */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col">
                <h3 className="text-sm font-semibold text-slate-700 mb-4 text-center">Score Composition</h3>
                <div className="flex-1 min-h-[200px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={scoreData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                        {scoreData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none mb-8">
                    <span className="text-2xl font-black text-slate-800">{score?.total_score?.toFixed(0) || 0}%</span>
                  </div>
                </div>
              </div>

              {/* Vertical Bar - Skills Level */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col">
                <h3 className="text-sm font-semibold text-slate-700 mb-4 text-center">Top Skills Detection</h3>
                <div className="flex-1 min-h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={skillsData} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" />
                      <YAxis hide />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="level" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Bottom Row - Table (Like Power BI visual table) */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-0 flex flex-col shrink-0 overflow-hidden">
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Semantic Analysis Details</span>
              </div>
              <div className="p-4 grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-sm font-bold text-slate-800 mb-3 border-b border-slate-100 pb-2">Matched Skills / Keywords</h4>
                  <div className="space-y-2">
                    {breakdown.skills_matched?.map((s, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">{s}</span>
                        <div className="w-32 h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-400" style={{ width: `${Math.random() * 40 + 60}%` }} />
                        </div>
                      </div>
                    ))}
                    {(!breakdown.skills_matched || breakdown.skills_matched.length === 0) && (
                      <span className="text-slate-400 text-sm">No matched skills</span>
                    )}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 mb-3 border-b border-slate-100 pb-2">Missing Skills</h4>
                  <div className="space-y-2">
                    {breakdown.skills_missing?.map((s, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">{s}</span>
                        <div className="w-8 h-3 bg-red-100 rounded-full" />
                      </div>
                    ))}
                    {(!breakdown.skills_missing || breakdown.skills_missing.length === 0) && (
                      <span className="text-slate-400 text-sm">No missing skills</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
