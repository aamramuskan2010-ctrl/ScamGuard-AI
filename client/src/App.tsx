import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LocaleProvider } from './context/LocaleContext';
import { ConfigProvider } from './context/ConfigContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { RequireAuth } from './components/RequireAuth';
import { LandingPage } from './pages/LandingPage';

// Route-level code splitting keeps the first paint small: the landing page stays
// eager, every scanner/report screen is fetched only when it is opened. Shared
// dependencies (React, charts, icons) are split into common chunks by Vite.
const LoginPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const MessageScannerPage = lazy(() =>
  import('./pages/scanners/MessageScannerPage').then((m) => ({ default: m.MessageScannerPage })),
);
const UrlScannerPage = lazy(() => import('./pages/scanners/UrlScannerPage').then((m) => ({ default: m.UrlScannerPage })));
const EmailScannerPage = lazy(() =>
  import('./pages/scanners/EmailScannerPage').then((m) => ({ default: m.EmailScannerPage })),
);
const ScreenshotScannerPage = lazy(() =>
  import('./pages/scanners/ScreenshotScannerPage').then((m) => ({ default: m.ScreenshotScannerPage })),
);
const OfferScannerPage = lazy(() =>
  import('./pages/scanners/OfferScannerPage').then((m) => ({ default: m.OfferScannerPage })),
);
const AssistantPage = lazy(() => import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const ReportDetailPage = lazy(() => import('./pages/ReportDetailPage').then((m) => ({ default: m.ReportDetailPage })));
const AwarenessPage = lazy(() => import('./pages/AwarenessPage').then((m) => ({ default: m.AwarenessPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-slate-300">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-slate-100" aria-hidden="true" />
        <span className="text-sm">Loading page…</span>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <LocaleProvider>
            <ConfigProvider>
              <ToastProvider>
                <ScrollToTop />
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/awareness" element={<AwarenessPage standalone />} />

                  <Route path="/app" element={<AppShell />}>
                    <Route
                      index
                      element={
                        <RequireAuth>
                          <DashboardPage />
                        </RequireAuth>
                      }
                    />
                    <Route path="scan/message" element={<MessageScannerPage />} />
                    <Route path="scan/url" element={<UrlScannerPage />} />
                    <Route path="scan/email" element={<EmailScannerPage />} />
                    <Route path="scan/screenshot" element={<ScreenshotScannerPage />} />
                    <Route path="scan/offer" element={<OfferScannerPage />} />
                    <Route path="assistant" element={<AssistantPage />} />
                    <Route path="awareness" element={<AwarenessPage />} />
                    <Route
                      path="reports"
                      element={
                        <RequireAuth>
                          <ReportsPage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="reports/:id"
                      element={
                        <RequireAuth>
                          <ReportDetailPage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="settings"
                      element={
                        <RequireAuth>
                          <SettingsPage />
                        </RequireAuth>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  <Route path="/dashboard" element={<Navigate to="/app" replace />} />
                  <Route path="/scanner" element={<Navigate to="/app/scan/message" replace />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </ToastProvider>
            </ConfigProvider>
          </LocaleProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
