import { Component } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import ErrorState from './ErrorState';

function isChunkLoadError(error) {
  const msg = String(error?.message || '');
  return (
    error?.name === 'ChunkLoadError' ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Unable to preload CSS')
  );
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Cosen ErrorBoundary caught an error:', error, errorInfo);

    // Auto-recover once from stale deployment chunk mismatches
    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem('cosen_chunk_reload_ts') || 0);
        if (Date.now() - lastReload > 15000) {
          sessionStorage.setItem('cosen_chunk_reload_ts', String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { theme = 'light', standalone = false } = this.props;
    const details = this.state.error
      ? `${this.state.error.name || 'Error'}: ${this.state.error.message || 'Unknown error'}`
      : '';

    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: theme === 'dark' ? '#0A0F1E' : '#FAFAFA' }}>
        {standalone && (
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
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
                fontFamily: "'Inter', system-ui, sans-serif",
                fontWeight: 700,
                fontSize: '18px',
                color: '#111827',
              }}
            >
              <img src="/cosen_brand_logo.svg" alt="Cosen" style={{ width: 28, height: 28 }} />
              <span>Cosen</span>
            </a>
          </header>
        )}

        <ErrorState
          variant="500"
          theme={theme}
          withTopOffset={!standalone}
          technicalDetails={details}
          primaryAction={{
            label: 'Reload Page',
            onClick: this.handleReload,
            icon: RefreshCw,
          }}
          secondaryAction={{
            label: 'Back to Home',
            onClick: this.handleGoHome,
            icon: Home,
          }}
          quickLinks={[
            { label: 'Browse', to: '/browse' },
            { label: 'Dashboard', to: '/dashboard' },
            { label: 'Support', to: '/contact' },
          ]}
        />
      </div>
    );
  }
}
