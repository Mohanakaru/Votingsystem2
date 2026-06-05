-- Admin profiles (extends Supabase auth.users)
CREATE TABLE admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  organization TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_admin_profile" ON admin_profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);
CREATE POLICY "insert_own_admin_profile" ON admin_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update_own_admin_profile" ON admin_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Elections
CREATE TABLE elections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  banner_url TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
  allowed_domains TEXT[] DEFAULT '{}',
  allowed_departments TEXT[] DEFAULT '{}',
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE elections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_elections" ON elections FOR SELECT
  TO authenticated USING (auth.uid() = admin_id);
CREATE POLICY "insert_own_elections" ON elections FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = admin_id);
CREATE POLICY "update_own_elections" ON elections FOR UPDATE
  TO authenticated USING (auth.uid() = admin_id) WITH CHECK (auth.uid() = admin_id);
CREATE POLICY "delete_own_elections" ON elections FOR DELETE
  TO authenticated USING (auth.uid() = admin_id);

-- Allowed voter emails per election
CREATE TABLE allowed_voters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  department TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(election_id, email)
);

ALTER TABLE allowed_voters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_allowed_voters" ON allowed_voters FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = allowed_voters.election_id AND admin_id = auth.uid()));
CREATE POLICY "insert_own_allowed_voters" ON allowed_voters FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM elections WHERE id = allowed_voters.election_id AND admin_id = auth.uid()));
CREATE POLICY "delete_own_allowed_voters" ON allowed_voters FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = allowed_voters.election_id AND admin_id = auth.uid()));

-- Candidates
CREATE TABLE candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  photo_url TEXT,
  position TEXT,
  bio TEXT,
  manifesto TEXT,
  achievements TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_candidates" ON candidates FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND admin_id = auth.uid()));
CREATE POLICY "insert_own_candidates" ON candidates FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND admin_id = auth.uid()));
CREATE POLICY "update_own_candidates" ON candidates FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND admin_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND admin_id = auth.uid()));
CREATE POLICY "delete_own_candidates" ON candidates FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND admin_id = auth.uid()));

-- Voter profiles
CREATE TABLE voter_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  department TEXT,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE voter_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_voter_profile" ON voter_profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);
CREATE POLICY "insert_own_voter_profile" ON voter_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update_own_voter_profile" ON voter_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Votes
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  voted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(election_id, voter_id)
);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_votes" ON votes FOR SELECT
  TO authenticated USING (auth.uid() = voter_id);
CREATE POLICY "insert_own_votes" ON votes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = voter_id);

-- Page builder sections
CREATE TABLE page_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  section_type TEXT NOT NULL CHECK (section_type IN ('hero_banner', 'title', 'description', 'candidate_cards', 'image', 'video', 'countdown', 'faq', 'vote_button')),
  section_order INT NOT NULL DEFAULT 0,
  content JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE page_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_page_sections" ON page_sections FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND admin_id = auth.uid()));
CREATE POLICY "insert_own_page_sections" ON page_sections FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND admin_id = auth.uid()));
CREATE POLICY "update_own_page_sections" ON page_sections FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND admin_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND admin_id = auth.uid()));
CREATE POLICY "delete_own_page_sections" ON page_sections FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND admin_id = auth.uid()));

-- Blockchain blocks for vote integrity
CREATE TABLE blockchain_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  vote_id UUID NOT NULL REFERENCES votes(id) ON DELETE CASCADE,
  block_index INT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  previous_hash TEXT NOT NULL,
  current_hash TEXT NOT NULL,
  block_data JSONB NOT NULL DEFAULT '{}',
  UNIQUE(election_id, block_index)
);

ALTER TABLE blockchain_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_blockchain" ON blockchain_blocks FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = blockchain_blocks.election_id AND admin_id = auth.uid()));

-- Genesis block creation trigger
CREATE OR REPLACE FUNCTION create_genesis_block() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO blockchain_blocks (election_id, vote_id, block_index, previous_hash, current_hash, block_data)
  VALUES (
    NEW.id,
    '00000000-0000-0000-0000-000000000000'::uuid,
    0,
    '0',
    encode(sha256((NEW.id || '0' || 'genesis')::bytea), 'hex'),
    '{"type": "genesis"}'::jsonb
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_election_created
  AFTER INSERT ON elections
  FOR EACH ROW EXECUTE FUNCTION create_genesis_block();

-- Indexes for performance
CREATE INDEX idx_elections_admin_id ON elections(admin_id);
CREATE INDEX idx_elections_status ON elections(status);
CREATE INDEX idx_candidates_election_id ON candidates(election_id);
CREATE INDEX idx_votes_election_id ON votes(election_id);
CREATE INDEX idx_votes_voter_id ON votes(voter_id);
CREATE INDEX idx_page_sections_election_id ON page_sections(election_id, section_order);
CREATE INDEX idx_blockchain_election_id ON blockchain_blocks(election_id);
CREATE INDEX idx_allowed_voters_election_id ON allowed_voters(election_id);
