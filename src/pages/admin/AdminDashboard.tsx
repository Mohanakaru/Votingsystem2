import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { Election } from '../../types';
import {
  VoteIcon,
  Users,
  CheckCircle,
  Clock,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [elections, setElections] = useState<Election[]>([]);
  const [stats, setStats] = useState({
    totalElections: 0,
    activeElections: 0,
    totalVoters: 0,
    totalVotes: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, [user]);

  const loadDashboard = async () => {
    if (!user) return;
    try {
      const { data: electionsData } = await supabase
        .from('elections')
        .select('*')
        .eq('admin_id', user.id)
        .order('created_at', { ascending: false });

      if (electionsData) {
        setElections(electionsData as Election[]);
        const active = electionsData.filter((e) => e.status === 'active').length;

        const electionIds = electionsData.map((e) => e.id);

        let totalVoters = 0;
        let totalVotes = 0;

        if (electionIds.length > 0) {
          const [votersRes, votesRes] = await Promise.all([
            supabase.from('allowed_voters').select('id', { count: 'exact', head: true }).in('election_id', electionIds),
            supabase.from('votes').select('id', { count: 'exact', head: true }).in('election_id', electionIds),
          ]);
          totalVoters = votersRes.count || 0;
          totalVotes = votesRes.count || 0;
        }

        setStats({
          totalElections: electionsData.length,
          activeElections: active,
          totalVoters,
          totalVotes,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: 'Total Elections',
      value: stats.totalElections,
      icon: VoteIcon,
      color: 'brand',
      bg: 'bg-brand-50',
      border: 'border-brand-200',
      text: 'text-brand-600',
      iconBg: 'bg-brand-100',
    },
    {
      label: 'Active Elections',
      value: stats.activeElections,
      icon: TrendingUp,
      color: 'emerald',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-600',
      iconBg: 'bg-emerald-100',
    },
    {
      label: 'Total Voters',
      value: stats.totalVoters,
      icon: Users,
      color: 'purple',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      text: 'text-purple-600',
      iconBg: 'bg-purple-100',
    },
    {
      label: 'Total Votes',
      value: stats.totalVotes,
      icon: CheckCircle,
      color: 'amber',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-600',
      iconBg: 'bg-amber-100',
    },
  ];

  const participation =
    stats.totalVoters > 0 ? Math.round((stats.totalVotes / stats.totalVoters) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin bg-surface-100" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Overview of your elections</p>
        </div>
        <button onClick={() => navigate('/admin/elections/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Election
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`card-3d p-5 ${card.bg} ${card.border} border`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 ${card.iconBg} rounded-lg flex items-center justify-center`}>
                <card.icon className={`w-5 h-5 ${card.text}`} />
              </div>
              <span className="text-slate-500 text-sm">{card.label}</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Participation */}
      <div className="card-3d p-6 bg-white border border-surface-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Overall Participation</h2>
          <span className="text-2xl font-bold text-brand-600">{participation}%</span>
        </div>
        <div className="w-full h-3 bg-surface-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full transition-all duration-500"
            style={{ width: `${participation}%` }}
          />
        </div>
        <p className="text-slate-500 text-xs mt-2">
          {stats.totalVotes} of {stats.totalVoters} registered voters have cast their vote
        </p>
      </div>

      {/* Recent Elections */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Recent Elections</h2>
          <button
            onClick={() => navigate('/admin/elections')}
            className="text-brand-600 hover:text-brand-700 text-sm flex items-center gap-1 transition-colors"
          >
            View all <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {elections.length === 0 ? (
          <div className="card-3d p-12 text-center bg-surface-50 border border-surface-200">
            <VoteIcon className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-800 mb-2">No elections yet</h3>
            <p className="text-slate-500 text-sm mb-6">Create your first election to get started</p>
            <button onClick={() => navigate('/admin/elections/new')} className="btn-primary">
              Create Election
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {elections.slice(0, 6).map((election) => (
              <ElectionCard key={election.id} election={election} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ElectionCard({ election }: { election: Election }) {
  const navigate = useNavigate();

  const statusBadge: Record<string, string> = {
    draft: 'badge-draft',
    active: 'badge-active',
    completed: 'badge-ended',
    cancelled: 'badge-cancelled',
  };

  return (
    <div
      className="card-3d p-5 bg-white border border-surface-200 hover:border-brand-200 transition-all duration-300 cursor-pointer group"
      onClick={() => navigate(`/admin/elections/${election.id}`)}
    >
      {election.banner_url && (
        <div className="h-32 -mt-5 -mx-5 mb-4 rounded-t-xl overflow-hidden">
          <img
            src={election.banner_url}
            alt={election.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-slate-800 font-semibold group-hover:text-brand-600 transition-colors">
          {election.title}
        </h3>
        <span className={statusBadge[election.status]}>{election.status}</span>
      </div>
      <p className="text-slate-500 text-sm line-clamp-2 mb-3">{election.description}</p>
      <div className="flex items-center gap-2 text-slate-400 text-xs">
        <Clock className="w-3 h-3" />
        <span>{new Date(election.start_date).toLocaleDateString()} - {new Date(election.end_date).toLocaleDateString()}</span>
      </div>
    </div>
  );
}
