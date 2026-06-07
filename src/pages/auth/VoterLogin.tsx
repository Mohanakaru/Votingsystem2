import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import { Vote, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function VoterLogin() {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { user, role, refreshProfile } = useAuth();

  /* ── Redirect if already logged in as voter ── */
  useEffect(() => {
    if (user && role === 'voter') {
      navigate('/voter');
    }
  }, [user, role, navigate]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          // No emailRedirectTo = Supabase sends 6-digit OTP code, not magic link
        },
      });
      if (error) throw error;
      setStep('otp');
      showToast('OTP sent to your email', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to send OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email',
      });
      if (error) throw error;

      if (data.user) {
        const { data: existingProfile } = await supabase
          .from('voter_profiles')
          .select('id')
          .eq('id', data.user.id)
          .maybeSingle();

        if (!existingProfile) {
          const { error: profileError } = await supabase.from('voter_profiles').insert({
            id: data.user.id,
            email,
            full_name: fullName || email.split('@')[0],
            verified: true,
          });
          if (profileError) throw profileError;
        }

        await refreshProfile();
        showToast('Login successful!', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Invalid OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-100 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background orbs */}
      <div className="floating-orb w-96 h-96 bg-brand-200 -top-40 -right-20 opacity-20" />
      <div className="floating-orb w-80 h-80 bg-purple-200 -bottom-20 -left-20 opacity-20" style={{ animationDelay: '2s' }} />

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-purple-600 rounded-xl flex items-center justify-center shadow-gradient">
            <Vote className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold bg-gradient-to-r from-brand-700 to-purple-700 bg-clip-text text-transparent">VoteForge</span>
        </div>

        <div className="card-3d p-8 bg-white border border-surface-200">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Voter Login</h2>
          <p className="text-slate-500 text-sm mb-6">
            {step === 'email'
              ? 'Enter your email to receive a login code'
              : `Enter the code sent to ${email}`}
          </p>

          {step === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Your Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-11"
                    placeholder="you@college.edu"
                    required
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-gradient w-full">
                {loading ? 'Sending...' : 'Send Login Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="input-field text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="00000000"
                  required
                  maxLength={8}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-gradient w-full">
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm transition-colors mx-auto"
              >
                <ArrowLeft className="w-4 h-4" />
                Change email
              </button>
            </form>
          )}
        </div>

        <div className="mt-4 text-center">
          <a href="/auth" className="text-slate-400 hover:text-slate-600 text-sm transition-colors">
            Admin? Login here
          </a>
        </div>
      </div>
    </div>
  );
}
