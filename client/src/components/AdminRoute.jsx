import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import AccessDenied from '../pages/errors/AccessDenied';

export default function AdminRoute({ children }) {
  const { user } = useAuthStore();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') {
    return (
      <AccessDenied
        showHeader
        title="Admin access required."
        description="This control panel is restricted to verified Cosen platform administrators."
      />
    );
  }

  return children;
}
