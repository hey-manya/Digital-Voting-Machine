import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { About } from './pages/About';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { VoterDashboard } from './pages/voter/Dashboard';
import { VotePage } from './pages/voter/VotePage';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { AdminDashboard } from './pages/admin/Dashboard';
import { ManageElections } from './pages/admin/ManageElections';
import { ManageCandidates } from './pages/admin/ManageCandidates';
import { Results } from './pages/Results';
import { Contact } from './pages/Contact';
import { LoadingSpinner } from './components/ui/LoadingSpinner';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={user ? <Navigate to={profile?.role === 'admin' ? '/admin' : '/dashboard'} /> : <Login />} />
        <Route path="register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="contact" element={<Contact />} />

        {/* Voter Routes */}
        <Route path="dashboard" element={
          <ProtectedRoute>
            {profile?.role === 'admin' ? <Navigate to="/admin" /> : <VoterDashboard />}
          </ProtectedRoute>
        } />
        <Route path="vote/:electionId" element={
          <ProtectedRoute>
            <VotePage />
          </ProtectedRoute>
        } />
        <Route path="results" element={<Results />} />
        <Route path="results/:electionId" element={<Results />} />

        {/* Profile & Settings */}
        <Route path="profile" element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        } />
        <Route path="settings" element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        } />

        {/* Admin Routes */}
        <Route path="admin" element={
          <ProtectedRoute adminOnly>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="admin/elections" element={
          <ProtectedRoute adminOnly>
            <ManageElections />
          </ProtectedRoute>
        } />
        <Route path="admin/candidates" element={
          <ProtectedRoute adminOnly>
            <ManageCandidates />
          </ProtectedRoute>
        } />
        <Route path="admin/candidates/:electionId" element={
          <ProtectedRoute adminOnly>
            <ManageCandidates />
          </ProtectedRoute>
        } />
        <Route path="admin/results/:electionId" element={
          <ProtectedRoute adminOnly>
            <Results adminView />
          </ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
