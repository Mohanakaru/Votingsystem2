-- Public read access for voters to see elections they're eligible for
CREATE POLICY "voter_select_elections" ON elections FOR SELECT
  TO authenticated USING (status IN ('active', 'completed'));

-- Public read access for voters to see candidates in active elections
CREATE POLICY "voter_select_candidates" ON candidates FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = candidates.election_id AND status IN ('active', 'completed')));

-- Public read access for voters to see page sections for active elections
CREATE POLICY "voter_select_page_sections" ON page_sections FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = page_sections.election_id AND status IN ('active', 'completed')));

-- Allow voters to check if they are in the allowed list
CREATE POLICY "voter_select_allowed_voters" ON allowed_voters FOR SELECT
  TO authenticated USING (email = (SELECT email FROM voter_profiles WHERE id = auth.uid()));

-- Allow voters to see blockchain for transparency
CREATE POLICY "voter_select_blockchain" ON blockchain_blocks FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM elections WHERE id = blockchain_blocks.election_id AND status IN ('active', 'completed')));
