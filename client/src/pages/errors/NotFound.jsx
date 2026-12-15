import { Compass, LayoutDashboard } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import ErrorState from '../../components/errors/ErrorState';

export default function NotFound({ isAdmin = false, theme = 'light' }) {
  const { user } = useAuthStore();

  if (isAdmin) {
    return (
      <ErrorState
        variant="404"
        theme="dark"
        fullScreen={false}
        withTopOffset={false}
        badge="404 · Admin route not found"
        title="This admin view doesn't exist."
        description="The admin section you're looking for wasn't found. Use the sidebar or jump back to the overview."
        primaryAction={{
          label: 'Admin Dashboard',
          to: '/admin/dashboard',
          icon: LayoutDashboard,
        }}
        quickLinks={[
          { label: 'Verifications', to: '/admin/verifications' },
          { label: 'Orders', to: '/admin/orders' },
          { label: 'Users', to: '/admin/users' },
          { label: 'Disputes', to: '/admin/disputes' },
        ]}
      />
    );
  }

  const quickLinks = user
    ? [
        { label: 'Browse Services', to: '/browse' },
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Messages', to: '/messages' },
        { label: 'Contact Support', to: '/contact' },
      ]
    : [
        { label: 'Home', to: '/' },
        { label: 'Log in', to: '/login' },
        { label: 'Sign up', to: '/signup' },
        { label: 'Contact Support', to: '/contact' },
      ];

  return (
    <ErrorState
      variant="404"
      theme={theme}
      showSearch={Boolean(user)}
      primaryAction={
        user
          ? { label: 'Explore Marketplace', to: '/browse', icon: Compass }
          : { label: 'Back to Home', to: '/', icon: Compass }
      }
      quickLinks={quickLinks}
    />
  );
}
