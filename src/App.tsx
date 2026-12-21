import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider, useData } from './contexts/DataContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthPage } from './pages/AuthPage';
import { CheckInPage } from './pages/CheckInPage';
import { FormCoachPage } from './pages/FormCoachPage';
import { HomePage } from './pages/HomePage';
import { JournalPage } from './pages/JournalPage';
import { MindPage } from './pages/MindPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProgressPage } from './pages/ProgressPage';
import { SessionPage } from './pages/SessionPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupportPage } from './pages/SupportPage';

function AppRoutes() {
  const { user, loading } = useAuth();
  const { profile, loadingData } = useData();

  if (loading || (user && loadingData)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-ink">
        <p className="font-display text-xl text-muted">Taking a quiet breath…</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (!profile?.onboardingComplete) {
    return (
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/check-in" element={<CheckInPage />} />
        <Route path="/form-coach" element={<FormCoachPage />} />
        <Route path="/session" element={<SessionPage />} />
        <Route path="/mind" element={<MindPage />} />
        <Route path="/journal" element={<JournalPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
