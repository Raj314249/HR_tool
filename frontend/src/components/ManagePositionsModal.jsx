import React, { useState, useEffect } from 'react';
import { X, Edit2, Trash2, Loader2, Save, XCircle } from 'lucide-react';
import client from '../api/client';

export default function ManagePositionsModal({ onClose, onPositionsUpdated }) {
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', department: '', jd_text: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPositions();
  }, []);

  const fetchPositions = async () => {
    try {
      const res = await client.get('/positions');
      setPositions(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (pos) => {
    setEditingId(pos.id);
    setEditForm({ title: pos.title, department: pos.department || '', jd_text: pos.jd_text });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ title: '', department: '', jd_text: '' });
  };

  const handleSave = async (id) => {
    setSaving(true);
    try {
      await client.put(`/positions/${id}`, editForm);
      await fetchPositions();
      setEditingId(null);
      if (onPositionsUpdated) onPositionsUpdated();
    } catch (e) {
      console.error('Failed to update position', e);
      alert('Failed to update position. Ensure JD text is at least 20 characters.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this position? All associated resume scores will be orphaned.')) return;
    try {
      await client.delete(`/positions/${id}`);
      await fetchPositions();
      if (onPositionsUpdated) onPositionsUpdated();
    } catch (e) {
      console.error('Failed to delete position', e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Manage Positions</h2>
            <p className="text-sm text-slate-500 mt-1">Edit job descriptions, update titles, or delete roles.</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-violet-500" /></div>
          ) : positions.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No positions available.</div>
          ) : (
            positions.map(pos => (
              <div key={pos.id} className={`p-5 rounded-2xl border ${editingId === pos.id ? 'border-violet-500 bg-violet-50/30 shadow-sm ring-4 ring-violet-500/10' : 'border-slate-200 bg-white hover:border-slate-300 transition-colors'}`}>
                {editingId === pos.id ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">Job Title</label>
                        <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">Department</label>
                        <input type="text" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">Job Description</label>
                      <textarea value={editForm.jd_text} onChange={e => setEditForm({...editForm, jd_text: e.target.value})} rows={5} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all resize-none" />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                      <button onClick={cancelEdit} className="px-4 py-2 flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors">
                        <XCircle className="w-4 h-4" /> Cancel
                      </button>
                      <button onClick={() => handleSave(pos.id)} disabled={saving} className="px-4 py-2 flex items-center gap-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors shadow-sm disabled:opacity-50">
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-slate-900">{pos.title}</h3>
                      <p className="text-sm text-slate-500 font-medium mb-3">{pos.department || 'No Department'}</p>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 max-h-24 overflow-y-auto">
                        <p className="text-xs text-slate-600 whitespace-pre-wrap">{pos.jd_text}</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button onClick={() => startEdit(pos)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors tooltip-trigger" title="Edit Position">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(pos.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors tooltip-trigger" title="Delete Position">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
