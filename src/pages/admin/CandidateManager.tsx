import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import type { Candidate } from '../../types';
import { ArrowLeft, Plus, Pencil, Trash2, X, Trophy, User } from 'lucide-react';

export default function CandidateManager() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [form, setForm] = useState({
    name: '',
    photo_url: '',
    position: '',
    bio: '',
    manifesto: '',
    achievements: [] as string[],
  });
  const [newAchievement, setNewAchievement] = useState('');

  useEffect(() => {
    loadCandidates();
  }, [electionId]);

  const loadCandidates = async () => {
    if (!electionId) return;
    const { data } = await supabase
      .from('candidates')
      .select('*')
      .eq('election_id', electionId)
      .order('created_at', { ascending: true });
    if (data) setCandidates(data as Candidate[]);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', photo_url: '', position: '', bio: '', manifesto: '', achievements: [] });
    setEditing(null);
    setShowForm(false);
  };

  const startEdit = (c: Candidate) => {
    setForm({
      name: c.name,
      photo_url: c.photo_url || '',
      position: c.position || '',
      bio: c.bio || '',
      manifesto: c.manifesto || '',
      achievements: c.achievements || [],
    });
    setEditing(c);
    setShowForm(true);
  };

  const addAchievement = () => {
    if (newAchievement.trim()) {
      setForm({ ...form, achievements: [...form.achievements, newAchievement.trim()] });
      setNewAchievement('');
    }
  };

  const removeAchievement = (i: number) => {
    setForm({ ...form, achievements: form.achievements.filter((_, idx) => idx !== i) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!electionId) return;
    try {
      if (editing) {
        const { error } = await supabase
          .from('candidates')
          .update({
            name: form.name,
            photo_url: form.photo_url || null,
            position: form.position || null,
            bio: form.bio || null,
            manifesto: form.manifesto || null,
            achievements: form.achievements,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editing.id);
        if (error) throw error;
        showToast('Candidate updated', 'success');
      } else {
        const { error } = await supabase.from('candidates').insert({
          election_id: electionId,
          name: form.name,
          photo_url: form.photo_url || null,
          position: form.position || null,
          bio: form.bio || null,
          manifesto: form.manifesto || null,
          achievements: form.achievements,
        });
        if (error) throw error;
        showToast('Candidate added', 'success');
      }
      resetForm();
      loadCandidates();
    } catch (err: any) {
      showToast(err.message || 'Failed to save candidate', 'error');
    }
  };

  const deleteCandidate = async (cId: string) => {
    if (!confirm('Delete this candidate?')) return;
    const { error } = await supabase.from('candidates').delete().eq('id', cId);
    if (error) showToast('Failed to delete', 'error');
    else {
      showToast('Candidate deleted', 'success');
      setCandidates((prev) => prev.filter((c) => c.id !== cId));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/admin/elections/${electionId}`)} className="p-2 hover:bg-surface-50 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Candidates</h1>
            <p className="text-slate-500 text-sm mt-1">{candidates.length} candidates</p>
          </div>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Candidate
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-surface-300 rounded-2xl p-6 mx-4 shadow-elevated animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                {editing ? 'Edit Candidate' : 'Add Candidate'}
              </h2>
              <button onClick={resetForm} className="p-1.5 hover:bg-surface-50 rounded-lg transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Name</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" required placeholder="Candidate name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Position</label>
                  <input type="text" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className="input-field" placeholder="e.g. President" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Photo URL</label>
                <input type="url" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} className="input-field" placeholder="https://..." />
                {form.photo_url && (
                  <div className="mt-2 w-24 h-24 rounded-xl overflow-hidden border border-surface-300 shadow-card">
                    <img src={form.photo_url} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Bio</label>
                <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="input-field min-h-[80px]" placeholder="Brief biography" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Manifesto</label>
                <textarea value={form.manifesto} onChange={(e) => setForm({ ...form, manifesto: e.target.value })} className="input-field min-h-[100px]" placeholder="Campaign promises and goals" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Achievements</label>
                <div className="flex gap-2 mb-2">
                  <input type="text" value={newAchievement} onChange={(e) => setNewAchievement(e.target.value)} className="input-field flex-1" placeholder="Add achievement" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAchievement())} />
                  <button type="button" onClick={addAchievement} className="btn-secondary !px-4"><Plus className="w-4 h-4" /></button>
                </div>
                <div className="space-y-1">
                  {form.achievements.map((a, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-lg text-sm">
                      <Trophy className="w-3 h-3 text-amber-500" />
                      <span className="text-slate-700 flex-1">{a}</span>
                      <button type="button" onClick={() => removeAchievement(i)} className="text-slate-400 hover:text-red-500"><X className="w-3 h-3" /></button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Candidate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate List */}
      {candidates.length === 0 ? (
        <div className="card-3d p-12 text-center bg-white border border-surface-200">
          <User className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-800 mb-2">No candidates yet</h3>
          <p className="text-slate-500 text-sm mb-4">Add candidates for this election</p>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary">Add Candidate</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {candidates.map((c) => (
            <div key={c.id} className="card-3d p-5 bg-white border border-surface-200 hover:border-brand-200 transition-all group">
              <div className="flex items-start gap-4">
                {c.photo_url ? (
                  <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 shadow-card">
                    <img src={c.photo_url} alt={c.name} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-surface-100 flex items-center justify-center flex-shrink-0 border border-surface-200">
                    <User className="w-8 h-8 text-slate-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-slate-800 font-semibold">{c.name}</h3>
                  {c.position && <p className="text-brand-600 text-sm">{c.position}</p>}
                  {c.bio && <p className="text-slate-500 text-xs mt-1 line-clamp-2">{c.bio}</p>}
                </div>
              </div>
              {c.achievements.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.achievements.slice(0, 3).map((a, i) => (
                    <span key={i} className="px-2 py-0.5 bg-amber-50 border border-amber-100 rounded text-xs text-amber-600">
                      {a}
                    </span>
                  ))}
                  {c.achievements.length > 3 && (
                    <span className="text-xs text-slate-400">+{c.achievements.length - 3} more</span>
                  )}
                </div>
              )}
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-surface-200">
                <button onClick={() => startEdit(c)} className="flex items-center gap-1 px-3 py-1.5 text-xs text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all">
                  <Pencil className="w-3 h-3" /> Edit
                </button>
                <button onClick={() => deleteCandidate(c.id)} className="flex items-center gap-1 px-3 py-1.5 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
