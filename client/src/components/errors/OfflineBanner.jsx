import { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    let reconnectTimer = null;

    const handleOffline = () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      setJustReconnected(false);
      setIsOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setJustReconnected(true);
      reconnectTimer = setTimeout(() => {
        setJustReconnected(false);
      }, 3000);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, []);

  if (!isOffline && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9998,
        maxWidth: 'calc(100vw - 32px)',
        fontFamily: FONT_STACK,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          borderRadius: '999px',
          backgroundColor: justReconnected ? '#059669' : '#111827',
          color: '#FFFFFF',
          fontSize: '13px',
          fontWeight: 500,
          boxShadow: '0 10px 30px -6px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.1)',
          transition: 'background-color 0.25s ease',
          whiteSpace: 'nowrap',
        }}
      >
        {justReconnected ? (
          <>
            <Wifi style={{ width: 15, height: 15, flexShrink: 0 }} />
            <span>Back online! Campus connection restored.</span>
          </>
        ) : (
          <>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: '#F59E0B',
                flexShrink: 0,
              }}
            />
            <WifiOff style={{ width: 15, height: 15, color: '#FBBF24', flexShrink: 0 }} />
            <span>You&apos;re offline — waiting for Wi-Fi…</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                marginLeft: '4px',
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.2)',
                backgroundColor: 'rgba(255,255,255,0.1)',
                color: '#FFFFFF',
                fontFamily: FONT_STACK,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <RefreshCw style={{ width: 12, height: 12 }} /> Retry
            </button>
          </>
        )}
      </div>
    </div>
  );
}
