import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import { Loader2 } from 'lucide-react';

// Initialize React Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Prevent aggressive re-fetches during real-time updates
      retry: 1,
    },
  },
});

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  // Show premium loading splash while checking credentials
  if (loading) {
    return (
      <div className="min-h-screen bg-darkBg text-slate-100 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-indigoBrand" />
        <span className="ml-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Loading Session...</span>
      </div>
    );
  }

  // Auth Gate
  return user ? <Dashboard /> : <AuthPage />;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
