import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Loader2, Mail, Phone, Briefcase, GraduationCap, Award, Star, CheckCircle2, XCircle, Cpu, BarChart3, FileText, User, Trash2 } from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import client from '../api/client';
import CandidatePowerBIModal from '../components/CandidatePowerBIModal';
const TABS = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'scores', label: 'Score Breakdown', icon: BarChart3 },
  { id: 'resume', label: 'Resume Details', icon: FileText },
];

function ScoreRing({ score }) {
  const r = 54, c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score || 0, 0), 100);
  const color = pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="130" height="130" className="-rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
        <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
          strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-black" style={{ color }}>{pct.toFixed(1)}</span>
        <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Score</span>
      </div>
    </div>
  );
}

function Bar({ label, value, color }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="font-bold" style={{ color }}>{value?.toFixed(1) ?? '—'}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(value || 0, 100)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function Chip({ text, variant = 'slate' }) {
  const s = { green: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', blue: 'bg-blue-50 text-blue-700 border-blue-200', slate: 'bg-slate-100 text-slate-600 border-slate-200' };
  return <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border ${s[variant]}`}>{text}</span>;
}

function Avatar({ name, size = 'lg' }) {
  const parts = (name || 'U').split(' ');
  const init = parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : parts[0]?.[0] || 'U';
  const colors = ['from-violet-500 to-indigo-600', 'from-rose-500 to-pink-600', 'from-amber-500 to-orange-500', 'from-teal-500 to-cyan-500'];
  const sz = size === 'lg' ? 'w-20 h-20 text-2xl' : 'w-12 h-12 text-sm';
  return (
    <div className={`${sz} rounded-2xl bg-gradient-to-br ${colors[(name || '').charCodeAt(0) % 4]} flex items-center justify-center font-black text-white shadow-lg shrink-0`}>
      {init.toUpperCase()}
    </div>
  );
}

export default function CandidateAnalysisPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [positions, setPositions] = useState([]);
  const [activePos, setActivePos] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [rescoring, setRescoring] = useState(false);
  const [showBI, setShowBI] = useState(false);

  const loadCandidate = useCallback(async () => {
    try {
      const [cRes, pRes] = await Promise.all([client.get(`/candidates/${id}`), client.get('/positions')]);
      setCandidate(cRes.data);
      setPositions(pRes.data);
      if (!activePos && cRes.data.scores?.[0]?.position_id) {
        setActivePos(cRes.data.scores[0].position_id);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { loadCandidate(); }, [loadCandidate]);

  const rescore = async () => {
    if (!activePos) return;
    setRescoring(true);
    try {
      const pos = positions.find(p => p.id === activePos);
      await client.post('/score-resume', {
        candidate_id: id,
        jd_text: pos.jd_text,
        position_id: activePos
      });
      await loadCandidate();
    } catch (err) {
      console.error(err);
    } finally {
      setRescoring(false);
    }
  };

  const deleteCandidate = async () => {
    if (!window.confirm("Are you sure you want to delete this candidate? This cannot be undone.")) return;
    try {
      await client.delete(`/candidates/${id}`);
      nav('/');
    } catch (err) {
      console.error(err);
      alert("Failed to delete candidate.");
    }
  };

  const updateStage = async (newStage) => {
    try {
      await client.patch(`/candidates/${id}/stage`, { pipeline_stage: newStage });
      setCandidate({ ...candidate, pipeline_stage: newStage });
    } catch (e) { console.error('Failed to update stage', e); }
  };


  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
        <span className="text-sm text-slate-500">Loading candidate analysis...</span>
      </div>
    </div>
  );

  if (!candidate) return (
    <div className="flex h-screen items-center justify-center bg-slate-50 flex-col gap-4">
      <p className="text-slate-500">Candidate not found.</p>
      <button onClick={() => nav('/')} className="text-violet-600 font-semibold hover:underline">← Back to Dashboard</button>
    </div>
  );

  const score = candidate.scores?.find(s => s.position_id === activePos) || candidate.scores?.[0];
  const breakdown = score?.breakdown || {};
  const parsed = candidate.parsed_json || {};
  const radarData = [
    { axis: 'Skills', value: score?.skills_score || 0 },
    { axis: 'Experience', value: score?.experience_score || 0 },
    { axis: 'Semantic', value: score?.semantic_score || 0 },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Nav */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => nav('/')} className="flex items-center gap-2 text-slate-500 hover:text-violet-700 font-semibold text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </button>
          <div className="w-px h-5 bg-slate-200" />
          <div className="flex items-center gap-3">
            <Avatar name={candidate.name} size="sm" />
            <div>
              <div className="font-bold text-slate-900">{candidate.name || 'Unknown Candidate'}</div>
              <div className="text-xs text-slate-400">{candidate.email}</div>
            </div>
          </div>
        </div>
        {/* Position selector + Rescore */}
        <div className="flex items-center gap-3">
          <select 
            value={candidate.pipeline_stage || 'Applied'} 
            onChange={e => updateStage(e.target.value)}
            className={`text-sm font-bold border rounded-xl px-3 py-2 outline-none transition-colors ${
              candidate.pipeline_stage === 'Hired' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-2 focus:ring-emerald-500' :
              candidate.pipeline_stage === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200 focus:ring-2 focus:ring-red-500' :
              'bg-blue-50 text-blue-700 border-blue-200 focus:ring-2 focus:ring-blue-500'
            }`}
          >
            {["Applied", "Reviewed", "Round 1", "Round 2", "Offered", "Hired", "Rejected"].map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <div className="w-px h-6 bg-slate-200" />
          <button onClick={() => setShowBI(true)} className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors">
            <BarChart3 className="w-4 h-4 text-amber-400" /> Power BI View
          </button>
          <div className="w-px h-6 bg-slate-200" />
          <select value={activePos || ''} onChange={e => setActivePos(e.target.value)}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:ring-2 focus:ring-violet-500 outline-none">
            <option value="">Select Position</option>
            {positions.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <button onClick={rescore} disabled={rescoring || !activePos}
            className="flex items-center gap-2 px-4 py-2 bg-violet-100 hover:bg-violet-200 text-violet-700 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50">
            {rescoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {rescoring ? 'Scoring...' : 'Re-Score'}
          </button>
          <div className="w-px h-6 bg-slate-200" />
          <button onClick={deleteCandidate} title="Delete Candidate"
            className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Hero Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-wrap items-center gap-6">
          <Avatar name={candidate.name} size="lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-extrabold text-slate-900">{candidate.name || 'Unknown'}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-500">
              {candidate.email && <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{candidate.email}</span>}
              {candidate.phone && <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{candidate.phone}</span>}
              {parsed.total_experience_months > 0 && (
                <span className="flex items-center gap-1.5 text-violet-600 font-semibold">
                  <Briefcase className="w-3.5 h-3.5" />{(parsed.total_experience_months / 12).toFixed(1)} yrs experience
                </span>
              )}
            </div>
          </div>
          {score && (
            <div className="flex items-center gap-6">
              <ScoreRing score={score.total_score} />
              <div className="space-y-3 min-w-[200px]">
                <Bar label="Skills" value={score.breakdown?.skills_score} color="#8b5cf6" />
                <Bar label="Experience" value={score.breakdown?.experience_score} color="#06b6d4" />
                <Bar label="Semantic Fit" value={score.breakdown?.semantic_score} color="#10b981" />
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-200 p-1.5 shadow-sm">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  tab === t.id ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}>
                <Icon className="w-4 h-4" />{t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="space-y-5">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              {!score && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-xl">
                  No score yet. Select a position above and click <strong>Re-Score</strong>.
                </div>
              )}
              {parsed.skills?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Cpu className="w-4 h-4 text-violet-500" />Detected Skills</h3>
                  <div className="flex flex-wrap gap-2">{parsed.skills.map(s => <Chip key={s} text={s} variant="blue" />)}</div>
                </div>
              )}
              {(breakdown.skills_matched?.length > 0 || breakdown.skills_missing?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-emerald-100 p-5">
                    <h4 className="text-sm font-bold text-emerald-700 flex items-center gap-2 mb-3"><CheckCircle2 className="w-4 h-4" />Matched ({breakdown.skills_matched?.length})</h4>
                    <div className="flex flex-wrap gap-1.5">{breakdown.skills_matched?.map(s => <Chip key={s} text={s} variant="green" />)}</div>
                  </div>
                  <div className="bg-white rounded-2xl border border-red-100 p-5">
                    <h4 className="text-sm font-bold text-red-700 flex items-center gap-2 mb-3"><XCircle className="w-4 h-4" />Missing ({breakdown.skills_missing?.length})</h4>
                    <div className="flex flex-wrap gap-1.5">{breakdown.skills_missing?.map(s => <Chip key={s} text={s} variant="red" />)}</div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* SCORES */}
          {tab === 'scores' && score && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                  <h3 className="font-bold text-slate-800 mb-4">Score Radar</h3>
                  <div style={{ height: 250, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12 }} />
                        <Radar dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h3 className="font-bold text-slate-800">Weighted Breakdown</h3>
                  <Bar label="Skills Score (40%)" value={score.breakdown?.skills_score} color="#8b5cf6" />
                  <Bar label="Experience Score (20%)" value={score.breakdown?.experience_score} color="#06b6d4" />
                  <Bar label="Semantic Similarity (40%)" value={score.breakdown?.semantic_score} color="#10b981" />
                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                    <span className="font-bold text-slate-700">Final Score</span>
                    <span className={`text-2xl font-black ${score.total_score >= 75 ? 'text-emerald-600' : score.total_score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                      {score.total_score?.toFixed(1)}/100
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-emerald-100 p-5">
                  <h4 className="text-sm font-bold text-emerald-700 flex items-center gap-2 mb-3"><CheckCircle2 className="w-4 h-4" />Matched Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {breakdown.skills_matched?.length ? breakdown.skills_matched.map(s => <Chip key={s} text={s} variant="green" />) : <span className="text-slate-400 text-xs">None matched</span>}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-red-100 p-5">
                  <h4 className="text-sm font-bold text-red-700 flex items-center gap-2 mb-3"><XCircle className="w-4 h-4" />Missing Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {breakdown.skills_missing?.length ? breakdown.skills_missing.map(s => <Chip key={s} text={s} variant="red" />) : <span className="text-slate-400 text-xs">No gaps!</span>}
                  </div>
                </div>
              </div>
            </>
          )}
          {tab === 'scores' && !score && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-xl">
              Select a position and click Re-Score to see the score breakdown.
            </div>
          )}

          {/* RESUME DETAILS */}
          {tab === 'resume' && (
            <>
              {parsed.skills?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Cpu className="w-4 h-4 text-violet-500" />All Skills</h3>
                  <div className="flex flex-wrap gap-2">{parsed.skills.map(s => <Chip key={s} text={s} variant="blue" />)}</div>
                </div>
              )}
              {parsed.experience?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-indigo-500" />Work Experience
                    {parsed.total_experience_months > 0 && <span className="ml-auto text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">{(parsed.total_experience_months / 12).toFixed(1)} yrs total</span>}
                  </h3>
                  <div className="space-y-4">
                    {parsed.experience.map((exp, i) => (
                      <div key={i} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          {i < parsed.experience.length - 1 && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                        </div>
                        <div className="pb-4 flex-1">
                          <div className="font-bold text-slate-800 text-sm">{exp.role || 'Unknown role'}</div>
                          {exp.company && <div className="text-sm text-indigo-600">{exp.company}</div>}
                          {exp.duration_months > 0 && <div className="text-xs text-slate-400">{exp.duration_months >= 12 ? `${(exp.duration_months / 12).toFixed(1)} yrs` : `${exp.duration_months} mos`}</div>}
                          {exp.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{exp.description}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {parsed.education?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><GraduationCap className="w-4 h-4 text-teal-500" />Education</h3>
                  <div className="space-y-3">
                    {parsed.education.map((e, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-teal-50 border border-teal-100 rounded-xl">
                        <GraduationCap className="w-4 h-4 text-teal-500 mt-0.5 shrink-0" />
                        <div>
                          <div className="font-semibold text-slate-800 text-sm">{e.degree}</div>
                          {e.institution && <div className="text-sm text-teal-600">{e.institution}</div>}
                          {e.year && <div className="text-xs text-slate-400">{e.year}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {parsed.certifications?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" />Certifications</h3>
                  <div className="space-y-2">
                    {parsed.certifications.map((cert, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-sm"><Star className="w-3.5 h-3.5 text-amber-400 shrink-0" /><span className="text-slate-700">{cert}</span></div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* AI SUMMARY */}
        </div>
      </div>
      {showBI && <CandidatePowerBIModal candidate={candidate} score={score} onClose={() => setShowBI(false)} />}
    </div>
  );
}
