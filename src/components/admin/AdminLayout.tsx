import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Vote, LayoutDashboard, VoteIcon, LogOut, ChevronRight, User } from 'lucide-react';

export default function AdminLayout() {
  const { adminProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-surface-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-surface-300 flex flex-col fixed h-full shadow-card">
        <div className="px-6 h-16 flex items-center gap-2.5 border-b border-surface-200">
          <div className="w-9 h-9 bg-gradient-to-br from-brand-500 to-purple-600 rounded-xl flex items-center justify-center shadow-gradient">
            <Vote className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-brand-700 to-purple-700 bg-clip-text text-transparent">VoteForge</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavItem to="/admin" icon={LayoutDashboard} label="Dashboard" end />
          <NavItem to="/admin/elections" icon={VoteIcon} label="Elections" />
        </nav>

        <div className="px-3 py-4 border-t border-surface-200">
          <div className="flex items-center gap-3 px-3 mb-3">
            <div className="w-9 h-9 bg-gradient-to-br from-brand-100 to-purple-100 rounded-full flex items-center justify-center border border-brand-200">
              <User className="w-4 h-4 text-brand-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800 font-medium truncate">{adminProfile?.full_name || 'Admin'}</p>
              <p className="text-xs text-slate-400 truncate">{adminProfile?.organization || ''}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-64">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavItem({ to, icon: Icon, label, end = false }: { to: string; icon: any; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
          isActive
            ? 'bg-gradient-to-r from-brand-50 to-purple-50 text-brand-700 border border-brand-200 shadow-sm'
            : 'text-slate-500 hover:text-slate-700 hover:bg-surface-50'
        }`
      }
    >
      <Icon className="w-4 h-4" />
      <span className="flex-1">{label}</span>
      <ChevronRight className="w-3 h-3 opacity-40" />
    </NavLink>
  );
}
