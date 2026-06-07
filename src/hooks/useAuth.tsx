import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { AdminProfile, VoterProfile, UserRole } from '../types';

export interface AuthState {
  user: any | null;
  role: UserRole;
  adminProfile: AdminProfile | null;
  voterProfile: VoterProfile | null;
  loading: boolean;
}

export interface AuthContextType extends AuthState {
  /** Step 1 — send OTP to email (admin or voter). Password param ignored (OTP flow). */
  signIn: (email: string, password?: string) => Promise<void>;
  /** Step 2 — verify the 6-digit OTP. Returns the Supabase User on success. */
  verifyOtp: (email: string, token: string) => Promise<User | null | undefined>;
  /** Create/update admin profile after OTP verification. */
  signUp: (email: string, password: string, fullName: string, organization?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
