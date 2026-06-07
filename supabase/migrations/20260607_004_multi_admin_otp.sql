-- Allow any newly OTP-verified authenticated user to insert their own admin profile.
-- This is already covered by the existing insert_own_admin_profile policy,
-- but we add a guard to ensure upsert works correctly for returning admins.

-- Drop and recreate to be safe (idempotent with IF NOT EXISTS alternative)
DO $$
BEGIN
  -- Ensure upsert (ON CONFLICT DO NOTHING) works for returning admin logins
  -- by allowing UPDATE on own profile too (already exists, but re-stated for clarity)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'admin_profiles'
      AND policyname = 'upsert_own_admin_profile'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "upsert_own_admin_profile" ON admin_profiles FOR UPDATE
        TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id)
    $policy$;
  END IF;
END $$;
