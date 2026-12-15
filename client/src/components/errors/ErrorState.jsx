import { useState } from 'react';
import { Link, useInRouterContext, useNavigate } from 'react-router-dom';
import {
  Compass,
  ShieldAlert,
  AlertOctagon,
  WifiOff,
  Ban,
  SearchX,
  ArrowLeft,
  RefreshCw,
  Search,
  ChevronRight,
} from 'lucide-react';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MONO_STACK = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace";

const VARIANT_CONFIG = {
  '404': {
    icon: Compass,
    badge: '404 · Page not found',
    title: 'Looks like this page skipped lecture.',
    description: "The link you followed doesn't exist or may have moved. Search the campus marketplace below or head back.",
    lightAccent: { fg: '#4F46E5', bg: '#EEF2FF', border: '#E0E7FF' },
    darkAccent:  { fg: '#818CF8', bg: 'rgba(99, 91, 255, 0.14)', border: 'rgba(129, 140, 248, 0.28)' },
  },
  'not-found-resource': {
    icon: SearchX,
    badge: '404 · Not found',
    title: 'This item is no longer available.',
    description: 'It may have been removed by the student or the link might be outdated.',
    lightAccent: { fg: '#4F46E5', bg: '#EEF2FF', border: '#E0E7FF' },
    darkAccent:  { fg: '#818CF8', bg: 'rgba(99, 91, 255, 0.14)', border: 'rgba(129, 140, 248, 0.28)' },
  },
  '403': {
    icon: ShieldAlert,
    badge: '403 · Restricted access',
    title: "You don't have access to this page.",
    description: 'This area is restricted to authorized participants or verified Cosen administrators.',
    lightAccent: { fg: '#D97706', bg: '#FFFBEB', border: '#FEF3C7' },
    darkAccent:  { fg: '#FBBF24', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(251, 191, 36, 0.28)' },
  },
  '500': {
    icon: AlertOctagon,
    badge: '500 · Application error',
    title: 'Something went wrong on our end.',
    description: 'Your account, orders, and escrow funds are completely safe. Try refreshing the page to continue.',
    lightAccent: { fg: '#DC2626', bg: '#FEF2F2', border: '#FEE2E2' },
    darkAccent:  { fg: '#F87171', bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(248, 113, 113, 0.28)' },
  },
  network: {
    icon: WifiOff,
    badge: '503 · Connection issue',
    title: "Couldn't reach the campus server.",
    description: 'Please check your internet or hostel Wi-Fi connection and try loading this page again.',
    lightAccent: { fg: '#D97706', bg: '#FFFBEB', border: '#FEF3C7' },
    darkAccent:  { fg: '#FBBF24', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(251, 191, 36, 0.28)' },
  },
  suspended: {
    icon: Ban,
    badge: 'Account suspended',
    title: 'Your campus account has been paused.',
    description: 'Your account was suspended for violating Cosen community guidelines. Any active escrow balances remain protected while under review.',
    lightAccent: { fg: '#DC2626', bg: '#FEF2F2', border: '#FEE2E2' },
    darkAccent:  { fg: '#F87171', bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(248, 113, 113, 0.28)' },
  },
};

function ActionButton({ action, isPrimary, isDark }) {
  const inRouter = useInRouterContext();
  if (!action) return null;

  const Icon = action.icon;
  const baseStyle = {
    fontFamily: FONT_STACK,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    height: '44px',
    padding: '0 20px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 600,
    textDecoration: 'none',
    cursor: action.disabled ? 'not-allowed' : 'pointer',
    opacity: action.disabled ? 0.65 : 1,
    transition: 'all 0.18s ease',
    flex: '1 1 auto',
    minWidth: '140px',
    ...(isPrimary
      ? isDark
        ? {
            backgroundColor: '#635BFF',
            color: '#FFFFFF',
            border: '1px solid #635BFF',
            boxShadow: '0 4px 14px rgba(99, 91, 255, 0.3)',
          }
        : {
            backgroundColor: '#111827',
            color: '#FFFFFF',
            border: '1px solid #111827',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
          }
      : isDark
      ? {
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          color: '#FFFFFF',
          border: '1px solid rgba(255, 255, 255, 0.14)',
        }
      : {
          backgroundColor: '#FFFFFF',
          color: '#111827',
          border: '1px solid #E5E7EB',
        }),
  };

  const content = (
    <>
      {Icon && <Icon style={{ width: 16, height: 16, flexShrink: 0 }} className={action.spin ? 'animate-spin' : ''} />}
      <span>{action.label}</span>
    </>
  );

  if (action.onClick) {
    return (
      <button type="button" onClick={action.onClick} disabled={action.disabled} style={baseStyle}>
        {content}
      </button>
    );
  }

  if (action.to && inRouter) {
    return (
      <Link to={action.to} style={baseStyle}>
        {content}
      </Link>
    );
  }

  return (
    <a href={action.to || action.href || '/'} style={baseStyle}>
      {content}
    </a>
  );
}

function SearchBox({ isDark }) {
  const [query, setQuery] = useState('');
  const inRouter = useInRouterContext();
  const navigate = inRouter ? useNavigate() : null;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    const target = q ? `/browse?search=${encodeURIComponent(q)}` : '/browse';
    if (navigate) {
      navigate(target);
    } else {
      window.location.href = target;
    }
  };

  return (
    <form onSubmit={handleSearch} style={{ width: '100%', marginBottom: '20px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          height: '44px',
          padding: '0 6px 0 14px',
          borderRadius: '12px',
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#FAFAFA',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid #D1D5DB',
        }}
      >
        <Search style={{ width: 16, height: 16, color: isDark ? 'rgba(255,255,255,0.45)' : '#6B7280', flexShrink: 0 }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search campus services (e.g. Python, Logo, Tiffin)…"
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontFamily: FONT_STACK,
            fontSize: '13.5px',
            color: isDark ? '#FFFFFF' : '#111827',
            minWidth: 0,
          }}
        />
        <button
          type="submit"
          style={{
            height: '32px',
            padding: '0 12px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: isDark ? '#635BFF' : '#111827',
            color: '#FFFFFF',
            fontFamily: FONT_STACK,
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            flexShrink: 0,
          }}
        >
          Search <ChevronRight style={{ width: 13, height: 13 }} />
        </button>
      </div>
    </form>
  );
}

export default function ErrorState({
  variant = '404',
  theme = 'light',
  badge,
  title,
  description,
  icon: CustomIcon,
  showSearch = false,
  onRetry,
  retryLabel = 'Try Again',
  primaryAction,
  secondaryAction,
  quickLinks,
  technicalDetails,
  fullScreen = true,
  withTopOffset = true,
}) {
  const [retrying, setRetrying] = useState(false);
  const inRouter = useInRouterContext();

  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG['404'];
  const isDark = theme === 'dark';
  const accent = isDark ? cfg.darkAccent : cfg.lightAccent;
  const IconComp = CustomIcon || cfg.icon;

  const handleRetry = async () => {
    if (!onRetry || retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  const resolvedPrimary = primaryAction || (onRetry
    ? {
        label: retrying ? 'Retrying…' : retryLabel,
        onClick: handleRetry,
        icon: RefreshCw,
        spin: retrying,
        disabled: retrying,
      }
    : {
        label: 'Explore Marketplace',
        to: '/browse',
      });

  const resolvedSecondary = secondaryAction !== undefined
    ? secondaryAction
    : {
        label: 'Go Back',
        onClick: handleGoBack,
        icon: ArrowLeft,
      };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: fullScreen ? '100vh' : 'calc(100vh - 80px)',
        width: '100%',
        backgroundColor: isDark ? '#0A0F1E' : '#FAFAFA',
        fontFamily: FONT_STACK,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: withTopOffset ? '96px 16px 48px' : '40px 16px',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural radial dot grid */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isDark
            ? 'radial-gradient(rgba(99, 91, 255, 0.18) 1px, transparent 1px)'
            : 'radial-gradient(rgba(17, 24, 39, 0.07) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'radial-gradient(ellipse 65% 60% at 50% 45%, #000 25%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 65% 60% at 50% 45%, #000 25%, transparent 80%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '480px',
          backgroundColor: isDark ? '#0D1426' : '#FFFFFF',
          border: isDark ? '1px solid rgba(99, 91, 255, 0.2)' : '1px solid #E5E7EB',
          borderRadius: '20px',
          padding: '40px 32px',
          textAlign: 'center',
          boxShadow: isDark
            ? '0 20px 50px -12px rgba(0, 0, 0, 0.55)'
            : '0 1px 2px rgba(0, 0, 0, 0.03), 0 12px 32px -8px rgba(17, 24, 39, 0.06)',
        }}
      >
        {/* Semantic Icon Halo */}
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            backgroundColor: accent.bg,
            border: `1px solid ${accent.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
          }}
        >
          <IconComp style={{ width: 26, height: 26, color: accent.fg }} />
        </div>

        {/* Monospace Technical Eyebrow Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: '999px',
            backgroundColor: accent.bg,
            border: `1px solid ${accent.border}`,
            color: accent.fg,
            fontFamily: MONO_STACK,
            fontSize: '12px',
            fontWeight: 500,
            marginBottom: '14px',
          }}
        >
          {badge || cfg.badge}
        </div>

        {/* Display Title */}
        <h1
          style={{
            fontFamily: FONT_STACK,
            fontSize: 'clamp(1.375rem, 2.5vw, 1.65rem)',
            fontWeight: 700,
            letterSpacing: '-0.025em',
            lineHeight: 1.22,
            color: isDark ? '#FFFFFF' : '#111827',
            margin: '0 0 10px',
          }}
        >
          {title || cfg.title}
        </h1>

        {/* Supporting Copy */}
        <p
          style={{
            fontFamily: FONT_STACK,
            fontSize: '14.5px',
            lineHeight: 1.6,
            color: isDark ? 'rgba(255, 255, 255, 0.62)' : '#6B7280',
            margin: '0 auto 24px',
            maxWidth: '390px',
          }}
        >
          {description || cfg.description}
        </p>

        {/* Optional Quick Search on 404 */}
        {showSearch && <SearchBox isDark={isDark} />}

        {/* Dev-only Technical Error Trace */}
        {import.meta.env.DEV && technicalDetails && (
          <details
            style={{
              textAlign: 'left',
              marginBottom: '20px',
              backgroundColor: isDark ? 'rgba(0,0,0,0.35)' : '#F9FAFB',
              border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #E5E7EB',
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '12px',
              fontFamily: MONO_STACK,
              color: isDark ? '#FCA5A5' : '#B91C1C',
            }}
          >
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: isDark ? '#E5E7EB' : '#374151' }}>
              Developer diagnostics
            </summary>
            <pre
              style={{
                marginTop: '8px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '140px',
                overflowY: 'auto',
                margin: '8px 0 0',
              }}
            >
              {technicalDetails}
            </pre>
          </details>
        )}

        {/* Dual Action Buttons */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            justifyContent: 'center',
          }}
        >
          {resolvedSecondary && <ActionButton action={resolvedSecondary} isPrimary={false} isDark={isDark} />}
          {resolvedPrimary && <ActionButton action={resolvedPrimary} isPrimary={true} isDark={isDark} />}
        </div>

        {/* Optional Quick Links Row */}
        {quickLinks && quickLinks.length > 0 && (
          <div
            style={{
              marginTop: '24px',
              paddingTop: '18px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #F3F4F6',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px 14px',
              fontSize: '12.5px',
              color: isDark ? 'rgba(255, 255, 255, 0.45)' : '#9CA3AF',
            }}
          >
            <span>Quick links:</span>
            {quickLinks.map((lnk) =>
              inRouter ? (
                <Link
                  key={lnk.to}
                  to={lnk.to}
                  style={{
                    color: isDark ? '#A5A1FF' : '#4B5563',
                    fontWeight: 500,
                    textDecoration: 'none',
                  }}
                >
                  {lnk.label}
                </Link>
              ) : (
                <a
                  key={lnk.to}
                  href={lnk.to}
                  style={{
                    color: isDark ? '#A5A1FF' : '#4B5563',
                    fontWeight: 500,
                    textDecoration: 'none',
                  }}
                >
                  {lnk.label}
                </a>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
