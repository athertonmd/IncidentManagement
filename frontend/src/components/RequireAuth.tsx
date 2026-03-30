import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { tokens } = useAuth();
  if (!tokens) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
