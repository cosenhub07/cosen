import { useNavigate } from 'react-router-dom';
import { Mail, LogOut } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import ErrorState from '../../components/errors/ErrorState';

export default function AccountSuspended() {
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <ErrorState
      variant="suspended"
      primaryAction={{
        label: 'Submit an Appeal',
        to: '/contact',
        icon: Mail,
      }}
      secondaryAction={{
        label: 'Sign Out',
        onClick: handleSignOut,
        icon: LogOut,
      }}
      quickLinks={[
        { label: 'Terms of Service', to: '/terms' },
        { label: 'Privacy Policy', to: '/privacy' },
        { label: 'Refund Policy', to: '/refund' },
      ]}
    />
  );
}
