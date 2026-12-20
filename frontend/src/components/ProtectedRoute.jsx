import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function FullPageLoader({ label = 'Loading PartFinder...' }) {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 px-4 py-16">
      <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <FullPageLoader label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <FullPageLoader label="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const dest = user?.role === 'supplier' ? '/requests/nearby' : '/requests/mine';
    return <Navigate to={dest} replace />;
  }

  return children;
}
