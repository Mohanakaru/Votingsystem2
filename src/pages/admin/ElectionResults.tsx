import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Candidate, Election } from '../../types';
import { ArrowLeft, BarChart3, Users, CheckCircle, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ResultData {
  candidateId: string;
  candidateName: string;
  position: string | null;
  voteCount: number;
}

const COLORS = ['#06b6d4', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

export default function ElectionResults() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<Election | null>(null);
  const [results, setResults] = useState<ResultData[]>([]);
  const [totalVotes, setTotalVotes] = useState(0);
  const [totalVoters, setTotalVoters] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResults();
  }, [electionId]);

  const loadResults = async () => {
    if (!electionId) return;
    try {
      const { data: electionData } = await supabase
        .from('elections')
        .select('*')
        .eq('id', electionId)
        .single();
      if (electionData) setElection(electionData as Election);

      const { data: candidatesData } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', electionId);

      const { data: votesData } = await supabase
        .from('votes')
        .select('candidate_id')
        .eq('election_id', electionId);

      const { count: voterCount } = await supabase
        .from('allowed_voters')
        .select('*', { count: 'exact', head: true })
        .eq('election_id', electionId);

      setTotalVoters(voterCount || 0);

      if (candidatesData && votesData) {
        const voteCounts: Record<string, number> = {};
        votesData.forEach((v) => {
          voteCounts[v.candidate_id] = (voteCounts[v.candidate_id] || 0) + 1;
        });

        const resultData: ResultData[] = (candidatesData as Candidate[]).map((c) => ({
          candidateId: c.id,
          candidateName: c.name,
          position: c.position,
          voteCount: voteCounts[c.id] || 0,
        }));

        resultData.sort((a, b) => b.voteCount - a.voteCount);
        setResults(resultData);
        setTotalVotes(votesData.length);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const participation = totalVoters > 0 ? Math.round((totalVotes / totalVoters) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(`/admin/elections/${electionId}`)} className="p-2 hover:bg-surface-50 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Election Results</h1>
          <p className="text-slate-500 text-sm mt-1">{election?.title}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-3d p-5 border border-brand-200">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-brand-600" />
            <span className="text-slate-500 text-sm">Total Votes</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{totalVotes}</p>
        </div>
        <div className="card-3d p-5 border border-purple-200">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-5 h-5 text-purple-600" />
            <span className="text-slate-500 text-sm">Registered Voters</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{totalVoters}</p>
        </div>
        <div className="card-3d p-5 border border-emerald-200">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span className="text-slate-500 text-sm">Participation</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{participation}%</p>
        </div>
      </div>

      {/* Chart */}
      {results.length > 0 && (
        <div className="card-3d p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">Vote Distribution</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={results} layout="vertical" margin={{ left: 100 }}>
                <XAxis type="number" stroke="#cbd5e1" />
                <YAxis type="category" dataKey="candidateName" stroke="#94a3b8" tick={{ fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    color: '#1e293b',
                  }}
                />
                <Bar dataKey="voteCount" radius={[0, 6, 6, 0]}>
                  {results.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed results */}
      <div className="card-3d overflow-hidden">
        <div className="px-6 py-4 border-b border-surface-200">
          <h2 className="text-lg font-semibold text-slate-900">Candidate Breakdown</h2>
        </div>
        <div className="divide-y divide-surface-100">
          {results.map((r, i) => {
            const pct = totalVotes > 0 ? Math.round((r.voteCount / totalVotes) * 100) : 0;
            return (
              <div key={r.candidateId} className="px-6 py-4 hover:bg-surface-50 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-slate-400">#{i + 1}</span>
                    <div>
                      <p className="text-slate-900 font-medium">{r.candidateName}</p>
                      {r.position && <p className="text-xs text-brand-600">{r.position}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-900">{r.voteCount}</p>
                    <p className="text-xs text-slate-400">{pct}% of votes</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-surface-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {results.length === 0 && (
        <div className="card-3d p-12 text-center">
          <BarChart3 className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-700 mb-2">No results yet</h3>
          <p className="text-slate-500 text-sm">Results will appear once votes are cast</p>
        </div>
      )}
    </div>
  );
}
