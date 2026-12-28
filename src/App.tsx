import React, { Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { HubProvider, useHub } from './context/HubContext';
import { Navbar } from './components/ui/Navbar';
import { CustomCursor } from './components/ui/CustomCursor';
import { EventModal } from './components/ui/EventModal';
import { ToastContainer } from './components/ui/ToastContainer';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';

const ExplorePage = lazy(() =>
  import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const EventDetailPage = lazy(() =>
  import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage }))
);
const InstructorProfilePage = lazy(() =>
  import('./pages/InstructorProfilePage').then((m) => ({
    default: m.InstructorProfilePage,
  }))
);
const ResidentDashboard = lazy(() =>
  import('./pages/ResidentDashboard').then((m) => ({
    default: m.ResidentDashboard,
  }))
);
const ProviderDashboard = lazy(() =>
  import('./pages/ProviderDashboard').then((m) => ({
    default: m.ProviderDashboard,
  }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./pages/auth/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const VerifyEmailPage = lazy(() =>
  import('./pages/auth/VerifyEmailPage').then((m) => ({
    default: m.VerifyEmailPage,
  }))
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const titleMap: Record<string, string> = {
      '/': 'Community EventHub — Learn, Create & Connect',
      '/explore': 'Explore Skills & Workshops — Community EventHub',
      '/login': 'Sign In — Community EventHub',
      '/signup': 'Create Account — Community EventHub',
      '/dashboard/resident': 'Resident Sanctuary — Community EventHub',
      '/dashboard/provider': 'Instructor Studio — Community EventHub',
      '/dashboard/admin': 'Society Operations — Community EventHub',
    };
    document.title = titleMap[pathname] || 'Community EventHub';
  }, [pathname]);
  return null;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const { prefersReducedMotion } = useHub();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#FFFFFF]">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#7047EB] border-t-transparent" />
            </div>
          }
        >
          <Routes location={location}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/instructors/:id" element={<InstructorProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route
              path="/dashboard/resident"
              element={
                <ProtectedRoute allowedRoles={['resident']}>
                  <ResidentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/provider"
              element={
                <ProtectedRoute allowedRoles={['provider']}>
                  <ProviderDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
};

export function App() {
  return (
    <HubProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="grain-overlay" aria-hidden="true" />
        <CustomCursor />
        <Navbar />
        <AnimatedRoutes />
        <EventModal />
        <ToastContainer />
      </BrowserRouter>
    </HubProvider>
  );
}

export default App;
