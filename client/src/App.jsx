import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import { LoadingState } from './components/StateViews';
import DashboardLayout from './layouts/DashboardLayout';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const InfrastructurePage = lazy(() => import('./pages/InfrastructurePage'));
const ServerDetailPage = lazy(() => import('./pages/ServerDetailPage'));
const DeploymentsPage = lazy(() => import('./pages/DeploymentsPage'));
const IncidentsPage = lazy(() => import('./pages/IncidentsPage'));
const LogsPage = lazy(() => import('./pages/LogsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingState message="Loading page..." />}>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Dashboard Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/" element={<OverviewPage />} />
                  <Route path="/infrastructure" element={<InfrastructurePage />} />
                  <Route path="/infrastructure/:id" element={<ServerDetailPage />} />
                  <Route path="/deployments" element={<DeploymentsPage />} />
                  <Route path="/incidents" element={<IncidentsPage />} />
                  <Route path="/logs" element={<LogsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
