import { useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { AdminProfile, VoterProfile, UserRole } from '../types';
import { AuthContext } from './useAuth';

interface AuthState {
  user: any | null;
  role: UserRole;
  adminProfile: AdminProfile | null;
  voterProfile: VoterProfile | null;
  loading: boolean;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    adminProfile: null,
    voterProfile: null,
    loading: true,
  });

  const loadProfiles = useCallback(async (userId: string) => {
    console.log('[AuthProvider] loadProfiles starting for userId:', userId);
    const [adminRes, voterRes] = await Promise.all([
      supabase.from('admin_profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('voter_profiles').select('*').eq('id', userId).maybeSingle(),
    ]);

    const adminProfile = adminRes.data as AdminProfile | null;
    const voterProfile = voterRes.data as VoterProfile | null;

    let role: UserRole = null;
    if (adminProfile) role = 'admin';
    else if (voterProfile) role = 'voter';

    console.log('[AuthProvider] loadProfiles results:', { adminProfile, voterProfile, role });

    setState((prev) => ({
      ...prev,
      adminProfile,
      voterProfile,
      role,
      loading: false,
    }));
  }, []);

  useEffect(() => {
    console.log('[AuthProvider] Checking initial session...');
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('[AuthProvider] Initial getSession:', { hasSession: !!session, email: session?.user?.email });
      if (session?.user) {
        setState((prev) => ({ ...prev, user: session.user }));
        loadProfiles(session.user.id);
      } else {
        setState((prev) => ({ ...prev, loading: false }));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[AuthProvider] onAuthStateChange event:', event, { hasSession: !!session, email: session?.user?.email });
      if (session?.user) {
        setState((prev) => ({ ...prev, user: session.user, loading: true }));
        loadProfiles(session.user.id);
      } else {
        setState({
          user: null,
          role: null,
          adminProfile: null,
          voterProfile: null,
          loading: false,
        });
      }
    });

    return () => subscription.unsubscribe();
  }, [loadProfiles]);

  /* ── OTP-based sign-in (step 1: send OTP) ─────────── */
  const signIn = useCallback(async (email: string, _password?: string) => {
    // Now uses OTP — password param kept for backward compat but ignored.
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
  }, []);

  /* ── OTP-based sign-in (step 2: verify) ───────────── */
  const verifyOtp = useCallback(async (email: string, token: string) => {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });
    if (error) throw error;
    return data.user;
  }, []);

  /* ── Register admin profile after OTP verify ──────── */
  const signUp = useCallback(async (
    _email: string,
    _password: string,
    fullName: string,
    organization?: string,
  ) => {
    // With OTP flow, the user is already authenticated when this is called.
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { error } = await supabase.from('admin_profiles').upsert(
      { id: user.id, full_name: fullName, organization: organization || null },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ user: null, role: null, adminProfile: null, voterProfile: null, loading: false });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (state.user) await loadProfiles(state.user.id);
  }, [state.user, loadProfiles]);

  return (
    <AuthContext.Provider value={{ ...state, signIn, signUp, signOut, refreshProfile, verifyOtp }}>
      {children}
    </AuthContext.Provider>
  );
}
