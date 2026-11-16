import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { Landing } from './pages/Landing';
import { MapPage } from './pages/MapPage';
import { MyIssues } from './pages/MyIssues';
import { Updates } from './pages/Updates';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { IssueDetails } from './pages/IssueDetails';
import { roleGuard, RouteArea } from './utils/roleGuard';
import { GovernmentLayout } from './components/layout/GovernmentLayout';
import { GovernmentLogin } from './pages/government/GovernmentLogin';
import { GovernmentDashboard } from './pages/government/GovernmentDashboard';
import { GovernmentIssueDetails } from './pages/government/GovernmentIssueDetails';
import { Loader2 } from 'lucide-react';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '102938475610-samplegoogleclientid.apps.googleusercontent.com';

const RouteGate: React.FC<{ children: React.ReactNode; area: RouteArea }> = ({ children, area }) => {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  const decision = roleGuard({ loading: isLoading, authenticated: isAuthenticated, role, area, path: location.pathname + location.search, search: location.search });
  if (decision.kind === 'loading') {
    // Login forms can remain mounted while restoring auth; redirects wait for restoration.
    if (area === 'citizen-login' || area === 'government-login') return <>{children}</>;
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#5D866C] text-white flex items-center justify-center shadow-lg">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-[#6B6B65]">Loading Civic Sense Platform...</p>
      </div>
    );
  }

  return decision.kind === 'allow' ? <>{children}</> : <Navigate to={decision.to} replace />;
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => <RouteGate area="citizen">{children}</RouteGate>;
const AuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => <RouteGate area="citizen-login">{children}</RouteGate>;

export const App: React.FC = () => {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<RouteGate area="landing"><Landing /></RouteGate>} />
            <Route path="/government/login" element={<RouteGate area="government-login"><GovernmentLogin /></RouteGate>} />
            <Route path="/government/dashboard" element={<RouteGate area="government"><GovernmentLayout><GovernmentDashboard /></GovernmentLayout></RouteGate>} />
            <Route path="/government/issues/:id" element={<RouteGate area="government"><GovernmentLayout><GovernmentIssueDetails /></GovernmentLayout></RouteGate>} />
            <Route
              path="/login"
              element={
                <AuthRoute>
                  <Login />
                </AuthRoute>
              }
            />

            {/* Protected Routes with MainLayout */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/map"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <MapPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-issues"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <MyIssues />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/updates"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Updates />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Profile />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Settings />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/issue/:id"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <IssueDetails />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
};

export default App;
