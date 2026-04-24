import React, { useState } from 'react';
import { X, Upload, User, FileText, Loader2 } from 'lucide-react';
import client from '../api/client';

export default function UploadResumeModal({ onClose, onUploaded, positions, activeJobId }) {
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(activeJobId || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please select a PDF or DOCX file.'); return; }
    if (!selectedJobId) { setError('Please select a job position to score against.'); return; }

    setUploading(true);
    setError('');

    try {
      // Step 1: Parse resume
      setProgress('Extracting resume content...');
      const formData = new FormData();
      formData.append('file', file);
      if (name.trim()) formData.append('candidate_name', name.trim());

      const parseRes = await client.post('/parse-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const candidateId = parseRes.data.candidate_id;

      // Step 2: Score against selected job
      setProgress('Running AI scoring engine...');
      const selectedJob = positions.find(p => p.id === selectedJobId);
      if (selectedJob) {
        await client.post('/score-resume', {
          candidate_id: candidateId,
          jd_text: selectedJob.jd_text,
          position_id: selectedJob.id,
        });
      }

      setProgress('Done!');
      onUploaded(candidateId, selectedJobId);
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map(e => e.msg).join(' | '));
      } else {
        setError(detail || 'Upload failed. Please try again.');
      }
    } finally {
      setUploading(false);
      setProgress('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg pointer-events-auto border border-slate-200 overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-md">
                <Upload className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Upload Resume</h2>
                <p className="text-xs text-slate-500">PDF or DOCX — AI will parse and score automatically</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/70 rounded-full text-slate-500 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Candidate Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Candidate Name <span className="text-slate-400 font-normal">(optional override)</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Raj Patel"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Leave blank to auto-detect from resume. Enter manually to ensure accuracy.</p>
            </div>

            {/* Job Position */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Score Against Position <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedJobId}
                onChange={e => setSelectedJobId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white"
                required
              >
                <option value="">Select a position...</option>
                {positions.map(p => (
                  <option key={p.id} value={p.id}>{p.title} {p.department ? `— ${p.department}` : ''}</option>
                ))}
              </select>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Resume File <span className="text-red-500">*</span>
              </label>
              <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                file ? 'border-violet-400 bg-violet-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
              }`}>
                {file ? (
                  <div className="flex flex-col items-center gap-1">
                    <FileText className="w-8 h-8 text-violet-600" />
                    <span className="text-sm font-semibold text-violet-700 text-center px-4">{file.name}</span>
                    <span className="text-xs text-violet-500">{(file.size / 1024).toFixed(1)} KB — Click to change</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Upload className="w-8 h-8" />
                    <span className="text-sm font-medium">Click to browse or drag & drop</span>
                    <span className="text-xs">PDF, DOCX up to 10MB</span>
                  </div>
                )}
                <input type="file" accept=".pdf,.docx,.doc" className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {/* Progress */}
            {uploading && progress && (
              <div className="bg-violet-50 border border-violet-200 text-violet-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                {progress}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || !file}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:pointer-events-none"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'Processing...' : 'Upload & Score'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
