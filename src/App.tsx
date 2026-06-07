import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/AuthProvider';
import { useAuth } from './hooks/useAuth';
import { ToastProvider } from './components/common/Toast';
import AdminLayout from './components/admin/AdminLayout';
import VoterLayout from './components/voter/VoterLayout';
import AuthLayout from './components/auth/AuthLayout';
import LandingPage from './pages/LandingPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import ElectionList from './pages/admin/ElectionList';
import ElectionCreate from './pages/admin/ElectionCreate';
import ElectionEdit from './pages/admin/ElectionEdit';
import CandidateManager from './pages/admin/CandidateManager';
import VoterManager from './pages/admin/VoterManager';
import PageBuilder from './pages/admin/PageBuilder';
import ElectionResults from './pages/admin/ElectionResults';
import BlockchainViewer from './pages/admin/BlockchainViewer';
import VoterLogin from './pages/auth/VoterLogin';
import VoterElectionView from './pages/voter/VoterElectionView';
import VoterElectionList from './pages/voter/VoterElectionList';

function ProtectedRoute({ children, role }: { children: React.ReactNode; role: 'admin' | 'voter' }) {
  const { user, role: userRole, loading } = useAuth();
  console.log('[ProtectedRoute] Check:', { path: window.location.pathname, role, user: user?.email, userRole, loading });
  if (loading) {
    console.log('[ProtectedRoute] Rendering LoadingScreen');
    return <LoadingScreen />;
  }
  if (!user) {
    console.log('[ProtectedRoute] No user found. Redirecting to /auth');
    return <Navigate to="/auth" replace />;
  }
  if (userRole !== role) {
    console.log(`[ProtectedRoute] Role mismatch: userRole=${userRole}, expected=${role}. Redirecting to /`);
    return <Navigate to="/" replace />;
  }
  console.log('[ProtectedRoute] Access granted, rendering component');
  return <>{children}</>;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-surface-100 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-sm">Loading...</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthLayout />} />
      <Route path="/voter/login" element={<VoterLogin />} />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="elections" element={<ElectionList />} />
        <Route path="elections/new" element={<ElectionCreate />} />
        <Route path="elections/:id" element={<ElectionEdit />} />
        <Route path="elections/:id/candidates" element={<CandidateManager />} />
        <Route path="elections/:id/voters" element={<VoterManager />} />
        <Route path="elections/:id/builder" element={<PageBuilder />} />
        <Route path="elections/:id/results" element={<ElectionResults />} />
        <Route path="elections/:id/blockchain" element={<BlockchainViewer />} />
      </Route>

      {/* Voter Routes */}
      <Route
        path="/voter"
        element={
          <ProtectedRoute role="voter">
            <VoterLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<VoterElectionList />} />
        <Route path="election/:id" element={<VoterElectionView />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
