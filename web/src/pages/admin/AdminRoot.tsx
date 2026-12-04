import { Navigate, Outlet } from 'react-router-dom';
import { auth, useIsAuthenticated } from '../../lib/auth';
import { AdminLayout } from '../../components/Layout';

export function RequireAuth() {
  const authed = useIsAuthenticated();
  if (!authed) return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}

export function AdminShell() {
  return <AdminLayout onLogout={() => auth.clear()} />;
}
