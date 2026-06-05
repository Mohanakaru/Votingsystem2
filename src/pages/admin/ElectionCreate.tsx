import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/common/Toast';
import { ArrowLeft, X, Plus } from 'lucide-react';

export default function ElectionCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    banner_url: '',
    start_date: '',
    end_date: '',
    allowed_domains: [] as string[],
    allowed_departments: [] as string[],
    is_public: false,
  });
  const [newDomain, setNewDomain] = useState('');
  const [newDept, setNewDept] = useState('');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('elections')
        .insert({
          admin_id: user.id,
          title: form.title,
          description: form.description || null,
          banner_url: form.banner_url || null,
          start_date: form.start_date ? new Date(form.start_date).toISOString() : new Date().toISOString(),
          end_date: form.end_date ? new Date(form.end_date).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
          allowed_domains: form.allowed_domains,
          allowed_departments: form.allowed_departments,
          is_public: form.is_public,
          status: 'draft',
        })
        .select()
        .single();

      if (error) throw error;
      showToast('Election created successfully!', 'success');
      navigate(`/admin/elections/${data.id}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to create election', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/elections')} className="p-2 hover:bg-surface-50 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create Election</h1>
          <p className="text-slate-500 text-sm mt-1">Set up a new voting event</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Basic Information</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Election Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="e.g. 2024 Student Council Election"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field min-h-[100px]"
              placeholder="Describe the purpose and rules of this election"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Banner Image URL</label>
            <input
              type="url"
              value={form.banner_url}
              onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
              className="input-field"
              placeholder="https://example.com/banner.jpg"
            />
            {form.banner_url && (
              <div className="mt-3 h-40 rounded-lg overflow-hidden border border-surface-300">
                <img src={form.banner_url} alt="Banner preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>

        {/* Schedule */}
        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Schedule</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date & Time</label>
              <input
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">End Date & Time</label>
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

        {/* Eligibility */}
        <div className="card-3d p-6 space-y-5">
          <h2 className="section-title">Voter Eligibility</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Allowed Email Domains
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="input-field flex-1"
                placeholder="@college.edu"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDomain())}
              />
              <button type="button" onClick={addDomain} className="btn-secondary !px-4">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.allowed_domains.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 px-3 py-1 bg-brand-50 border border-brand-200 rounded-full text-sm text-brand-600">
                  {d}
                  <button type="button" onClick={() => removeDomain(d)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Allowed Departments / Groups
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="input-field flex-1"
                placeholder="Computer Science"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDept())}
              />
              <button type="button" onClick={addDept} className="btn-secondary !px-4">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.allowed_departments.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full text-sm text-purple-600">
                  {d}
                  <button type="button" onClick={() => removeDept(d)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_public"
              checked={form.is_public}
              onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
              className="w-4 h-4 rounded bg-white border-surface-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="is_public" className="text-sm text-slate-700">
              Make election publicly accessible (no login required to view)
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/admin/elections')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Creating...' : 'Create Election'}
          </button>
        </div>
      </form>
    </div>
  );
}
