import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { Election } from '../../types';
import { VoteIcon, Clock, ArrowRight } from 'lucide-react';

export default function VoterElectionList() {
  const { user, voterProfile } = useAuth();
  const navigate = useNavigate();
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadElections();
  }, [user, voterProfile]);

  const loadElections = async () => {
    if (!user || !voterProfile) return;
    try {
      // Get elections where voter is allowed
      const { data: allowedEntries } = await supabase
        .from('allowed_voters')
        .select('election_id')
        .eq('email', voterProfile.email);

      if (allowedEntries && allowedEntries.length > 0) {
        const electionIds = allowedEntries.map((a) => a.election_id);
        const { data: electionsData } = await supabase
          .from('elections')
          .select('*')
          .in('id', electionIds)
          .in('status', ['active', 'completed']);
        if (electionsData) setElections(electionsData as Election[]);
      }

      // Also get elections where voter's domain matches
      const emailDomain = '@' + voterProfile.email.split('@')[1];
      const { data: domainElections } = await supabase
        .from('elections')
        .select('*')
        .contains('allowed_domains', [emailDomain])
        .in('status', ['active', 'completed']);
      if (domainElections) {
        const existing = new Set(elections.map((e) => e.id));
        const newOnes = (domainElections as Election[]).filter((e) => !existing.has(e.id));
        setElections((prev) => [...prev, ...newOnes]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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
    <div className="space-y-8 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Available Elections</h1>
        <p className="text-slate-500 text-sm mt-1">
          Elections you are eligible to vote in
        </p>
      </div>

      {elections.length === 0 ? (
        <div className="card-3d p-12 text-center">
          <VoteIcon className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-700 mb-2">No available elections</h3>
          <p className="text-slate-400 text-sm">You are not registered for any active elections yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {elections.map((election) => {
            const now = new Date();
            const end = new Date(election.end_date);
            const isActive = election.status === 'active' && now <= end;

            return (
              <div
                key={election.id}
                className="card-3d p-5 hover:border-brand-200 transition-all cursor-pointer group"
                onClick={() => navigate(`/voter/election/${election.id}`)}
              >
                {election.banner_url && (
                  <div className="h-32 -mt-5 -mx-5 mb-4 rounded-t-xl overflow-hidden">
                    <img src={election.banner_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-slate-900 font-semibold group-hover:text-brand-600 transition-colors">
                    {election.title}
                  </h3>
                  {isActive ? (
                    <span className="badge-active">Active</span>
                  ) : (
                    <span className="badge-ended">Ended</span>
                  )}
                </div>
                <p className="text-slate-500 text-sm line-clamp-2 mb-3">{election.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    Ends {new Date(election.end_date).toLocaleDateString()}
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
