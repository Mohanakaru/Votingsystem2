import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { AdminProfile, VoterProfile, UserRole } from '../types';

interface AuthState {
  user: any | null;
  role: UserRole;
  adminProfile: AdminProfile | null;
  voterProfile: VoterProfile | null;
  loading: boolean;
}

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, organization?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    adminProfile: null,
    voterProfile: null,
    loading: true,
  });

  const loadProfiles = useCallback(async (userId: string) => {
    const [adminRes, voterRes] = await Promise.all([
      supabase.from('admin_profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('voter_profiles').select('*').eq('id', userId).maybeSingle(),
    ]);

    const adminProfile = adminRes.data as AdminProfile | null;
    const voterProfile = voterRes.data as VoterProfile | null;

    let role: UserRole = null;
    if (adminProfile) role = 'admin';
    else if (voterProfile) role = 'voter';

    setState((prev) => ({
      ...prev,
      adminProfile,
      voterProfile,
      role,
      loading: false,
    }));
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setState((prev) => ({ ...prev, user: session.user }));
        loadProfiles(session.user.id);
      } else {
        setState((prev) => ({ ...prev, loading: false }));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setState((prev) => ({ ...prev, user: session.user }));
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

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, organization?: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (data.user) {
      const { error: profileError } = await supabase.from('admin_profiles').insert({
        id: data.user.id,
        full_name: fullName,
        organization: organization || null,
      });
      if (profileError) throw profileError;
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({
      user: null,
      role: null,
      adminProfile: null,
      voterProfile: null,
      loading: false,
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (state.user) {
      await loadProfiles(state.user.id);
    }
  }, [state.user, loadProfiles]);

  return (
    <AuthContext.Provider value={{ ...state, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
