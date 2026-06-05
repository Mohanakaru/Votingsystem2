import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { Election } from '../../types';
import { Plus, Clock, MoreVertical, Pencil, Users, Trash2, Layout, BarChart3, Link2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/common/Toast';

export default function ElectionList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    loadElections();
  }, [user]);

  const loadElections = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('elections')
      .select('*')
      .eq('admin_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setElections(data as Election[]);
    setLoading(false);
  };

  const deleteElection = async (id: string) => {
    if (!confirm('Are you sure you want to delete this election? This cannot be undone.')) return;
    const { error } = await supabase.from('elections').delete().eq('id', id);
    if (error) {
      showToast('Failed to delete election', 'error');
    } else {
      showToast('Election deleted', 'success');
      setElections((prev) => prev.filter((e) => e.id !== id));
    }
    setOpenMenu(null);
  };

  const toggleStatus = async (election: Election) => {
    const newStatus = election.status === 'draft' ? 'active' : election.status === 'active' ? 'completed' : 'draft';
    const { error } = await supabase
      .from('elections')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', election.id);
    if (error) {
      showToast('Failed to update status', 'error');
    } else {
      showToast(`Election status changed to ${newStatus}`, 'success');
      loadElections();
    }
    setOpenMenu(null);
  };

  const statusBadge: Record<string, string> = {
    draft: 'badge-draft',
    active: 'badge-active',
    completed: 'badge-ended',
    cancelled: 'badge-cancelled',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent bg-surface-100 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Elections</h1>
          <p className="text-slate-500 text-sm mt-1">Manage all your elections</p>
        </div>
        <button onClick={() => navigate('/admin/elections/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Election
        </button>
      </div>

      {elections.length === 0 ? (
        <div className="card-3d p-16 text-center">
          <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Plus className="w-8 h-8 text-brand-400" />
          </div>
          <h3 className="text-xl font-medium text-slate-900 mb-2">No elections yet</h3>
          <p className="text-slate-500 mb-6">Create your first election to get started</p>
          <button onClick={() => navigate('/admin/elections/new')} className="btn-primary">
            Create Election
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {elections.map((election) => (
            <div key={election.id} className="card-3d p-5 hover:border-surface-300 transition-all">
              <div className="flex items-start gap-4">
                {election.banner_url ? (
                  <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                    <img src={election.banner_url} alt="" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-lg bg-surface-100 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-8 h-8 text-slate-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3
                      className="text-slate-900 font-semibold hover:text-brand-600 cursor-pointer transition-colors"
                      onClick={() => navigate(`/admin/elections/${election.id}`)}
                    >
                      {election.title}
                    </h3>
                    <span className={statusBadge[election.status]}>{election.status}</span>
                  </div>
                  <p className="text-slate-500 text-sm line-clamp-1 mb-2">{election.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(election.start_date).toLocaleDateString()} - {new Date(election.end_date).toLocaleDateString()}
                    </span>
                    {election.allowed_domains.length > 0 && (
                      <span>Domains: {election.allowed_domains.join(', ')}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/admin/elections/${election.id}/candidates`)}
                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                    title="Candidates"
                  >
                    <Users className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigate(`/admin/elections/${election.id}/builder`)}
                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                    title="Page Builder"
                  >
                    <Layout className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigate(`/admin/elections/${election.id}/results`)}
                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                    title="Results"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigate(`/admin/elections/${election.id}/blockchain`)}
                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                    title="Blockchain"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === election.id ? null : election.id)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-surface-50 rounded-lg transition-all"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenu === election.id && (
                      <div className="absolute right-0 top-10 z-10 w-48 bg-white border border-surface-300 rounded-lg shadow-elevated py-1">
                        <button
                          onClick={() => { navigate(`/admin/elections/${election.id}`); setOpenMenu(null); }}
                          className="w-full px-4 py-2 text-sm text-slate-600 hover:bg-surface-50 flex items-center gap-2"
                        >
                          <Pencil className="w-4 h-4" /> Edit
                        </button>
                        <button
                          onClick={() => toggleStatus(election)}
                          className="w-full px-4 py-2 text-sm text-slate-600 hover:bg-surface-50 flex items-center gap-2"
                        >
                          <Clock className="w-4 h-4" /> Toggle Status
                        </button>
                        <hr className="border-surface-300 my-1" />
                        <button
                          onClick={() => deleteElection(election.id)}
                          className="w-full px-4 py-2 text-sm text-red-500 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
