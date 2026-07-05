export type UserRole = 'admin' | 'voter';
export type ElectionStatus = 'draft' | 'active' | 'completed' | 'cancelled';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  is_verified: boolean;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Election {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  status: ElectionStatus;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface Candidate {
  id: string;
  election_id: string;
  name: string;
  party_name: string;
  party_symbol?: string;
  photo_url?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
  vote_count?: number;
}

export interface Vote {
  id: string;
  election_id: string;
  candidate_id: string;
  voter_id: string;
  voted_at: string;
}

export interface LoginHistory {
  id: string;
  user_id: string;
  login_at: string;
  ip_address?: string;
  user_agent?: string;
}

export interface ElectionWithCandidates extends Election {
  candidates: Candidate[];
  total_votes?: number;
}

export interface ElectionResult {
  election: Election;
  candidates: (Candidate & { vote_count: number; percentage: number })[];
  total_votes: number;
  winner?: Candidate & { vote_count: number; percentage: number };
}
