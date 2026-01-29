import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/useAuth';

// Pages
import AuthPage from '@/features/auth/AuthPage';
import Dashboard from '@/features/dashboard/Dashboard';
import AdminDashboard from '@/features/admin/AdminDashboard';
import ProfileForm from '@/features/profile/ProfileForm';
import ChatWidget from '@/features/chat/ChatWidget'; // Exposed as page for mobile
import { Loader2 } from 'lucide-react';

const queryClient = new QueryClient();

function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { session, profile, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary-600 w-8 h-8" /></div>;
  if (!session) return <Navigate to="/auth" replace />;
  if (adminOnly && profile?.role !== 'ADMIN') return <Navigate to="/" replace />;
  
  return <Outlet />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/profile" element={<div className="p-4 bg-slate-50 min-h-screen pt-10"><ProfileForm /></div>} />
            <Route path="/chat" element={<div className="p-4 bg-slate-50 min-h-screen"><ChatWidget /></div>} />
            <Route path="/photos" element={<div className="p-4"><h1>Galería (En construcción)</h1></div>} />
            <Route path="/songs" element={<div className="p-4"><h1>Canciones (En construcción)</h1></div>} />
          </Route>

          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}