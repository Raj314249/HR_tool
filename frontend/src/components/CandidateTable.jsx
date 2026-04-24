import React from 'react';
import { ChevronRight } from 'lucide-react';

function getScoreMeta(score) {
  if (!score) return { color: 'bg-slate-100 text-slate-500 border-slate-200', label: 'N/A', bar: 'bg-slate-300' };
  if (score >= 75) return { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: score.toFixed(1), bar: 'bg-emerald-500' };
  if (score >= 50) return { color: 'bg-amber-100 text-amber-700 border-amber-200', label: score.toFixed(1), bar: 'bg-amber-500' };
  return { color: 'bg-red-100 text-red-700 border-red-200', label: score.toFixed(1), bar: 'bg-red-500' };
}

function InitialsAvatar({ name }) {
  const parts = (name || 'U').split(' ');
  const initials = parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0]?.[0] || 'U');
  const palettes = [
    'from-violet-500 to-indigo-600', 'from-rose-500 to-pink-600',
    'from-amber-500 to-orange-500', 'from-teal-500 to-cyan-500',
    'from-blue-500 to-sky-600',
  ];
  const idx = (name || '').charCodeAt(0) % palettes.length;
  return (
    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${palettes[idx]} flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-sm`}>
      {initials.toUpperCase()}
    </div>
  );
}

export default function CandidateTable({ candidates, onSelectCandidate }) {
  return (
    <div className="overflow-x-auto bg-white rounded-2xl shadow-sm border border-slate-200">
      <table className="w-full text-sm text-left text-slate-600">
        <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
          <tr>
            <th className="px-5 py-4 font-semibold w-12">#</th>
            <th className="px-5 py-4 font-semibold">Candidate</th>
            <th className="px-5 py-4 font-semibold w-44">AI Score</th>
            <th className="px-5 py-4 font-semibold w-28">Skills %</th>
            <th className="px-5 py-4 font-semibold w-28">Exp %</th>
            <th className="px-5 py-4 font-semibold w-28">Stage</th>
            <th className="px-3 py-4 w-8" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {candidates.map((c, index) => {
            const meta = getScoreMeta(c.score);
            return (
              <tr
                key={c.id}
                onClick={() => onSelectCandidate(c.id)}
                className="hover:bg-violet-50/40 cursor-pointer transition-colors group"
              >
                <td className="px-5 py-4 font-bold text-slate-400 text-center">{index + 1}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <InitialsAvatar name={c.name} />
                    <div>
                      <div className="font-semibold text-slate-900 group-hover:text-violet-700 transition-colors">
                        {c.name || 'Unknown'}
                      </div>
                      {c.email && <div className="text-xs text-slate-400 truncate max-w-[180px]">{c.email}</div>}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.color}`}>
                      {meta.label}
                    </span>
                    {c.score && (
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden min-w-[60px]">
                        <div
                          className={`h-full rounded-full ${meta.bar} transition-all duration-700`}
                          style={{ width: `${Math.min(c.score, 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-5 py-4 font-semibold text-slate-600">
                  {c.skills_match_pct != null ? `${c.skills_match_pct.toFixed(0)}%` : '—'}
                </td>
                <td className="px-5 py-4 font-semibold text-slate-600">
                  {c.experience_score != null ? `${c.experience_score.toFixed(0)}%` : '—'}
                </td>
                <td className="px-5 py-4">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    c.pipeline_stage === 'Hired' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    c.pipeline_stage === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                    'bg-blue-50 text-blue-700 border-blue-200'
                  }`}>
                    {c.pipeline_stage || 'Applied'}
                  </span>
                </td>
                <td className="px-3 py-4">
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-violet-500 transition-colors" />
                </td>
              </tr>
            );
          })}
          {candidates.length === 0 && (
            <tr>
              <td colSpan="7" className="px-6 py-14 text-center">
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <p className="font-semibold text-slate-500">No candidates yet</p>
                  <p className="text-sm">Upload a resume using the button above to get started.</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
