import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Star, CheckCircle2, MessageSquare, Send, Loader, CornerDownRight, AlertCircle,
} from 'lucide-react';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const formatRelativeDate = (iso) => {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ST';

export default function ReviewSection({
  mode = 'service', // 'service' | 'seller'
  targetId,
  sellerId,
  title = 'Student Reviews',
}) {
  const { user } = useAuthStore();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
  const [sort, setSort] = useState('recent');
  const [loading, setLoading] = useState(true);

  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    if (!targetId) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const endpoint =
          mode === 'seller'
            ? `/reviews/seller/${targetId}?sort=${sort}`
            : `/reviews/service/${targetId}?sort=${sort}`;
        const { data } = await api.get(endpoint);
        if (active && data?.success) {
          setReviews(data.reviews || []);
          setSummary(
            data.summary || { average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } }
          );
        }
      } catch {
        /* graceful fallback */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, targetId, sort]);

  const handleSubmitReply = async (reviewId) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setSubmittingReply(true);
    setReplyError('');
    try {
      const { data } = await api.patch(`/reviews/${reviewId}/reply`, { reply: trimmed });
      if (data?.success && data.review) {
        setReviews((prev) => prev.map((r) => (r._id === reviewId ? data.review : r)));
        setReplyingId(null);
        setReplyText('');
      }
    } catch (err) {
      setReplyError(err.response?.data?.message || 'Could not post reply right now.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const isCurrentUserSeller = (rev) =>
    Boolean(
      user &&
        (user._id === rev.sellerId ||
          user.id === rev.sellerId ||
          (sellerId && (user._id === sellerId || user.id === sellerId)))
    );

  return (
    <section style={{ fontFamily: FONT_STACK }}>
      {/* Header + Sort Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2
            style={{
              fontFamily: FONT_STACK,
              fontSize: '19px',
              fontWeight: 700,
              color: '#111827',
              letterSpacing: '-0.02em',
              margin: 0,
            }}
          >
            {title}
            {summary.total > 0 && (
              <span style={{ fontWeight: 500, color: '#6B7280', fontSize: '15px', marginLeft: '6px' }}>
                ({summary.total})
              </span>
            )}
          </h2>
        </div>

        {summary.total > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {[
              { id: 'recent', label: 'Most Recent' },
              { id: 'highest', label: 'Highest' },
              { id: 'lowest', label: 'Lowest' },
            ].map((opt) => {
              const active = sort === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSort(opt.id)}
                  style={{
                    fontFamily: FONT_STACK,
                    height: '30px',
                    padding: '0 11px',
                    borderRadius: '999px',
                    border: active ? '1px solid #111827' : '1px solid #E5E7EB',
                    backgroundColor: active ? '#111827' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#4B5563',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '14px',
            padding: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            color: '#6B7280',
            fontSize: '13.5px',
          }}
        >
          <Loader style={{ width: 16, height: 16 }} className="animate-spin" /> Loading student reviews…
        </div>
      ) : summary.total === 0 ? (
        /* Honest Empty State */
        <div
          style={{
            backgroundColor: '#FAFAFA',
            border: '1px dashed #D1D5DB',
            borderRadius: '14px',
            padding: '32px 20px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '11px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 10px',
              color: '#9CA3AF',
            }}
          >
            <Star style={{ width: 18, height: 18 }} />
          </div>
          <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
            No student reviews yet
          </div>
          <p style={{ fontSize: '13px', color: '#6B7280', margin: 0 }}>
            Verified reviews appear here once campus peers complete an order.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Rating Summary & 5★ -> 1★ Distribution Bars */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '14px',
              padding: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '20px',
              alignItems: 'center',
            }}
          >
            {/* Big Average Score */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  fontSize: '40px',
                  fontWeight: 700,
                  color: '#111827',
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                }}
              >
                {Number(summary.average).toFixed(1)}
              </div>
              <div>
                <div style={{ display: 'flex', gap: '3px', marginBottom: '5px' }}>
                  {[1, 2, 3, 4, 5].map((st) => (
                    <Star
                      key={st}
                      style={{
                        width: 15,
                        height: 15,
                        color: st <= Math.round(summary.average) ? '#F59E0B' : '#E5E7EB',
                        fill: st <= Math.round(summary.average) ? '#F59E0B' : '#F3F4F6',
                      }}
                    />
                  ))}
                </div>
                <div style={{ fontSize: '12.5px', color: '#6B7280', fontWeight: 500 }}>
                  Based on <strong style={{ color: '#111827' }}>{summary.total}</strong> verified{' '}
                  {summary.total === 1 ? 'order' : 'orders'}
                </div>
              </div>
            </div>

            {/* 5★ -> 1★ Breakdown Bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.distribution?.[star] || 0;
                const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
                return (
                  <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                    <span style={{ width: '26px', fontWeight: 600, color: '#374151', flexShrink: 0 }}>
                      {star} ★
                    </span>
                    <div
                      style={{
                        flex: 1,
                        height: '7px',
                        borderRadius: '999px',
                        backgroundColor: '#F3F4F6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          backgroundColor: count > 0 ? '#F59E0B' : 'transparent',
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                    <span
                      style={{
                        width: '28px',
                        textAlign: 'right',
                        color: '#6B7280',
                        fontVariantNumeric: 'tabular-nums',
                        flexShrink: 0,
                      }}
                    >
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Individual Review Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {reviews.map((rev) => {
              const reviewer = rev.reviewer || {};
              const canReply = isCurrentUserSeller(rev);
              const isEditingThisReply = replyingId === rev._id;

              return (
                <article
                  key={rev._id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '14px',
                    padding: '18px 20px',
                  }}
                >
                  {/* Top Row: Reviewer Info + Rating + Date */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {reviewer.avatar?.url ? (
                        <img
                          src={reviewer.avatar.url}
                          alt={reviewer.name}
                          style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(reviewer.name)}
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                            {reviewer.name || 'Campus Student'}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: '#047857',
                              backgroundColor: '#ECFDF5',
                              border: '1px solid #A7F3D0',
                              padding: '1.5px 7px',
                              borderRadius: '999px',
                            }}
                          >
                            <CheckCircle2 style={{ width: 11, height: 11 }} /> Verified Order
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '1px' }}>
                          {reviewer.department || 'Verified Student'}
                          {reviewer.yearOfStudy ? ` · ${reviewer.yearOfStudy}` : ''}
                          {rev.createdAt ? ` · ${formatRelativeDate(rev.createdAt)}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Stars Pill */}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '4px 9px',
                        borderRadius: '999px',
                        backgroundColor: '#FFFBEB',
                        border: '1px solid #FDE68A',
                      }}
                    >
                      {[1, 2, 3, 4, 5].map((st) => (
                        <Star
                          key={st}
                          style={{
                            width: 13,
                            height: 13,
                            color: st <= rev.rating ? '#F59E0B' : '#E5E7EB',
                            fill: st <= rev.rating ? '#F59E0B' : 'transparent',
                          }}
                        />
                      ))}
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#92400E', marginLeft: '3px' }}>
                        {Number(rev.rating).toFixed(1)}
                      </span>
                    </div>
                  </div>

                  {/* Service Context Pill (when shown on Seller Profile) */}
                  {mode === 'seller' && rev.service?.title && (
                    <div style={{ marginBottom: '9px' }}>
                      <Link
                        to={`/services/${rev.service._id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          fontWeight: 500,
                          color: '#4B5563',
                          backgroundColor: '#F3F4F6',
                          padding: '3px 9px',
                          borderRadius: '7px',
                          textDecoration: 'none',
                        }}
                      >
                        For: <strong style={{ color: '#111827' }}>{rev.service.title}</strong>
                      </Link>
                    </div>
                  )}

                  {/* Written Feedback */}
                  {rev.comment ? (
                    <p
                      style={{
                        fontSize: '14px',
                        color: '#374151',
                        lineHeight: 1.6,
                        margin: 0,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {rev.comment}
                    </p>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#9CA3AF', fontStyle: 'italic', margin: 0 }}>
                      Rated {rev.rating}★ without written feedback.
                    </p>
                  )}

                  {/* Seller Public Reply Display */}
                  {rev.sellerReply && !isEditingThisReply && (
                    <div
                      style={{
                        marginTop: '14px',
                        padding: '12px 14px',
                        borderRadius: '11px',
                        backgroundColor: '#FAFAFA',
                        border: '1px solid #E5E7EB',
                        borderLeft: '3px solid #111827',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '4px',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#111827',
                          }}
                        >
                          <CornerDownRight style={{ width: 13, height: 13, color: '#6B7280' }} />
                          Seller Response
                        </span>
                        {rev.sellerRepliedAt && (
                          <span style={{ fontSize: '11.5px', color: '#9CA3AF' }}>
                            {formatRelativeDate(rev.sellerRepliedAt)}
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '13.5px', color: '#4B5563', lineHeight: 1.5, margin: 0 }}>
                        {rev.sellerReply}
                      </p>
                    </div>
                  )}

                  {/* Seller Reply Action / Inline Editor */}
                  {canReply && !isEditingThisReply && (
                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(rev._id);
                          setReplyText(rev.sellerReply || '');
                          setReplyError('');
                        }}
                        style={{
                          fontFamily: FONT_STACK,
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: '#4B5563',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <MessageSquare style={{ width: 13, height: 13 }} />
                        {rev.sellerReply ? 'Edit response' : 'Reply publicly as seller'}
                      </button>
                    </div>
                  )}

                  {canReply && isEditingThisReply && (
                    <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #F3F4F6' }}>
                      <textarea
                        rows={2}
                        maxLength={500}
                        placeholder="Write a polite public response to this student's review…"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        style={{
                          fontFamily: FONT_STACK,
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid #D1D5DB',
                          fontSize: '13.5px',
                          color: '#111827',
                          outline: 'none',
                          resize: 'vertical',
                        }}
                      />
                      {replyError && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            marginTop: '6px',
                            fontSize: '12px',
                            color: '#DC2626',
                            fontWeight: 500,
                          }}
                        >
                          <AlertCircle style={{ width: 13, height: 13 }} /> {replyError}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingId(null);
                            setReplyError('');
                          }}
                          style={{
                            height: '34px',
                            padding: '0 12px',
                            borderRadius: '8px',
                            border: '1px solid #D1D5DB',
                            backgroundColor: '#FFFFFF',
                            color: '#4B5563',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={submittingReply || !replyText.trim()}
                          onClick={() => handleSubmitReply(rev._id)}
                          style={{
                            height: '34px',
                            padding: '0 14px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: submittingReply ? 'wait' : 'pointer',
                            opacity: submittingReply || !replyText.trim() ? 0.6 : 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          {submittingReply ? (
                            <Loader style={{ width: 13, height: 13 }} className="animate-spin" />
                          ) : (
                            <Send style={{ width: 12, height: 12 }} />
                          )}
                          Post Reply
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
