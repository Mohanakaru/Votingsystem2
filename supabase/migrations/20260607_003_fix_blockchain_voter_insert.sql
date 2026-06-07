-- Fix: Allow voters to insert blockchain blocks when they cast a vote.
-- Previously there was no INSERT policy on blockchain_blocks for voters,
-- causing a 400 Bad Request when VoterElectionView tried to record the block.

CREATE POLICY "voter_insert_blockchain" ON blockchain_blocks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM votes
      WHERE votes.id = blockchain_blocks.vote_id
        AND votes.voter_id = auth.uid()
    )
  );
