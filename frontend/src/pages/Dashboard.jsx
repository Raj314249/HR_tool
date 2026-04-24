import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Upload, Search, Loader2, Plus, Settings, BarChart2, PieChart, Users, Building2, UserCircle, LogOut } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, Legend } from 'recharts';
import client from '../api/client';
import CandidateTable from '../components/CandidateTable';
import NewPositionModal from '../components/NewPositionModal';
import UploadResumeModal from '../components/UploadResumeModal';
import ManagePositionsModal from '../components/ManagePositionsModal';
import CompanyDetailsTab from '../components/CompanyDetailsTab';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#06b6d4'];

export default function Dashboard({ onLogout }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Overview');
  const [positions, setPositions] = useState([]);
  const [activeJobId, setActiveJobId] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [metrics, setMetrics] = useState(null);
  const [funnel, setFunnel] = useState(null);

  const [showNewPosition, setShowNewPosition] = useState(false);
  const [showManagePositions, setShowManagePositions] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeJobId) {
      fetchCandidates(activeJobId);
    }
  }, [activeJobId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [posRes, metRes, funRes] = await Promise.all([
        client.get('/positions'),
        client.get('/company/metrics'),
        client.get('/company/funnel')
      ]);
      setPositions(posRes.data);
      if (posRes.data.length > 0) setActiveJobId(posRes.data[0].id);
      setMetrics(metRes.data);
      setFunnel(funRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCandidates = async (jobId) => {
    try {
      const res = await client.get(`/candidates?jd_id=${jobId}`);
      setCandidates(res.data);
    } catch (err) { console.error('Failed to fetch candidates', err); }
  };

  const handlePositionCreated = (newPosition) => {
    setPositions(prev => [newPosition, ...prev]);
    setActiveJobId(newPosition.id);
  };

  const handlePositionsUpdated = () => {
    fetchData();
  };

  const handleResumeUploaded = (candidateId, scoredPositionId) => {
    if (scoredPositionId === activeJobId) {
      fetchCandidates(activeJobId);
    } else {
      setActiveJobId(scoredPositionId);
    }
    // Refresh funnel data
    client.get('/company/funnel').then(res => setFunnel(res.data));
  };

  const filteredCandidates = candidates.filter(c =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const activeJob = positions.find(p => p.id === activeJobId);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f3f2f1]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-slate-800" />
          <span className="text-sm font-semibold text-slate-500">Loading HR Workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f2f1] font-sans">

      {/* ── Sidebar (Power BI Style) ───────────────────────── */}
      <aside className="w-20 lg:w-64 flex-shrink-0 bg-white border-r border-slate-200 flex flex-col h-full shadow-md z-10 transition-all">
        <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-100 shrink-0">
          <Building2 className="w-8 h-8 text-slate-800" />
          <span className="hidden lg:block ml-3 font-black text-lg text-slate-800 tracking-tight">HR Intelligence</span>
        </div>
        
        <div className="flex-1 py-6 flex flex-col gap-2 px-3">
          <div className="hidden lg:block text-xs font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">Navigation</div>
          
          <button onClick={() => setActiveTab('Overview')} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeTab === 'Overview' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}>
            <PieChart className="w-5 h-5 shrink-0" />
            <span className="hidden lg:block font-semibold text-sm">Company Overview</span>
          </button>
          
          <button onClick={() => setActiveTab('Pipeline')} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeTab === 'Pipeline' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}>
            <BarChart2 className="w-5 h-5 shrink-0" />
            <span className="hidden lg:block font-semibold text-sm">Recruitment Funnel</span>
          </button>
          
          <button onClick={() => setActiveTab('Positions')} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeTab === 'Positions' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}>
            <Briefcase className="w-5 h-5 shrink-0" />
            <span className="hidden lg:block font-semibold text-sm">Manage Positions</span>
          </button>

          <button onClick={() => setActiveTab('Company')} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeTab === 'Company' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}>
            <Building2 className="w-5 h-5 shrink-0" />
            <span className="hidden lg:block font-semibold text-sm">Company Details</span>
          </button>
        </div>

        <div className="p-4 border-t border-slate-200">
          <button onClick={onLogout} className="flex items-center gap-3 px-3 py-3 w-full rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all">
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden lg:block font-semibold text-sm">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ────────────────────────────── */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto">
        
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <h2 className="text-xl font-black text-slate-800">{activeTab}</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full">
              <UserCircle className="w-5 h-5 text-slate-600" />
              <span className="text-sm font-bold text-slate-700">{localStorage.getItem('hr_name') || metrics?.company_name || 'HR Manager'}</span>
            </div>
          </div>
        </header>

        <div className="p-8">
          
          {/* TAB 1: COMPANY OVERVIEW */}
          {activeTab === 'Overview' && metrics && (
            <div className="space-y-6 max-w-[1400px] mx-auto">
              {/* KPI Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Workforce</span>
                  <span className="text-4xl font-black text-slate-800 mt-2">{metrics.total_employees.toLocaleString()}</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Male Employees</span>
                  <span className="text-4xl font-black text-blue-600 mt-2">{metrics.male_count.toLocaleString()}</span>
                  <span className="text-sm font-semibold text-slate-400 mt-1">{((metrics.male_count/metrics.total_employees)*100).toFixed(1)}%</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Female Employees</span>
                  <span className="text-4xl font-black text-pink-600 mt-2">{metrics.female_count.toLocaleString()}</span>
                  <span className="text-sm font-semibold text-slate-400 mt-1">{((metrics.female_count/metrics.total_employees)*100).toFixed(1)}%</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Departments</span>
                  <span className="text-4xl font-black text-emerald-600 mt-2">{metrics.departments.length}</span>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
                  <h3 className="font-bold text-slate-800 mb-4">Headcount by Department</h3>
                  <div style={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.departments} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                        <Bar dataKey="headcount" fill="#ef4444" radius={[0, 6, 6, 0]}>
                          {metrics.departments.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
                  <h3 className="font-bold text-slate-800 mb-2">Gender Demographics</h3>
                  <div style={{ height: 300 }} className="relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie 
                          data={[
                            {name: 'Male', value: metrics.male_count}, 
                            {name: 'Female', value: metrics.female_count}
                          ]} 
                          innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value" stroke="none"
                        >
                          <Cell fill="#3b82f6" />
                          <Cell fill="#ec4899" />
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontWeight: 600, fontSize: '14px' }} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none mb-10">
                      <div className="text-center">
                        <span className="block text-3xl font-black text-slate-800">{metrics.total_employees.toLocaleString()}</span>
                        <span className="text-xs font-bold text-slate-400">TOTAL</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RECRUITMENT FUNNEL */}
          {activeTab === 'Pipeline' && funnel && (
            <div className="space-y-6 max-w-[1400px] mx-auto">
              {/* KPI Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center border-l-4 border-l-slate-800">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Applicants</span>
                  <span className="text-4xl font-black text-slate-800 mt-2">{funnel.total_candidates}</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center border-l-4 border-l-violet-500">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Open Positions</span>
                  <span className="text-4xl font-black text-slate-800 mt-2">{funnel.total_open_positions}</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center border-l-4 border-l-amber-500">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Seats Needed</span>
                  <span className="text-4xl font-black text-slate-800 mt-2">{funnel.total_seats_needed}</span>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center border-l-4 border-l-emerald-500">
                  <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Hired So Far</span>
                  <span className="text-4xl font-black text-slate-800 mt-2">{funnel.hired}</span>
                </div>
              </div>

              {/* Funnel Chart */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-8 text-xl">Recruitment Pipeline Conversion</h3>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnel.funnel} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="stage" tick={{ fontSize: 13, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {funnel.funnel.map((entry, index) => {
                          const isHired = entry.stage === 'Hired';
                          const isRejected = entry.stage === 'Rejected';
                          const color = isHired ? '#10b981' : isRejected ? '#ef4444' : '#6366f1';
                          return <Cell key={`cell-${index}`} fill={color} fillOpacity={1 - (index * 0.1)} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COMPANY DETAILS */}
          {activeTab === 'Company' && metrics && (
            <CompanyDetailsTab
              metrics={metrics}
              onMetricsUpdated={async () => {
                const res = await client.get('/company/metrics');
                setMetrics(res.data);
              }}
            />
          )}

          {/* TAB 4: POSITIONS & RESUMES */}
          {activeTab === 'Positions' && (
            <div className="flex gap-6 h-[calc(100vh-140px)]">
              {/* Positions List */}
              <div className="w-80 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden shrink-0">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <span className="font-bold text-slate-800">Active Jobs</span>
                  <div className="flex gap-1">
                    <button onClick={() => setShowManagePositions(true)} className="p-1.5 text-slate-500 hover:bg-white hover:shadow-sm rounded-lg transition-all"><Settings className="w-4 h-4" /></button>
                    <button onClick={() => setShowNewPosition(true)} className="p-1.5 text-white bg-slate-800 hover:bg-slate-700 shadow-sm rounded-lg transition-all"><Plus className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {positions.map(job => (
                    <button
                      key={job.id}
                      onClick={() => setActiveJobId(job.id)}
                      className={`w-full text-left p-4 rounded-xl transition-all border ${
                        activeJobId === job.id
                          ? 'bg-slate-800 border-slate-800 text-white shadow-md'
                          : 'bg-white border-slate-200 hover:border-slate-400 text-slate-700'
                      }`}
                    >
                      <h4 className="font-bold text-sm truncate">{job.title}</h4>
                      <div className={`text-xs mt-1 font-medium ${activeJobId === job.id ? 'text-slate-300' : 'text-slate-500'}`}>
                        {job.department || 'General'} • {job.seats_available} Seats
                      </div>
                    </button>
                  ))}
                  {positions.length === 0 && (
                    <div className="text-center py-10 text-slate-400 text-sm font-semibold">No positions yet.</div>
                  )}
                </div>
              </div>

              {/* Candidate List */}
              <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="text" placeholder="Search candidates..." value={search} onChange={e => setSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 bg-slate-50 rounded-xl text-sm border border-slate-200 focus:bg-white focus:ring-2 focus:ring-slate-800 outline-none w-64" />
                  </div>
                  <button 
                    onClick={() => setShowUpload(true)} disabled={!activeJobId}
                    className="flex items-center gap-2 px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" /> Upload Resumes
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  <CandidateTable
                    candidates={filteredCandidates}
                    onSelectCandidate={(id) => navigate(`/candidate/${id}`)}
                  />
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ── Modals ──────────────────────────────── */}
      {showNewPosition && <NewPositionModal onClose={() => setShowNewPosition(false)} onCreated={handlePositionCreated} />}
      {showManagePositions && <ManagePositionsModal onClose={() => setShowManagePositions(false)} onPositionsUpdated={handlePositionsUpdated} />}
      {showUpload && <UploadResumeModal onClose={() => setShowUpload(false)} onUploaded={handleResumeUploaded} positions={positions} activeJobId={activeJobId} />}
    </div>
  );
}
