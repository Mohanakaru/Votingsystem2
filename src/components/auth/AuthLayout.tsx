import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../common/Toast';
import { useAuth } from '../../hooks/useAuth';
import {
  Vote, Shield, Users, Mail, ArrowLeft,
  Building2, CheckCircle2, KeyRound, Loader2, Link2, AlertTriangle, ExternalLink,
} from 'lucide-react';

type Step = 'email' | 'otp' | 'profile' | 'magic_sent' | 'redirected';

const SITE_URL = window.location.origin; // e.g. http://localhost:5173

export default function AuthLayout() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(false);
  const [smtpError, setSmtpError] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { user, role, loading: authLoading, refreshProfile } = useAuth();

  /* ── Redirect if already logged in as admin ── */
  useEffect(() => {
    console.log('[AuthLayout] Redirect check:', { user: user?.email, role, step });
    if (user && role === 'admin') {
      console.log('[AuthLayout] Redirecting to /admin...');
      navigate('/admin');
    }
  }, [user, role, navigate]);

  /* ── If logged in but no profile, show profile setup step ── */
  useEffect(() => {
    if (user && !role && !authLoading) {
      console.log('[AuthLayout] User is logged in but has no profile role. Showing profile step.');
      setUserId(user.id);
      setStep('profile');
    }
  }, [user, role, authLoading]);

  /* ── Handle magic-link redirect (URL hash contains access_token) ── */
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes('access_token') && !hash.includes('type=')) return;

    setStep('redirected');
    setLoading(true);

    // Supabase JS v2 auto-parses the hash — just get the session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) {
        showToast('Login link expired. Please request a new one.', 'error');
        setStep('email');
        setLoading(false);
        return;
      }

      // Clear hash from URL without reload
      window.history.replaceState(null, '', window.location.pathname);

      await handlePostAuth(session.user.id);
    });
  }, []);

  /* ── After auth is verified, check profile & route ── */
  const handlePostAuth = async (uid: string) => {
    setUserId(uid);
    const { data: existing } = await supabase
      .from('admin_profiles')
      .select('id, full_name')
      .eq('id', uid)
      .maybeSingle();

    setLoading(false);
    if (existing) {
      await refreshProfile();
      showToast(`Welcome back, ${existing.full_name}!`, 'success');
    } else {
      setStep('profile');
    }
  };

  /* ── Step 1: Send OTP / magic link ── */
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          // Setting emailRedirectTo makes Supabase send a magic link that
          // redirects back here — guaranteed to work even if OTP template
          // is not configured yet.
          emailRedirectTo: `${SITE_URL}/auth`,
        },
      });
      if (error) throw error;
      // Show both OTP and magic link states
      setStep('magic_sent');
      showToast('Check your inbox for the login link / code!', 'success');
    } catch (err: any) {
      const isSmtpError = err.status === 500 || err.message?.toLowerCase().includes('smtp') || err.message?.toLowerCase().includes('email');
      if (isSmtpError) {
        showToast('Email server not configured. See the setup guide below.', 'error');
        setSmtpError(true);
      } else {
        showToast(err.message || 'Failed to send login email', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 2 (OTP path): Verify 8-digit code ── */
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'magiclink',
      });
      if (error) throw error;
      if (data.user) await handlePostAuth(data.user.id);
    } catch (err: any) {
      showToast(err.message || 'Invalid code. Please try again.', 'error');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 3: Save profile (first-time admins) ── */
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('admin_profiles').insert({
        id: userId,
        full_name: fullName.trim() || email.split('@')[0],
        organization: organization.trim() || null,
      });
      if (error) throw error;
      await refreshProfile();
      showToast('Account created! Welcome to VoteForge.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-100 flex">
      {/* ── Left branding panel ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-brand-600 via-purple-600 to-accent-600">
        <div className="floating-orb w-96 h-96 bg-white top-10 -left-20" style={{ animationDelay: '0s' }} />
        <div className="floating-orb w-80 h-80 bg-accent-300 bottom-10 right-10" style={{ animationDelay: '2s' }} />
        <div className="floating-orb w-64 h-64 bg-brand-300 top-1/2 left-1/3" style={{ animationDelay: '4s' }} />
        <div className="absolute top-20 right-20 w-32 h-32 border-2 border-white/20 rounded-2xl rotate-12 animate-float" />
        <div className="absolute bottom-32 left-20 w-20 h-20 border-2 border-white/15 rounded-full animate-float-delayed" />

        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="flex items-center gap-3 mb-10 animate-fade-in-up">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/30 shadow-lg">
              <Vote className="w-8 h-8 text-white" />
            </div>
            <span className="text-4xl font-bold text-white tracking-tight">VoteForge</span>
          </div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Create Secure Online<br />
            <span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">Elections</span>
          </h1>
          <p className="text-white/70 text-lg mb-14 max-w-md animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            Empower your organization with tamper-proof blockchain-verified voting. No coding required.
          </p>
          <div className="space-y-6">
            {[
              { icon: Shield, label: 'Blockchain Verified', sub: 'Every vote is cryptographically secured' },
              { icon: Users, label: 'Multiple Admins', sub: 'Any admin can sign in — no password needed' },
              { icon: Vote, label: 'Page Builder', sub: 'Drag-and-drop election pages' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: `${0.3 + i * 0.1}s` }}>
                <div className="w-11 h-11 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
                  <item.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold">{item.label}</p>
                  <p className="text-white/50 text-sm">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel — forms ── */}
      <div className="flex-1 flex items-center justify-center px-8 relative">
        <div className="absolute top-10 right-10 w-40 h-40 bg-brand-100/40 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-60 h-60 bg-purple-100/30 rounded-full blur-3xl" />

        <div className="w-full max-w-md relative z-10 animate-fade-in-up">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-purple-600 rounded-xl flex items-center justify-center shadow-gradient">
              <Vote className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-800">VoteForge</span>
          </div>

          {/* ── Processing redirect (magic link clicked) ── */}
          {step === 'redirected' && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Signing you in…</h2>
              <p className="text-slate-500">Processing your login link, please wait.</p>
            </div>
          )}

          {/* ── STEP 1: Email ── */}
          {step === 'email' && (
            <>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Admin Login</h2>
              <p className="text-slate-500 mb-8">
                Enter your email — we'll send you a secure login link. No password needed.
              </p>
              <form onSubmit={handleEmailSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Admin Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="admin-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field pl-11"
                      placeholder="admin@organization.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <button
                  id="send-login-btn"
                  type="submit"
                  disabled={loading}
                  className="btn-gradient w-full !rounded-xl flex items-center justify-center gap-2"
                >
                  {loading
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</>
                    : <><Mail className="w-4 h-4" /> Send Login Email</>}
                </button>
              </form>
            </>
          )}

          {/* ── STEP: Email sent (magic link / OTP) ── */}
          {step === 'magic_sent' && (
            <>
              <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mb-6">
                <Mail className="w-8 h-8 text-brand-600" />
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Check Your Inbox</h2>
              <p className="text-slate-500 mb-2">We sent a login email to:</p>
              <div className="flex items-center gap-2 mb-8 bg-brand-50 border border-brand-100 rounded-xl px-4 py-2.5">
                <Mail className="w-4 h-4 text-brand-500 flex-shrink-0" />
                <span className="text-brand-700 font-medium text-sm truncate">{email}</span>
              </div>

              {/* Two login paths */}
              <div className="space-y-4">
                {/* Path A: Click link */}
                <div className="border border-surface-200 rounded-2xl p-5 bg-white">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Link2 className="w-4 h-4 text-purple-600" />
                    </div>
                    <p className="font-semibold text-slate-800">Click the link in the email</p>
                  </div>
                  <p className="text-slate-500 text-sm ml-11">
                    Open the email from Supabase and click <strong>"Confirm your email address"</strong>. You'll be logged in automatically.
                  </p>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-surface-200" />
                  <span className="text-xs text-slate-400 font-medium">OR enter the 8-digit code</span>
                  <div className="h-px flex-1 bg-surface-200" />
                </div>

                {/* Path B: Enter OTP code */}
                <div className="border border-surface-200 rounded-2xl p-5 bg-white">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-brand-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <KeyRound className="w-4 h-4 text-brand-600" />
                    </div>
                    <p className="font-semibold text-slate-800">Enter the 8-digit code</p>
                  </div>
                  <form onSubmit={handleOtpSubmit} className="space-y-3">
                    <OtpInput value={otp} onChange={setOtp} />
                    <button
                      id="verify-otp-btn"
                      type="submit"
                      disabled={loading || otp.length < 8}
                      className="btn-gradient w-full !rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying…</>
                        : <><Shield className="w-4 h-4" /> Verify Code</>}
                    </button>
                  </form>
                </div>
              </div>

              <div className="flex items-center justify-between mt-6 text-sm">
                <button
                  type="button"
                  onClick={() => { setStep('email'); setOtp(''); }}
                  className="flex items-center gap-1.5 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Change email
                </button>
                <button
                  type="button"
                  onClick={handleEmailSubmit as any}
                  disabled={loading}
                  className="text-brand-600 hover:text-brand-700 font-medium transition-colors"
                >
                  Resend email
                </button>
              </div>
            </>
          )}

          {/* ── STEP: Profile setup (first-time admins) ── */}
          {step === 'profile' && (
            <>
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">You're Verified!</h2>
              <p className="text-slate-500 mb-8">
                Just one more step — tell us about yourself to create your admin account.
              </p>
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                  <input
                    id="admin-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-field"
                    placeholder="Your full name"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-brand-500" /> Organization
                    </span>
                  </label>
                  <input
                    id="admin-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="input-field"
                    placeholder="e.g. State University, Company Ltd."
                  />
                </div>
                <button
                  id="save-profile-btn"
                  type="submit"
                  disabled={loading || !fullName.trim()}
                  className="btn-gradient w-full !rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</>
                    : 'Create Admin Account'}
                </button>
              </form>
            </>
          )}

          {step !== 'redirected' && (
            <div className="mt-8 text-center">
              <a href="/voter/login" className="text-slate-400 hover:text-slate-600 text-sm transition-colors">
                Voter? Login here →
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Fancy OTP digit input boxes ── */
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const handleChange = (i: number, char: string) => {
    const cleaned = char.replace(/\D/g, '').slice(-1);
    const arr = value.split('');
    arr[i] = cleaned;
    const next = arr.join('').slice(0, 8);
    onChange(next);
    if (cleaned && i < 7) document.getElementById(`otp-${i + 1}`)?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0)
      document.getElementById(`otp-${i - 1}`)?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
    if (pasted) { onChange(pasted); e.preventDefault(); }
  };

  return (
    <div className="flex gap-1.5 justify-center" onPaste={handlePaste}>
      {Array(8).fill(0).map((_, i) => (
        <input
          key={i}
          id={`otp-${i}`}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className={`w-9 h-11 text-center text-lg font-mono font-bold border-2 rounded-lg transition-all focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 ${
            value[i] ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-surface-200 bg-white text-slate-800'
          }`}
          style={{ height: '2.75rem' }}
          autoFocus={i === 0}
        />
      ))}
    </div>
  );
}
