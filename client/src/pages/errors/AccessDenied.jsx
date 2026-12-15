import { LayoutDashboard, Home } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import BrandLogo from '../../components/BrandLogo';
import ErrorState from '../../components/errors/ErrorState';

export default function AccessDenied({
  showHeader = false,
  title,
  description,
}) {
  const { user } = useAuthStore();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FAFAFA' }}>
      {showHeader && (
        <header
          style={{
            height: '64px',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #E5E7EB',
          }}
        >
          <BrandLogo />
        </header>
      )}

      <ErrorState
        variant="403"
        withTopOffset={!showHeader}
        title={title}
        description={description}
        primaryAction={
          user
            ? { label: 'Go to Dashboard', to: '/dashboard', icon: LayoutDashboard }
            : { label: 'Back to Home', to: '/', icon: Home }
        }
        quickLinks={
          user
            ? [
                { label: 'Browse Services', to: '/browse' },
                { label: 'My Profile', to: '/profile' },
                { label: 'Contact Support', to: '/contact' },
              ]
            : [
                { label: 'Log in', to: '/login' },
                { label: 'Contact Support', to: '/contact' },
              ]
        }
      />
    </div>
  );
}
