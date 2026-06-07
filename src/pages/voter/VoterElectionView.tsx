import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/common/Toast';
import type { Election, Candidate, PageSection, Vote as VoteType } from '../../types';
import { sha256 } from '../../lib/utils';
import {
  User,
  Trophy,
  FileText,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  VoteIcon,
  ArrowLeft,
  Shield,
  AlertTriangle,
} from 'lucide-react';

export default function VoterElectionView() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [sections, setSections] = useState<PageSection[]>([]);
  const [existingVote, setExistingVote] = useState<VoteType | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [expandedCandidate, setExpandedCandidate] = useState<string | null>(null);

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    loadElection();
  }, [electionId, user]);

  // Set banner as full-page background
  useEffect(() => {
    if (election?.banner_url) {
      document.body.style.backgroundImage = `url('${election.banner_url}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.style.backgroundRepeat = 'no-repeat';
    }
    return () => {
      document.body.style.backgroundImage = '';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
      document.body.style.backgroundAttachment = '';
      document.body.style.backgroundRepeat = '';
    };
  }, [election?.banner_url]);

  useEffect(() => {
    if (!election || election.status !== 'active') return;
    const interval = setInterval(() => {
      const now = new Date();
      const end = new Date(election.end_date);
      const diff = end.getTime() - now.getTime();
      if (diff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [election]);

  const loadElection = async () => {
    if (!electionId || !user) return;
    try {
      // Check eligibility
      const { data: electionData } = await supabase
        .from('elections')
        .select('*')
        .eq('id', electionId)
        .single();
      if (!electionData) {
        showToast('Election not found', 'error');
        navigate('/voter');
        return;
      }
      const elec = electionData as Election;
      setElection(elec);

      // Load candidates
      const { data: candidatesData } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', electionId);
      if (candidatesData) setCandidates(candidatesData as Candidate[]);

      // Load page sections
      const { data: sectionsData } = await supabase
        .from('page_sections')
        .select('*')
        .eq('election_id', electionId)
        .order('section_order', { ascending: true });
      if (sectionsData) setSections(sectionsData as PageSection[]);

      // Check if already voted
      const { data: voteData } = await supabase
        .from('votes')
        .select('*')
        .eq('election_id', electionId)
        .eq('voter_id', user.id)
        .maybeSingle();
      if (voteData) setExistingVote(voteData as VoteType);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitVote = async () => {
    if (!selectedCandidate || !electionId || !user) return;
    if (!confirm('Are you sure you want to submit your vote? This cannot be undone.')) return;

    setSubmitting(true);
    try {
      // Insert vote
      const { data: voteData, error: voteError } = await supabase
        .from('votes')
        .insert({
          election_id: electionId,
          candidate_id: selectedCandidate,
          voter_id: user.id,
        })
        .select()
        .single();

      if (voteError) throw voteError;

      // Create blockchain block
      const lastBlock = await getLastBlock(electionId);
      const blockIndex = (lastBlock?.block_index ?? -1) + 1;
      const previousHash = lastBlock?.current_hash || '0';

      const blockData = {
        election_id: electionId,
        vote_id: voteData.id,
        block_index: blockIndex,
        timestamp: new Date().toISOString(),
        previous_hash: previousHash,
      };

      const currentHash = await sha256(JSON.stringify(blockData));

      const { error: blockError } = await supabase.from('blockchain_blocks').insert({
        election_id: electionId,
        vote_id: voteData.id,
        block_index: blockIndex,
        timestamp: blockData.timestamp,
        previous_hash: previousHash,
        current_hash: currentHash,
        block_data: { candidate_id: selectedCandidate },
      });

      if (blockError) console.error('Blockchain block creation failed:', blockError);

      setExistingVote(voteData as VoteType);
      showToast('Vote submitted successfully!', 'success');
    } catch (err: any) {
      if (err.code === '23505') {
        showToast('You have already voted in this election', 'error');
        loadElection();
      } else {
        showToast(err.message || 'Failed to submit vote', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getLastBlock = async (eId: string) => {
    const { data } = await supabase
      .from('blockchain_blocks')
      .select('*')
      .eq('election_id', eId)
      .order('block_index', { ascending: false })
      .limit(1);
    return (data?.[0] as any) || null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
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

  const isActive = election.status === 'active' && new Date() <= new Date(election.end_date);
  const hasVoted = !!existingVote;

  // Glass card class — opaque when no banner, frosted when banner is set
  const glassCard = election.banner_url
    ? 'bg-white/70 backdrop-blur-md border border-white/40 shadow-lg rounded-xl'
    : 'card-3d';

  const hasCandidateCardsSection = sections.some(s => s.section_type === 'candidate_cards');

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      {/* Back button */}
      <button
        onClick={() => navigate('/voter')}
        className={`flex items-center gap-2 text-sm transition-colors ${
          election.banner_url ? 'text-white/80 hover:text-white drop-shadow' : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        <ArrowLeft className="w-4 h-4" /> Back to Elections
      </button>

      {/* Hero title section — always shown */}
      <div className={`${glassCard} p-8 text-center`}>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{election.title}</h1>
        {election.description && (
          <p className="text-slate-600 mt-2 max-w-2xl mx-auto">{election.description}</p>
        )}
      </div>

      {/* Render page sections (if any) */}
      {sections.length > 0 && sections.map((section) => {
        if (section.section_type === 'candidate_cards') {
          return (
            <div key={section.id} className="space-y-6">
              {/* Candidate Comparison */}
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Candidates</h2>
                <button
                  onClick={() => setShowComparison(!showComparison)}
                  className="btn-secondary text-sm !px-4 !py-2"
                >
                  {showComparison ? 'Hide' : 'Show'} Comparison
                </button>
              </div>

              {showComparison && (
                <div className={`${glassCard} overflow-hidden`}>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-surface-200">
                        <th className="px-4 py-3 text-left text-xs text-slate-500 font-medium">Attribute</th>
                        {candidates.map((c) => (
                          <th key={c.id} className="px-4 py-3 text-left text-xs text-slate-500 font-medium">{c.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-200">
                      <tr>
                        <td className="px-4 py-3 text-slate-500">Position</td>
                        {candidates.map((c) => (
                          <td key={c.id} className="px-4 py-3 text-slate-800">{c.position || '-'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-slate-500">Bio</td>
                        {candidates.map((c) => (
                          <td key={c.id} className="px-4 py-3 text-slate-800 max-w-xs line-clamp-2">{c.bio || '-'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-slate-500">Achievements</td>
                        {candidates.map((c) => (
                          <td key={c.id} className="px-4 py-3 text-slate-800">
                            {c.achievements.length > 0 ? c.achievements.join(', ') : '-'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Candidate Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((candidate) => {
                  const isExpanded = expandedCandidate === candidate.id;
                  const isSelected = selectedCandidate === candidate.id;
                  const isVotedFor = existingVote?.candidate_id === candidate.id;

                  return (
                    <div
                      key={candidate.id}
                      className={`${glassCard} p-5 transition-all ${
                        isSelected ? 'ring-2 ring-brand-300' :
                        isVotedFor ? 'border-emerald-300' : ''
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {candidate.photo_url ? (
                          <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                            <img src={candidate.photo_url} alt={candidate.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-lg bg-surface-200 flex items-center justify-center flex-shrink-0">
                            <User className="w-10 h-10 text-slate-400" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-slate-900">{candidate.name}</h3>
                            {isVotedFor && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                          </div>
                          {candidate.position && (
                            <p className="text-brand-600 text-sm mb-2">{candidate.position}</p>
                          )}
                          {candidate.bio && <p className="text-slate-500 text-sm line-clamp-2">{candidate.bio}</p>}
                        </div>
                      </div>

                      <button
                        onClick={() => setExpandedCandidate(isExpanded ? null : candidate.id)}
                        className="w-full flex items-center justify-center gap-1 text-xs text-slate-400 hover:text-slate-700 mt-3 py-1 transition-colors"
                      >
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        {isExpanded ? 'Show less' : 'View manifesto & achievements'}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-surface-200 space-y-3">
                          {candidate.manifesto && (
                            <div>
                              <h4 className="text-sm font-medium text-slate-900 flex items-center gap-1 mb-1">
                                <FileText className="w-3 h-3" /> Manifesto
                              </h4>
                              <p className="text-slate-500 text-sm leading-relaxed">{candidate.manifesto}</p>
                            </div>
                          )}
                          {candidate.achievements.length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium text-slate-900 flex items-center gap-1 mb-1">
                                <Trophy className="w-3 h-3" /> Achievements
                              </h4>
                              <ul className="space-y-1">
                                {candidate.achievements.map((a, i) => (
                                  <li key={i} className="text-slate-500 text-sm flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-amber-600 rounded-full flex-shrink-0" />
                                    {a}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {isActive && !hasVoted && (
                        <button
                          onClick={() => setSelectedCandidate(candidate.id)}
                          className={`w-full mt-4 py-2.5 rounded-lg font-medium text-sm transition-all ${
                            isSelected
                              ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-brand-400/20'
                              : 'bg-surface-50 text-slate-700 hover:bg-surface-100 border border-brand-200'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select Candidate'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <RenderSection
            key={section.id}
            section={section}
            election={election}
            countdown={countdown}
          />
        );
      })}

      {/* Countdown */}
      {isActive && (
        <div className={`${glassCard} p-6 text-center`}>
          <p className="text-slate-500 mb-3">Time Remaining</p>
          <div className="flex items-center justify-center gap-8">
            {[
              { value: countdown.days, label: 'Days' },
              { value: countdown.hours, label: 'Hours' },
              { value: countdown.minutes, label: 'Minutes' },
              { value: countdown.seconds, label: 'Seconds' },
            ].map((item) => (
              <div key={item.label}>
                <div className="text-3xl font-bold text-brand-600 tabular-nums">{String(item.value).padStart(2, '0')}</div>
                <div className="text-xs text-slate-400 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Already voted notice */}
      {hasVoted && (
        <div className={`${glassCard} p-6 border border-emerald-300 text-center`}>
          <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-emerald-600 mb-2">Vote Submitted</h2>
          <p className="text-slate-500">Your vote has been recorded and secured on the blockchain.</p>
        </div>
      )}

      {/* Candidate Comparison (render here if not rendered inline) */}
      {!hasCandidateCardsSection && showComparison && (
        <div className={`${glassCard} overflow-hidden`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-200">
                <th className="px-4 py-3 text-left text-xs text-slate-500 font-medium">Attribute</th>
                {candidates.map((c) => (
                  <th key={c.id} className="px-4 py-3 text-left text-xs text-slate-500 font-medium">{c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              <tr>
                <td className="px-4 py-3 text-slate-500">Position</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-3 text-slate-800">{c.position || '-'}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-slate-500">Bio</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-3 text-slate-800 max-w-xs line-clamp-2">{c.bio || '-'}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-slate-500">Achievements</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-3 text-slate-800">
                    {c.achievements.length > 0 ? c.achievements.join(', ') : '-'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Candidate Cards (only if not rendered inline as a section) */}
      {!hasCandidateCardsSection && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Candidates</h2>
            <button
              onClick={() => setShowComparison(!showComparison)}
              className="btn-secondary text-sm !px-4 !py-2"
            >
              {showComparison ? 'Hide' : 'Show'} Comparison
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidates.map((candidate) => {
              const isExpanded = expandedCandidate === candidate.id;
              const isSelected = selectedCandidate === candidate.id;
              const isVotedFor = existingVote?.candidate_id === candidate.id;

              return (
                <div
                  key={candidate.id}
                  className={`${glassCard} p-5 transition-all ${
                    isSelected ? 'ring-2 ring-brand-300' :
                    isVotedFor ? 'border-emerald-300' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {candidate.photo_url ? (
                      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                        <img src={candidate.photo_url} alt={candidate.name} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-surface-200 flex items-center justify-center flex-shrink-0">
                        <User className="w-10 h-10 text-slate-400" />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-slate-900">{candidate.name}</h3>
                        {isVotedFor && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                      </div>
                      {candidate.position && (
                        <p className="text-brand-600 text-sm mb-2">{candidate.position}</p>
                      )}
                      {candidate.bio && <p className="text-slate-500 text-sm line-clamp-2">{candidate.bio}</p>}
                    </div>
                  </div>

                  {/* Expandable manifesto & achievements */}
                  <button
                    onClick={() => setExpandedCandidate(isExpanded ? null : candidate.id)}
                    className="w-full flex items-center justify-center gap-1 text-xs text-slate-400 hover:text-slate-700 mt-3 py-1 transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    {isExpanded ? 'Show less' : 'View manifesto & achievements'}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-surface-200 space-y-3">
                      {candidate.manifesto && (
                        <div>
                          <h4 className="text-sm font-medium text-slate-900 flex items-center gap-1 mb-1">
                            <FileText className="w-3 h-3" /> Manifesto
                          </h4>
                          <p className="text-slate-500 text-sm leading-relaxed">{candidate.manifesto}</p>
                        </div>
                      )}
                      {candidate.achievements.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-slate-900 flex items-center gap-1 mb-1">
                            <Trophy className="w-3 h-3" /> Achievements
                          </h4>
                          <ul className="space-y-1">
                            {candidate.achievements.map((a, i) => (
                              <li key={i} className="text-slate-500 text-sm flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-amber-600 rounded-full flex-shrink-0" />
                                {a}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Vote button for each candidate */}
                  {isActive && !hasVoted && (
                    <button
                      onClick={() => setSelectedCandidate(candidate.id)}
                      className={`w-full mt-4 py-2.5 rounded-lg font-medium text-sm transition-all ${
                        isSelected
                          ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-brand-400/20'
                          : 'bg-surface-50 text-slate-700 hover:bg-surface-100 border border-brand-200'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select Candidate'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Submit vote */}
      {isActive && !hasVoted && selectedCandidate && (
        <div className={`${glassCard} p-6 border border-brand-200 text-center`}>
          <Shield className="w-8 h-8 text-brand-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Confirm Your Vote</h2>
          <p className="text-slate-500 text-sm mb-4">
            You are voting for{' '}
            <span className="text-brand-600 font-semibold">
              {candidates.find((c) => c.id === selectedCandidate)?.name}
            </span>
            . This action cannot be undone.
          </p>
          <button
            onClick={handleSubmitVote}
            disabled={submitting}
            className="btn-primary text-lg !px-8 !py-3 flex items-center gap-2 mx-auto"
          >
            <VoteIcon className="w-5 h-5" />
            {submitting ? 'Submitting...' : 'Submit Vote'}
          </button>
        </div>
      )}

      {!isActive && !hasVoted && (
        <div className={`${glassCard} p-6 text-center border border-amber-200`}>
          <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Voting Not Available</h2>
          <p className="text-slate-500 text-sm">
            {election.status === 'draft'
              ? 'This election has not started yet.'
              : election.status === 'completed'
              ? 'This election has ended.'
              : 'This election is not currently active.'}
          </p>
        </div>
      )}
    </div>
  );
}

function RenderSection({
  section,
  election,
  countdown,
}: {
  section: PageSection;
  election: Election;
  countdown: { days: number; hours: number; minutes: number; seconds: number };
}) {
  const content = section.content;

  switch (section.section_type) {
    case 'hero_banner':
      return (
        <div className="relative h-72 rounded-xl overflow-hidden">
          {(content.image_url as string) && (
            <img src={content.image_url as string} alt="" className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-white/80 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6">
            <h1 className="text-3xl font-bold text-slate-900">{(content.title as string) || election.title}</h1>
            <p className="text-slate-700 mt-2">{(content.subtitle as string) || ''}</p>
          </div>
        </div>
      );
    case 'title':
      return (
        <div className="text-center py-6">
          <h2 className="text-2xl font-bold text-slate-900">{(content.text as string) || ''}</h2>
        </div>
      );
    case 'description':
      return (
        <div className="max-w-3xl mx-auto">
          <p className="text-slate-700 leading-relaxed">{(content.text as string) || ''}</p>
        </div>
      );
    case 'candidate_cards':
      return null; // Handled separately below
    case 'image':
      return (
        <div className="text-center">
          {(content.url as string) && (
            <img src={content.url as string} alt="" className="max-w-full mx-auto rounded-lg mb-3" />
          )}
          {(content.caption as string) && <p className="text-slate-500 text-sm">{content.caption as string}</p>}
        </div>
      );
    case 'video':
      const videoUrl = (content.url as string) || '';
      if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
        const videoId = videoUrl.includes('youtu.be')
          ? videoUrl.split('/').pop()
          : new URLSearchParams(new URL(videoUrl).search).get('v');
        return (
          <div className="max-w-2xl mx-auto">
            {videoId && (
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                className="w-full aspect-video rounded-lg"
                allowFullScreen
              />
            )}
          </div>
        );
      }
      return (
        <div className="max-w-2xl mx-auto card-3d p-6 text-center">
          <p className="text-slate-500">{(content.title as string) || 'Video'}</p>
        </div>
      );
    case 'countdown':
      return (
        <div className="card-3d p-6 text-center">
          <p className="text-slate-500 mb-3">{(content.label as string) || 'Voting Ends In'}</p>
          <div className="flex items-center justify-center gap-8">
            {[
              { value: countdown.days, label: 'Days' },
              { value: countdown.hours, label: 'Hours' },
              { value: countdown.minutes, label: 'Minutes' },
              { value: countdown.seconds, label: 'Seconds' },
            ].map((item) => (
              <div key={item.label}>
                <div className="text-3xl font-bold text-brand-600 tabular-nums">
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="text-xs text-slate-400 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case 'faq':
      const items = (content.items as { question: string; answer: string }[]) || [];
      return (
        <div className="max-w-3xl mx-auto space-y-3">
          {items.map((item, i) => (
            <div key={i} className="card-3d p-4">
              <p className="text-slate-900 font-medium">{item.question}</p>
              <p className="text-slate-500 text-sm mt-1">{item.answer}</p>
            </div>
          ))}
        </div>
      );
    case 'vote_button':
      return null; // Handled separately
    default:
      return null;
  }
}
