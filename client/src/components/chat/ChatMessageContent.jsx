import { useState } from 'react';
import { Check, CheckCheck, Clock, AlertCircle, X, ZoomIn } from 'lucide-react';

export const CHAT_FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const IMG_TAG_REGEX = /^\[img:(https:\/\/[^\s[\]"'<>]+)\](?:\n([\s\S]*))?$/;

export function parseMessageContent(raw = '') {
  const str = String(raw || '');
  const match = str.match(IMG_TAG_REGEX);
  if (match) {
    return {
      imageUrl: match[1],
      text: (match[2] || '').trim(),
    };
  }
  return { imageUrl: null, text: str };
}

export function formatDayDivider(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export function DeliveryStatusIcon({ optimistic, failed, read }) {
  if (failed) {
    return <AlertCircle style={{ width: 12, height: 12, color: '#DC2626' }} />;
  }
  if (optimistic) {
    return <Clock style={{ width: 11, height: 11, color: '#9CA3AF' }} />;
  }
  if (read) {
    return (
      <span title="Seen" style={{ display: 'inline-flex', alignItems: 'center', color: '#059669' }}>
        <CheckCheck style={{ width: 13.5, height: 13.5 }} />
      </span>
    );
  }
  return (
    <span title="Sent" style={{ display: 'inline-flex', alignItems: 'center', color: '#9CA3AF' }}>
      <Check style={{ width: 13, height: 13 }} />
    </span>
  );
}

export function TypingDotsPill({ label = 'Typing' }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 14px',
        borderRadius: '16px',
        borderBottomLeftRadius: '4px',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        fontFamily: CHAT_FONT,
        fontSize: '12.5px',
        color: '#6B7280',
        boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
      }}
    >
      <span>{label}</span>
      <span style={{ display: 'inline-flex', gap: '3px', alignItems: 'center' }}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="animate-bounce"
            style={{
              width: 4.5,
              height: 4.5,
              borderRadius: '50%',
              backgroundColor: '#6B7280',
              animationDelay: `${i * 140}ms`,
            }}
          />
        ))}
      </span>
    </div>
  );
}

export default function ChatMessageContent({ content, isMine }) {
  const [zoomed, setZoomed] = useState(false);
  const { imageUrl, text } = parseMessageContent(content);

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: imageUrl && text ? '8px' : '0' }}>
        {imageUrl && (
          <div
            onClick={() => setZoomed(true)}
            style={{
              position: 'relative',
              borderRadius: '10px',
              overflow: 'hidden',
              cursor: 'zoom-in',
              maxWidth: '260px',
              border: isMine ? '1px solid rgba(255,255,255,0.14)' : '1px solid #E5E7EB',
            }}
          >
            <img
              src={imageUrl}
              alt="Chat attachment"
              style={{
                display: 'block',
                width: '100%',
                maxHeight: '240px',
                objectFit: 'cover',
              }}
            />
            <span
              style={{
                position: 'absolute',
                right: 6,
                bottom: 6,
                width: 24,
                height: 24,
                borderRadius: '6px',
                backgroundColor: 'rgba(17,24,39,0.62)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ZoomIn style={{ width: 13, height: 13 }} />
            </span>
          </div>
        )}

        {text && (
          <div
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: CHAT_FONT,
              fontSize: '14px',
              lineHeight: 1.5,
            }}
          >
            {text}
          </div>
        )}
      </div>

      {zoomed && imageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(9, 13, 22, 0.88)', backdropFilter: 'blur(6px)' }}
          onClick={() => setZoomed(false)}
        >
          <img
            src={imageUrl}
            alt="Full preview"
            style={{
              maxWidth: '92vw',
              maxHeight: '86vh',
              objectFit: 'contain',
              borderRadius: '14px',
            }}
          />
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Close preview"
            style={{
              position: 'absolute',
              top: 20,
              right: 20,
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>
      )}
    </>
  );
}
