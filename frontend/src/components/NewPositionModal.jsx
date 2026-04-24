import React, { useState } from 'react';
import { X, Briefcase, Loader2, Building2, FileText } from 'lucide-react';
import client from '../api/client';

export default function NewPositionModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', department: '', seats_available: '1', jd_text: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.jd_text.trim()) {
      setError('Job Title and Job Description are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await client.post('/positions', {
        title: form.title.trim(),
        department: form.department.trim() || null,
        seats_available: parseInt(form.seats_available) || 1,
        jd_text: form.jd_text.trim(),
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        // Pydantic v2 returns an array of {loc, msg, type, input, ctx} objects
        setError(detail.map(e => e.msg).join(' | '));
      } else if (typeof detail === 'string') {
        setError(detail);
      } else {
        setError('Failed to create position. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl pointer-events-auto border border-slate-200 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-md">
                <Briefcase className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">New Job Position</h2>
                <p className="text-xs text-slate-500">Candidates will be ranked against this job description</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/70 rounded-full text-slate-500 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Job Title */}
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Job Title <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. Senior Python Developer"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white"
                    required
                  />
                </div>
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Department <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. Engineering, Product"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Seats */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Seats Available <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="1"
                  value={form.seats_available}
                  onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white"
                  required
                />
              </div>
            </div>

            {/* JD Text */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Job Description <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <textarea
                  rows={8}
                  placeholder="Paste the full job description here. Include required skills, experience, responsibilities, etc. The AI will use this to score candidates."
                  value={form.jd_text}
                  onChange={(e) => setForm({ ...form, jd_text: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white resize-none"
                  required
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Minimum 20 characters. Include required skills and responsibilities for accurate AI scoring.</p>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:pointer-events-none"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />}
                {saving ? 'Creating...' : 'Create Position'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
