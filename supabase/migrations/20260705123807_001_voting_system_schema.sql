/*
# Digital Voting Machine Database Schema

1. New Tables
- `profiles` - Extends auth.users with role (admin/voter), name, phone, verified status
- `elections` - Election records with title, description, start/end times, status
- `candidates` - Candidate profiles with name, party, symbol, photo, election association
- `votes` - Vote records linking voter to candidate and election (prevents duplicate voting)
- `login_history` - Tracks user login sessions with timestamps and IP

2. Security
- RLS enabled on all tables
- Owner-scoped policies for profiles and votes
- Admin-only write access for elections and candidates
- Public read for active elections and candidates (for voters)

3. Important Notes
- Uses auth.uid() for user identification
- Elections have status: draft, active, completed, cancelled
- Votes prevent duplicates via unique constraint on (voter_id, election_id)
- Candidates linked to specific elections
*/

-- Create enum types
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'voter');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE election_status AS ENUM ('draft', 'active', 'completed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  phone text,
  role user_role NOT NULL DEFAULT 'voter',
  is_verified boolean NOT NULL DEFAULT false,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Elections table
CREATE TABLE IF NOT EXISTS elections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  status election_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE elections ENABLE ROW LEVEL SECURITY;

-- Everyone can read elections
DROP POLICY IF EXISTS "elections_select_all" ON elections;
CREATE POLICY "elections_select_all" ON elections FOR SELECT
  TO authenticated USING (true);

-- Only admins can modify elections (checked via profile role)
DROP POLICY IF EXISTS "elections_insert_admin" ON elections;
CREATE POLICY "elections_insert_admin" ON elections FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "elections_update_admin" ON elections;
CREATE POLICY "elections_update_admin" ON elections FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "elections_delete_admin" ON elections;
CREATE POLICY "elections_delete_admin" ON elections FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Candidates table
CREATE TABLE IF NOT EXISTS candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id uuid NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  name text NOT NULL,
  party_name text NOT NULL,
  party_symbol text,
  photo_url text,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Everyone can read candidates
DROP POLICY IF EXISTS "candidates_select_all" ON candidates;
CREATE POLICY "candidates_select_all" ON candidates FOR SELECT
  TO authenticated USING (true);

-- Only admins can modify candidates
DROP POLICY IF EXISTS "candidates_insert_admin" ON candidates;
CREATE POLICY "candidates_insert_admin" ON candidates FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "candidates_update_admin" ON candidates;
CREATE POLICY "candidates_update_admin" ON candidates FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "candidates_delete_admin" ON candidates;
CREATE POLICY "candidates_delete_admin" ON candidates FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id uuid NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  voter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  voted_at timestamptz DEFAULT now(),
  UNIQUE(election_id, voter_id) -- Prevents duplicate voting
);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Voters can see their own votes
DROP POLICY IF EXISTS "votes_select_own" ON votes;
CREATE POLICY "votes_select_own" ON votes FOR SELECT
  TO authenticated USING (auth.uid() = voter_id);

-- Admins can see all votes for tallying
DROP POLICY IF EXISTS "votes_select_admin" ON votes;
CREATE POLICY "votes_select_admin" ON votes FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Authenticated users can vote (one vote per election)
DROP POLICY IF EXISTS "votes_insert_authenticated" ON votes;
CREATE POLICY "votes_insert_authenticated" ON votes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = voter_id);

-- Login history table
CREATE TABLE IF NOT EXISTS login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  login_at timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "login_history_select_own" ON login_history;
CREATE POLICY "login_history_select_own" ON login_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "login_history_insert_own" ON login_history;
CREATE POLICY "login_history_insert_own" ON login_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_elections_status ON elections(status);
CREATE INDEX IF NOT EXISTS idx_elections_dates ON elections(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_candidates_election ON candidates(election_id);
CREATE INDEX IF NOT EXISTS idx_votes_election ON votes(election_id);
CREATE INDEX IF NOT EXISTS idx_votes_candidate ON votes(candidate_id);
CREATE INDEX IF NOT EXISTS idx_votes_voter ON votes(voter_id);
CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_elections_updated_at ON elections;
CREATE TRIGGER update_elections_updated_at
  BEFORE UPDATE ON elections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_candidates_updated_at ON candidates;
CREATE TRIGGER update_candidates_updated_at
  BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
