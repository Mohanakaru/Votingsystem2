import { useNavigate } from 'react-router-dom';
import { Vote, Shield, Users, Layout, BarChart3, Link2, Sparkles, Zap } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    { icon: Shield, title: 'Blockchain Secured', desc: 'Every vote is cryptographically hashed and chained, making tampering impossible.', color: 'from-blue-500 to-indigo-600', bg: 'bg-blue-50', border: 'border-blue-100' },
    { icon: Users, title: 'Eligibility Controls', desc: 'Restrict voting by email domain, department, or upload an allowed voter list.', color: 'from-purple-500 to-pink-600', bg: 'bg-purple-50', border: 'border-purple-100' },
    { icon: Layout, title: 'Drag & Drop Builder', desc: 'Design beautiful election pages with a visual builder. No coding needed.', color: 'from-brand-500 to-purple-600', bg: 'bg-brand-50', border: 'border-brand-100' },
    { icon: BarChart3, title: 'Real-time Dashboard', desc: 'Monitor participation, vote counts, and results as they come in.', color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    { icon: Link2, title: 'Chain Validation', desc: 'Verify the entire blockchain to ensure no vote has been altered.', color: 'from-amber-500 to-orange-600', bg: 'bg-amber-50', border: 'border-amber-100' },
    { icon: Vote, title: 'One Vote Per Voter', desc: 'Guaranteed single-vote enforcement with secure identity verification.', color: 'from-pink-500 to-rose-600', bg: 'bg-pink-50', border: 'border-pink-100' },
  ];

  return (
    <div className="min-h-screen bg-surface-50 overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl border-b border-surface-200/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-brand-500 to-purple-600 rounded-xl flex items-center justify-center shadow-gradient">
              <Vote className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-brand-700 to-purple-700 bg-clip-text text-transparent">VoteForge</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/voter/login')} className="btn-secondary text-sm !px-4 !py-2">
              Voter Login
            </button>
            <button onClick={() => navigate('/auth')} className="btn-primary text-sm !px-4 !py-2">
              Admin Portal
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6 relative overflow-hidden">
        {/* 3D animated background orbs */}
        <div className="floating-orb w-[500px] h-[500px] bg-brand-300 -top-40 -left-40" />
        <div className="floating-orb w-[400px] h-[400px] bg-purple-300 top-20 right-0" style={{ animationDelay: '2s' }} />
        <div className="floating-orb w-[300px] h-[300px] bg-pink-200 bottom-0 left-1/3" style={{ animationDelay: '4s' }} />

        {/* Decorative shapes */}
        <div className="absolute top-32 right-20 w-24 h-24 border-2 border-brand-200 rounded-2xl rotate-12 animate-float opacity-50" />
        <div className="absolute top-60 left-16 w-16 h-16 border-2 border-purple-200 rounded-full animate-float-delayed opacity-50" />
        <div className="absolute bottom-20 right-40 w-12 h-12 bg-brand-100 rounded-xl rotate-45 animate-float-slow opacity-60" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-5 py-2 bg-white/80 backdrop-blur-xl border border-brand-200 rounded-full text-brand-600 text-sm font-medium mb-8 shadow-card animate-fade-in-up">
            <Sparkles className="w-4 h-4" />
            Blockchain-verified voting platform
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 leading-[1.05] mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Run Secure Online
            <br />
            <span className="bg-gradient-to-r from-brand-600 via-purple-600 to-accent-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient-shift">
              Elections
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-10 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            Create elections for your organization, college, or club in minutes.
            Blockchain-verified. Drag-and-drop builder. Zero coding required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <button onClick={() => navigate('/auth')} className="btn-gradient flex items-center gap-2 text-lg !px-8 !py-3.5">
              <Zap className="w-5 h-5" /> Get Started Free
            </button>
            <button onClick={() => navigate('/voter/login')} className="btn-secondary text-lg !px-8 !py-3.5">
              I'm a Voter
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Everything You Need for{' '}
              <span className="bg-gradient-to-r from-brand-600 to-purple-600 bg-clip-text text-transparent">Secure Elections</span>
            </h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              From creation to results, VoteForge handles every aspect of online voting.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className={`card-3d p-6 group ${f.border} hover:border-brand-200`}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className={`w-12 h-12 ${f.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 border ${f.border}`}>
                  <f.icon className={`w-6 h-6 bg-gradient-to-r ${f.color} bg-clip-text`} style={{ color: 'inherit', stroke: `url(#grad-${i})` }} />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 bg-gradient-to-b from-white to-surface-50 relative overflow-hidden">
        <div className="floating-orb w-[400px] h-[400px] bg-brand-100 -top-20 right-0 opacity-10" />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">How It Works</h2>
            <p className="text-slate-500">Three simple steps to run your election</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Create Election', desc: 'Set up your election with candidates, rules, and eligibility criteria.', gradient: 'from-brand-500 to-brand-600', bg: 'from-brand-50 to-brand-100' },
              { step: '2', title: 'Build Your Page', desc: 'Use the drag-and-drop builder to design a beautiful voter portal.', gradient: 'from-purple-500 to-purple-600', bg: 'from-purple-50 to-purple-100' },
              { step: '3', title: 'Collect Votes', desc: 'Voters authenticate, review candidates, and submit their blockchain-secured vote.', gradient: 'from-accent-500 to-accent-600', bg: 'from-pink-50 to-pink-100' },
            ].map((s, i) => (
              <div key={i} className="text-center group">
                <div className={`w-20 h-20 bg-gradient-to-br ${s.bg} rounded-2xl flex items-center justify-center mx-auto mb-5 border border-white shadow-card group-hover:shadow-card-hover group-hover:-translate-y-1 transition-all duration-300`}>
                  <span className={`text-3xl font-extrabold bg-gradient-to-r ${s.gradient} bg-clip-text text-transparent`}>{s.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{s.title}</h3>
                <p className="text-slate-500 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="bg-gradient-to-br from-brand-600 via-purple-600 to-accent-600 rounded-3xl p-12 text-center shadow-elevated relative overflow-hidden">
            <div className="floating-orb w-64 h-64 bg-white -top-20 -right-20 opacity-10" />
            <div className="floating-orb w-48 h-48 bg-white -bottom-10 -left-10 opacity-10" style={{ animationDelay: '3s' }} />
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 relative z-10">
              Ready to Run Your First Election?
            </h2>
            <p className="text-white/70 text-lg mb-8 relative z-10">
              Set up in minutes. Secure by design. Free to start.
            </p>
            <button onClick={() => navigate('/auth')} className="bg-white text-brand-700 hover:text-brand-800 font-semibold px-8 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 relative z-10">
              Create Your Election
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-300 py-8 px-6 bg-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Vote className="w-5 h-5 text-brand-500" />
            <span className="text-slate-500 text-sm font-medium">VoteForge</span>
          </div>
          <p className="text-slate-400 text-sm">Blockchain-verified online voting</p>
        </div>
      </footer>
    </div>
  );
}
