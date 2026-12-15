import { useState } from 'react';
import {
  BookOpen, Code, Palette, UtensilsCrossed, Camera,
  Trophy, Heart, Music, Sparkles,
} from 'lucide-react';

export const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const ORDER_STATUS_META = {
  pending: {
    label: 'Pending',
    color: '#4B5563',
    bg: '#F3F4F6',
    border: '#E5E7EB',
    dot: '#9CA3AF',
  },
  pending_negotiation: {
    label: 'Price Quote',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FDE68A',
    dot: '#F59E0B',
  },
  inProgress: {
    label: 'In Progress',
    color: '#4338CA',
    bg: '#EEF2FF',
    border: '#C7D2FE',
    dot: '#4F46E5',
  },
  delivered: {
    label: 'Delivered',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FDE68A',
    dot: '#F59E0B',
  },
  completed: {
    label: 'Completed',
    color: '#047857',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    dot: '#10B981',
  },
  disputed: {
    label: 'Disputed',
    color: '#B91C1C',
    bg: '#FEF2F2',
    border: '#FECACA',
    dot: '#EF4444',
  },
  cancelled: {
    label: 'Cancelled',
    color: '#6B7280',
    bg: '#F3F4F6',
    border: '#E5E7EB',
    dot: '#9CA3AF',
  },
};

export const CATEGORY_META = {
  'Study Helper':    { icon: BookOpen,        bar: '#111827' },
  'Tech & Coding':   { icon: Code,            bar: '#4F46E5' },
  'Art & Design':    { icon: Palette,         bar: '#374151' },
  'Food Friendship': { icon: UtensilsCrossed, bar: '#059669' },
  'Photography':     { icon: Camera,          bar: '#6B7280' },
  'Playground':      { icon: Trophy,          bar: '#D97706' },
  'SendiYou':        { icon: Heart,           bar: '#111827' },
  'Other Talents':   { icon: Music,           bar: '#4B5563' },
};

const BADGE_TONES = {
  green:   { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  indigo:  { bg: '#EEF2FF', color: '#4338CA', border: '#C7D2FE' },
  amber:   { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  red:     { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' },
  neutral: { bg: '#F3F4F6', color: '#4B5563', border: '#E5E7EB' },
};

export const SURFACE_CARD_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '16px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
};

export function formatINR(amount = 0) {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

export function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
}

/* ── Peer Avatar (Student Face or Crisp Ink Monogram) ─────────── */
export function PeerAvatar({ userObj, fallbackName = 'Student', size = 36 }) {
  const url = userObj?.avatar?.url || userObj?.avatarUrl || '';
  const name = userObj?.name || fallbackName;

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '1px solid #E5E7EB',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: '#111827',
        color: '#FFFFFF',
        fontFamily: FONT_STACK,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {getInitials(name)}
    </div>
  );
}

/* ── Semantic Status Pill (Sentence Case — Zero Screaming Caps) ─ */
export function StatusPill({ status }) {
  const meta = ORDER_STATUS_META[status] || ORDER_STATUS_META.pending;
  return (
    <span
      style={{
        fontFamily: FONT_STACK,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 600,
        lineHeight: 1.2,
        backgroundColor: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: meta.dot,
          flexShrink: 0,
        }}
      />
      {meta.label}
    </span>
  );
}

/* ── KPI Stat Card (90/10 Rule + Tabular Numbers) ─────────────── */
export function StatCard({
  id,
  label,
  value,
  subtext,
  badgeText,
  badgeTone = 'neutral',
  icon: Icon,
}) {
  const tone = BADGE_TONES[badgeTone] || BADGE_TONES.neutral;

  return (
    <div
      id={id}
      style={{
        ...SURFACE_CARD_STYLE,
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'border-color 0.2s ease, transform 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
        <span
          style={{
            fontFamily: FONT_STACK,
            fontSize: '13.5px',
            fontWeight: 500,
            color: '#6B7280',
            lineHeight: 1.3,
          }}
        >
          {label}
        </span>
        {Icon && (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '9px',
              backgroundColor: '#FAFAFA',
              border: '1px solid #E5E7EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#111827',
              flexShrink: 0,
            }}
          >
            <Icon style={{ width: 15, height: 15 }} />
          </div>
        )}
      </div>

      <div
        style={{
          fontFamily: FONT_STACK,
          fontSize: '28px',
          fontWeight: 700,
          color: '#111827',
          letterSpacing: '-0.03em',
          lineHeight: 1.15,
          fontVariantNumeric: 'tabular-nums',
          marginBottom: '12px',
        }}
      >
        {value}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {badgeText && (
          <span
            style={{
              fontFamily: FONT_STACK,
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: '999px',
              backgroundColor: tone.bg,
              color: tone.color,
              border: `1px solid ${tone.border}`,
              lineHeight: 1.2,
            }}
          >
            {badgeText}
          </span>
        )}
        {subtext && (
          <span
            style={{
              fontFamily: FONT_STACK,
              fontSize: '12.5px',
              fontWeight: 400,
              color: '#6B7280',
              lineHeight: 1.3,
            }}
          >
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── Time Range Segmented Pills ───────────────────────────────── */
export function TimeRangePills({ value, onChange }) {
  const options = [
    { key: '7d', label: '7 days' },
    { key: '30d', label: '30 days' },
    { key: 'all', label: 'All time' },
  ];

  return (
    <div
      role="group"
      aria-label="Time range"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        padding: '3px',
        borderRadius: '999px',
        border: '1px solid #E5E7EB',
      }}
    >
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            style={{
              fontFamily: FONT_STACK,
              fontSize: '12.5px',
              fontWeight: active ? 600 : 500,
              padding: '5px 12px',
              borderRadius: '999px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: active ? '#FFFFFF' : 'transparent',
              color: active ? '#111827' : '#6B7280',
              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Real Date-Bucketed SVG Area Chart (Zero Fake Data) ───────── */
export function RealAreaChart({
  buckets = [],
  accentColor = '#059669',
  height = 152,
  emptyTitle = 'No completed earnings in this period yet',
  emptySubtitle = 'Completed client orders and Playground wins appear here automatically.',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const total = buckets.reduce((s, b) => s + (b.amount || 0), 0);

  if (!buckets.length || total === 0) {
    return (
      <div
        style={{
          height,
          borderRadius: '12px',
          backgroundColor: '#FAFAFA',
          border: '1px dashed #E5E7EB',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          textAlign: 'center',
        }}
      >
        <Sparkles style={{ width: 20, height: 20, color: '#9CA3AF', marginBottom: '8px' }} />
        <div style={{ fontFamily: FONT_STACK, fontSize: '13.5px', fontWeight: 600, color: '#374151', marginBottom: '3px' }}>
          {emptyTitle}
        </div>
        <div style={{ fontFamily: FONT_STACK, fontSize: '12.5px', color: '#6B7280', maxWidth: '320px' }}>
          {emptySubtitle}
        </div>
      </div>
    );
  }

  const w = 520;
  const h = height;
  const padX = 18;
  const padTop = 22;
  const padBottom = 26;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBottom;
  const maxVal = Math.max(...buckets.map((b) => b.amount), 1);

  const coords = buckets.map((b, idx) => {
    const x = buckets.length === 1 ? w / 2 : padX + (idx / (buckets.length - 1)) * plotW;
    const y = padTop + plotH - (b.amount / maxVal) * plotH;
    return { x, y, ...b };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints = `${coords[0].x},${padTop + plotH} ${polylinePoints} ${coords[coords.length - 1].x},${padTop + plotH}`;
  const gradId = `cosen-area-${accentColor.replace('#', '')}`;
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  return (
    <div style={{ position: 'relative' }}>
      {activePoint && (
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: '6px',
            fontFamily: FONT_STACK,
          }}
        >
          <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>
            {activePoint.label}
          </span>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#111827',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatINR(activePoint.amount)}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: '100%', height, overflow: 'visible', display: 'block' }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.20" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal guide lines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const gy = padTop + plotH * ratio;
          return (
            <line
              key={idx}
              x1={padX}
              y1={gy}
              x2={w - padX}
              y2={gy}
              stroke="#F3F4F6"
              strokeWidth="1"
            />
          );
        })}

        <polygon points={areaPoints} fill={`url(#${gradId})`} />
        <polyline
          points={polylinePoints}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c, idx) => {
          const isHovered = hoverIdx === idx;
          const showLabel =
            buckets.length <= 7 ||
            idx === 0 ||
            idx === buckets.length - 1 ||
            idx === Math.floor(buckets.length / 2);

          return (
            <g key={idx}>
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 5 : 3.5}
                fill="#FFFFFF"
                stroke={accentColor}
                strokeWidth={isHovered ? 2.5 : 2}
              />
              {/* Invisible wide hit target for smooth hover */}
              <rect
                x={c.x - plotW / Math.max(buckets.length, 2) / 2}
                y={0}
                width={plotW / Math.max(buckets.length, 2)}
                height={h}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoverIdx(idx)}
              />
              {showLabel && (
                <text
                  x={c.x}
                  y={h - 4}
                  textAnchor="middle"
                  fill="#9CA3AF"
                  fontSize="10.5"
                  fontFamily={FONT_STACK}
                >
                  {c.shortLabel || c.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ── Build Real Time Buckets From Orders ──────────────────────── */
export function buildOrderAmountBuckets(orders = [], timeRange = '30d', getAmountFn) {
  const now = new Date();
  const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (timeRange === '7d') {
    const buckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      return {
        start: d,
        end: next,
        label: `${dayShort[d.getDay()]}, ${d.getDate()} ${monthShort[d.getMonth()]}`,
        shortLabel: dayShort[d.getDay()],
        amount: 0,
      };
    });

    orders.forEach((o) => {
      const dt = new Date(o.completedAt || o.createdAt);
      const b = buckets.find((bk) => dt >= bk.start && dt < bk.end);
      if (b) b.amount += getAmountFn(o);
    });
    return buckets;
  }

  if (timeRange === '30d') {
    const buckets = Array.from({ length: 6 }, (_, i) => {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - (5 - i) * 5);
      const start = new Date(end);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 4);
      return {
        start,
        end,
        label: `${start.getDate()} ${monthShort[start.getMonth()]} – ${end.getDate()} ${monthShort[end.getMonth()]}`,
        shortLabel: `${end.getDate()} ${monthShort[end.getMonth()]}`,
        amount: 0,
      };
    });

    orders.forEach((o) => {
      const dt = new Date(o.completedAt || o.createdAt);
      const b = buckets.find((bk) => dt >= bk.start && dt <= bk.end);
      if (b) b.amount += getAmountFn(o);
    });
    return buckets;
  }

  // 'all' -> last 6 months
  const buckets = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    return {
      start: d,
      end: next,
      label: `${monthShort[d.getMonth()]} ${d.getFullYear()}`,
      shortLabel: monthShort[d.getMonth()],
      amount: 0,
    };
  });

  orders.forEach((o) => {
    const dt = new Date(o.completedAt || o.createdAt);
    const b = buckets.find((bk) => dt >= bk.start && dt < bk.end);
    if (b) b.amount += getAmountFn(o);
  });
  return buckets;
}

/* ── Shimmer Skeleton Matching DESIGN.md v2.0 ─────────────────── */
export function DashboardSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ ...SURFACE_CARD_STYLE, padding: '20px' }}>
            <div className="skeleton-pulse h-3.5 w-24 mb-4 rounded" />
            <div className="skeleton-pulse h-8 w-28 mb-4 rounded" />
            <div className="skeleton-pulse h-5 w-32 rounded-full" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[0, 1].map((i) => (
          <div key={i} style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
            <div className="skeleton-pulse h-5 w-40 mb-5 rounded" />
            <div className="skeleton-pulse w-full rounded-xl" style={{ height: 152 }} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2" style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
          <div className="skeleton-pulse h-5 w-36 mb-6 rounded" />
          {[0, 1, 2, 3].map((r) => (
            <div
              key={r}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 0',
                borderBottom: r < 3 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="skeleton-pulse w-9 h-9 rounded-full" />
                <div>
                  <div className="skeleton-pulse h-3.5 w-40 mb-2 rounded" />
                  <div className="skeleton-pulse h-3 w-24 rounded" />
                </div>
              </div>
              <div className="skeleton-pulse h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
        <div style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
          <div className="skeleton-pulse h-5 w-32 mb-5 rounded" />
          {[0, 1, 2, 3].map((r) => (
            <div key={r} className="skeleton-pulse h-12 w-full mb-3 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
