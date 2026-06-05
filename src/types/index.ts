export interface AdminProfile {
  id: string;
  full_name: string;
  organization: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Election {
  id: string;
  admin_id: string;
  title: string;
  description: string | null;
  banner_url: string | null;
  start_date: string;
  end_date: string;
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  allowed_domains: string[];
  allowed_departments: string[];
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AllowedVoter {
  id: string;
  election_id: string;
  email: string;
  department: string | null;
  created_at: string;
}

export interface Candidate {
  id: string;
  election_id: string;
  name: string;
  photo_url: string | null;
  position: string | null;
  bio: string | null;
  manifesto: string | null;
  achievements: string[];
  created_at: string;
  updated_at: string;
}

export interface VoterProfile {
  id: string;
  email: string;
  full_name: string | null;
  department: string | null;
  verified: boolean;
  created_at: string;
}

export interface Vote {
  id: string;
  election_id: string;
  candidate_id: string;
  voter_id: string;
  voted_at: string;
}

export interface PageSection {
  id: string;
  election_id: string;
  section_type: SectionType;
  section_order: number;
  content: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type SectionType =
  | 'hero_banner'
  | 'title'
  | 'description'
  | 'candidate_cards'
  | 'image'
  | 'video'
  | 'countdown'
  | 'faq'
  | 'vote_button';

export interface BlockchainBlock {
  id: string;
  election_id: string;
  vote_id: string;
  block_index: number;
  timestamp: string;
  previous_hash: string;
  current_hash: string;
  block_data: Record<string, unknown>;
}

export interface DashboardStats {
  totalVoters: number;
  totalVotes: number;
  participationPercent: number;
  candidateResults: { candidateId: string; candidateName: string; voteCount: number }[];
  electionStatus: Election['status'];
}

export type UserRole = 'admin' | 'voter' | null;
