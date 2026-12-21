import { Navigate, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/AuthContext.jsx';

// Sends people who aren't logged in to /login, and the wrong role to their own home.
export default function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}
