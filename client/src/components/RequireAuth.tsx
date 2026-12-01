import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../hooks';
import type { Role } from '../types';

// Guards a group of routes: logged-out users go to /login, non-admins away from /admin.
export default function RequireAuth({ role }: { role?: Role }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
