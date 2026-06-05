import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../common/Toast';
import { useNavigate } from 'react-router-dom';
import { Vote, Shield, Users, Eye, EyeOff } from 'lucide-react';

export default function AuthLayout() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await signIn(email, password);
        showToast('Welcome back!', 'success');
        navigate('/admin');
      } else {
        await signUp(email, password, fullName, organization);
        showToast('Account created! Please check your email to verify.', 'success');
        navigate('/admin');
      }
    } catch (err: any) {
      showToast(err.message || 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-100 flex">
      {/* Left panel - 3D gradient branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-brand-600 via-purple-600 to-accent-600">
        {/* Animated floating orbs */}
        <div className="floating-orb w-96 h-96 bg-white top-10 -left-20" style={{ animationDelay: '0s' }} />
        <div className="floating-orb w-80 h-80 bg-accent-300 bottom-10 right-10" style={{ animationDelay: '2s' }} />
        <div className="floating-orb w-64 h-64 bg-brand-300 top-1/2 left-1/3" style={{ animationDelay: '4s' }} />

        {/* Decorative shapes */}
        <div className="absolute top-20 right-20 w-32 h-32 border-2 border-white/20 rounded-2xl rotate-12 animate-float" />
        <div className="absolute bottom-32 left-20 w-20 h-20 border-2 border-white/15 rounded-full animate-float-delayed" />
        <div className="absolute top-1/2 right-1/4 w-16 h-16 bg-white/10 rounded-xl rotate-45 animate-float-slow" />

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
              { icon: Users, label: 'Eligibility Controls', sub: 'Domain & email-based voter verification' },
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

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center px-8 relative">
        {/* Subtle background shapes */}
        <div className="absolute top-10 right-10 w-40 h-40 bg-brand-100/40 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-60 h-60 bg-purple-100/30 rounded-full blur-3xl" />

        <div className="w-full max-w-md relative z-10">
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-purple-600 rounded-xl flex items-center justify-center shadow-gradient">
              <Vote className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-800">VoteForge</span>
          </div>

          <h2 className="text-3xl font-bold text-slate-800 mb-2">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-slate-500 mb-8">
            {isLogin ? 'Sign in to manage your elections' : 'Get started with VoteForge'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="animate-scale-in">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" placeholder="John Doe" required />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="admin@organization.com" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {!isLogin && (
              <div className="animate-scale-in">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Organization <span className="text-slate-400">(optional)</span>
                </label>
                <input type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} className="input-field" placeholder="Acme Inc." />
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-gradient w-full !rounded-xl">
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <button onClick={() => setIsLogin(!isLogin)} className="text-brand-600 hover:text-brand-700 text-sm font-medium transition-colors">
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
            <div>
              <a href="/voter/login" className="text-slate-400 hover:text-slate-600 text-sm transition-colors">
                Voter? Login here
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
