import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Check, X, Loader2, Building2, Users, Save } from 'lucide-react';
import client from '../api/client';

export default function CompanyDetailsTab({ metrics, onMetricsUpdated }) {
  const [departments, setDepartments] = useState(metrics?.departments || []);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [newDept, setNewDept] = useState({ name: '', current_headcount: '' });
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Company Profile edit
  const [profileEdit, setProfileEdit] = useState(false);
  const [profile, setProfile] = useState({
    name: metrics?.company_name || '',
    total_employees: metrics?.total_employees || 0,
    male_count: metrics?.male_count || 0,
    female_count: metrics?.female_count || 0,
  });

  useEffect(() => {
    if (metrics) {
      setDepartments(metrics.departments || []);
      setProfile({
        name: metrics.company_name,
        total_employees: metrics.total_employees,
        male_count: metrics.male_count,
        female_count: metrics.female_count,
      });
    }
  }, [metrics]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await client.put('/company/profile', {
        name: profile.name,
        total_employees: parseInt(profile.total_employees),
        male_count: parseInt(profile.male_count),
        female_count: parseInt(profile.female_count),
      });
      setProfileEdit(false);
      onMetricsUpdated();
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const addDepartment = async () => {
    if (!newDept.name.trim()) return;
    setAdding(true);
    try {
      const res = await client.post('/company/departments', {
        name: newDept.name,
        current_headcount: parseInt(newDept.current_headcount) || 0
      });
      setDepartments(prev => [...prev, res.data]);
      setNewDept({ name: '', current_headcount: '' });
      setShowAddForm(false);
      onMetricsUpdated();
    } catch (e) { console.error(e); }
    finally { setAdding(false); }
  };

  const startEdit = (dept) => {
    setEditingId(dept.id);
    setEditForm({ name: dept.name, current_headcount: dept.headcount });
  };

  const saveEdit = async (deptId) => {
    try {
      await client.put(`/company/departments/${deptId}`, {
        name: editForm.name,
        current_headcount: parseInt(editForm.current_headcount) || 0
      });
      setDepartments(prev => prev.map(d => d.id === deptId ? { ...d, name: editForm.name, headcount: parseInt(editForm.current_headcount) } : d));
      setEditingId(null);
      onMetricsUpdated();
    } catch (e) { console.error(e); }
  };

  const deleteDept = async (deptId) => {
    if (!confirm('Delete this department?')) return;
    try {
      await client.delete(`/company/departments/${deptId}`);
      setDepartments(prev => prev.filter(d => d.id !== deptId));
      onMetricsUpdated();
    } catch (e) { console.error(e); }
  };

  const inputCls = "w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-slate-800 outline-none text-sm font-medium transition-all";

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Company Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-slate-600" />
            <h3 className="font-bold text-slate-800">Company Profile</h3>
          </div>
          {!profileEdit ? (
            <button onClick={() => setProfileEdit(true)} className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-all">
              <Edit3 className="w-4 h-4" /> Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setProfileEdit(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-4 h-4" /></button>
              <button onClick={saveProfile} disabled={saving} className="flex items-center gap-2 px-3 py-1.5 text-sm font-bold text-white bg-slate-800 rounded-xl hover:bg-slate-900 disabled:opacity-70">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
              </button>
            </div>
          )}
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Company Name</label>
            {profileEdit ? (
              <input value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} className={inputCls} />
            ) : (
              <p className="text-base font-bold text-slate-800">{profile.name}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Total Workforce</label>
            {profileEdit ? (
              <input type="number" value={profile.total_employees} onChange={e => setProfile({...profile, total_employees: e.target.value})} className={inputCls} />
            ) : (
              <p className="text-base font-bold text-slate-800">{profile.total_employees?.toLocaleString()}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Male Employees</label>
            {profileEdit ? (
              <input type="number" value={profile.male_count} onChange={e => setProfile({...profile, male_count: e.target.value})} className={inputCls} />
            ) : (
              <p className="text-base font-bold text-blue-600">{profile.male_count?.toLocaleString()}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Female Employees</label>
            {profileEdit ? (
              <input type="number" value={profile.female_count} onChange={e => setProfile({...profile, female_count: e.target.value})} className={inputCls} />
            ) : (
              <p className="text-base font-bold text-pink-600">{profile.female_count?.toLocaleString()}</p>
            )}
          </div>
        </div>
      </div>

      {/* Departments Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-slate-600" />
            <h3 className="font-bold text-slate-800">Departments</h3>
            <span className="text-xs font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{departments.length}</span>
          </div>
          <button onClick={() => setShowAddForm(v => !v)} className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-white bg-slate-800 rounded-xl hover:bg-slate-900 transition-all">
            <Plus className="w-4 h-4" /> Add Department
          </button>
        </div>

        {/* Add Department Form */}
        {showAddForm && (
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 mb-1">Department Name</label>
              <input value={newDept.name} onChange={e => setNewDept({...newDept, name: e.target.value})}
                className={inputCls} placeholder="e.g. Engineering" />
            </div>
            <div className="w-36">
              <label className="block text-xs font-bold text-slate-500 mb-1">Headcount</label>
              <input type="number" value={newDept.current_headcount} onChange={e => setNewDept({...newDept, current_headcount: e.target.value})}
                className={inputCls} placeholder="0" />
            </div>
            <button onClick={addDepartment} disabled={adding || !newDept.name.trim()} 
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-900 disabled:opacity-60 transition-all mb-0.5">
              {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Add
            </button>
            <button onClick={() => setShowAddForm(false)} className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-100 mb-0.5">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="divide-y divide-slate-50">
          {departments.length === 0 && (
            <div className="py-12 text-center text-slate-400 font-semibold text-sm">
              No departments yet. Add one to see headcount charts.
            </div>
          )}
          {departments.map(dept => (
            <div key={dept.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white font-black text-sm shrink-0">
                {dept.name?.[0]?.toUpperCase()}
              </div>
              {editingId === dept.id ? (
                <>
                  <input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-slate-800 outline-none" />
                  <input type="number" value={editForm.current_headcount} onChange={e => setEditForm({...editForm, current_headcount: e.target.value})}
                    className="w-28 px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-slate-800 outline-none" />
                  <button onClick={() => saveEdit(dept.id)} className="p-2 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600"><Check className="w-4 h-4" /></button>
                  <button onClick={() => setEditingId(null)} className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"><X className="w-4 h-4" /></button>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    <p className="font-bold text-slate-800">{dept.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-slate-800">{dept.headcount}</span>
                    <span className="text-xs font-bold text-slate-400">staff</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => startEdit(dept)} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Edit3 className="w-4 h-4" /></button>
                    <button onClick={() => deleteDept(dept.id)} className="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
