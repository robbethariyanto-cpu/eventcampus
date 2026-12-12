import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { AppShell } from './components/AppShell';
import { FloatingAIChat } from './components/FloatingAIChat';
import { Skeleton } from './components/ui/Card';
import { useAuthStore } from './stores/useAuthStore';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { ProposalPage } from './pages/ProposalPage';
import { KalenderPage } from './pages/KalenderPage';
import { EvaluasiPage } from './pages/EvaluasiPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ReminderCenterPage } from './pages/ReminderCenterPage';
import { SettingsPage } from './pages/SettingsPage';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center font-display font-bold">
            EC
          </div>
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-52" />
          </div>
        </div>
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function AppRoutes() {
  const { authReady, firebaseUser, loadingAuth, initAuth } = useAuthStore();

  useEffect(() => {
    const unsubscribe = initAuth();
    return unsubscribe;
  }, [initAuth]);

  if (!authReady || (firebaseUser && loadingAuth)) {
    return <AuthLoadingScreen />;
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/proposal" element={<ProposalPage />} />
        <Route path="/kalender" element={<KalenderPage />} />
        <Route path="/evaluasi" element={<EvaluasiPage />} />
        <Route path="/ai-asisten" element={<AIAssistantPage />} />
        <Route path="/pengingat" element={<ReminderCenterPage />} />
        <Route path="/pengaturan" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <FloatingAIChat />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
