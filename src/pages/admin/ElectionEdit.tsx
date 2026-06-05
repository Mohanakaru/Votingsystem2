import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import type { Election } from '../../types';
import {
  ArrowLeft,
  Save,
  Users,
  Layout,
  BarChart3,
  Link2,
  VoteIcon,
  X,
  Plus,
} from 'lucide-react';

export default function ElectionEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [election, setElection] = useState<Election | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    banner_url: '',
    start_date: '',
    end_date: '',
    status: 'draft' as Election['status'],
    allowed_domains: [] as string[],
    allowed_departments: [] as string[],
    is_public: false,
  });
  const [newDomain, setNewDomain] = useState('');
  const [newDept, setNewDept] = useState('');

  useEffect(() => {
    loadElection();
  }, [id]);

  const loadElection = async () => {
    if (!id) return;
    const { data } = await supabase.from('elections').select('*').eq('id', id).single();
    if (data) {
      setElection(data as Election);
      setForm({
        title: data.title,
        description: data.description || '',
        banner_url: data.banner_url || '',
        start_date: data.start_date.slice(0, 16),
        end_date: data.end_date.slice(0, 16),
        status: data.status,
        allowed_domains: data.allowed_domains || [],
        allowed_departments: data.allowed_departments || [],
        is_public: data.is_public,
      });
    }
    setLoading(false);
  };

  const addDomain = () => {
    const d = newDomain.startsWith('@') ? newDomain : `@${newDomain}`;
    if (d && !form.allowed_domains.includes(d)) {
      setForm({ ...form, allowed_domains: [...form.allowed_domains, d] });
      setNewDomain('');
    }
  };

  const removeDomain = (d: string) => {
    setForm({ ...form, allowed_domains: form.allowed_domains.filter((x) => x !== d) });
  };

  const addDept = () => {
    if (newDept && !form.allowed_departments.includes(newDept)) {
      setForm({ ...form, allowed_departments: [...form.allowed_departments, newDept] });
      setNewDept('');
    }
  };

  const removeDept = (d: string) => {
    setForm({ ...form, allowed_departments: form.allowed_departments.filter((x) => x !== d) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('elections')
        .update({
          title: form.title,
          description: form.description || null,
          banner_url: form.banner_url || null,
          start_date: new Date(form.start_date).toISOString(),
          end_date: new Date(form.end_date).toISOString(),
          status: form.status,
          allowed_domains: form.allowed_domains,
          allowed_departments: form.allowed_departments,
          is_public: form.is_public,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
      showToast('Election updated', 'success');
      loadElection();
    } catch (err: any) {
      showToast(err.message || 'Failed to update', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 bg-surface-100 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!election) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Election not found</p>
      </div>
    );
  }

  const tabs = [
    { label: 'Candidates', icon: Users, path: `/admin/elections/${id}/candidates` },
    { label: 'Voters', icon: VoteIcon, path: `/admin/elections/${id}/voters` },
    { label: 'Page Builder', icon: Layout, path: `/admin/elections/${id}/builder` },
    { label: 'Results', icon: BarChart3, path: `/admin/elections/${id}/results` },
    { label: 'Blockchain', icon: Link2, path: `/admin/elections/${id}/blockchain` },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/admin/elections')} className="p-2 hover:bg-surface-50 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Edit Election</h1>
            <p className="text-slate-500 text-sm mt-1">{election.title}</p>
          </div>
        </div>
      </div>

      {/* Quick nav tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className="flex items-center gap-2 px-4 py-2 bg-surface-50 hover:bg-brand-50 border border-surface-300 hover:border-brand-200 rounded-lg text-sm text-slate-600 hover:text-brand-600 transition-all whitespace-nowrap"
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Basic Information</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field min-h-[100px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Banner URL</label>
            <input
              type="url"
              value={form.banner_url}
              onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
              className="input-field"
            />
            {form.banner_url && (
              <div className="mt-3 h-40 rounded-lg overflow-hidden border border-surface-300">
                <img src={form.banner_url} alt="Preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as Election['status'] })}
              className="input-field"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Schedule</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Start</label>
              <input
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">End</label>
              <input
                type="datetime-local"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
        </div>

        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Eligibility</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Allowed Domains</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="input-field flex-1"
                placeholder="@college.edu"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDomain())}
              />
              <button type="button" onClick={addDomain} className="btn-secondary !px-4"><Plus className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.allowed_domains.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 px-3 py-1 bg-brand-50 border border-brand-200 rounded-full text-sm text-brand-600">
                  {d}
                  <button type="button" onClick={() => removeDomain(d)}><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Departments</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="input-field flex-1"
                placeholder="Computer Science"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDept())}
              />
              <button type="button" onClick={addDept} className="btn-secondary !px-4"><Plus className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.allowed_departments.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full text-sm text-purple-600">
                  {d}
                  <button type="button" onClick={() => removeDept(d)}><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="edit_public" checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} className="w-4 h-4 rounded bg-white border-surface-300 text-brand-600 focus:ring-brand-600" />
            <label htmlFor="edit_public" className="text-sm text-slate-700">Public election</label>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
