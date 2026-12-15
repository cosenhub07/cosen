import { useState } from 'react';
import {
  Check,
  Loader,
  PackageCheck,
  ShieldCheck,
  AlertTriangle,
  Star,
  Clock,
  X,
} from 'lucide-react';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const STEPS = [
  { id: 1, title: 'Placed', desc: 'Order & scope created' },
  { id: 2, title: 'In progress', desc: 'Seller is working' },
  { id: 3, title: 'Delivered', desc: 'Ready for review' },
  { id: 4, title: 'Completed', desc: 'Funds released' },
];

export default function OrderLifecycle({ order, isBuyer, onUpdateStatus, onReview }) {
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputing, setDisputing] = useState(false);

  const [deliveryNote, setDeliveryNote] = useState('');
  const [showDeliverModal, setShowDeliverModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const getStepLevel = () => {
    switch (order.status) {
      case 'pending':
      case 'pending_negotiation':
        return 1;
      case 'inProgress':
        return 2;
      case 'delivered':
        return 3;
      case 'completed':
        return 4;
      case 'disputed':
        return 3;
      default:
        return 1;
    }
  };

  const currentLevel = getStepLevel();
  const isCompletedOrder = order.status === 'completed';
  const isDisputedOrder = order.status === 'disputed';

  const handleDisputeSubmit = async (e) => {
    e.preventDefault();
    if (!disputeReason.trim()) return;
    setDisputing(true);
    await onUpdateStatus('dispute', { reason: disputeReason.trim() });
    setDisputing(false);
    setShowDisputeModal(false);
  };

  const handleDeliverSubmit = async (e) => {
    e.preventDefault();
    setActionLoading('deliver');
    await onUpdateStatus('deliver', deliveryNote.trim() ? { deliveryNote: deliveryNote.trim() } : null);
    setActionLoading(null);
    setShowDeliverModal(false);
  };

  const handleAction = async (actionStr) => {
    setActionLoading(actionStr);
    await onUpdateStatus(actionStr);
    setActionLoading(null);
  };

  const progressPct = ((currentLevel - 1) / (STEPS.length - 1)) * 100;

  return (
    <div
      style={{
        fontFamily: FONT_STACK,
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '16px',
        padding: '20px 24px',
        marginBottom: '20px',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
      }}
    >
      {/* Top Row: Title + Step Counter */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: '#111827',
              letterSpacing: '-0.01em',
            }}
          >
            Order progress
          </span>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '2px 9px',
              borderRadius: '999px',
              backgroundColor: isCompletedOrder
                ? '#ECFDF5'
                : isDisputedOrder
                ? '#FEF2F2'
                : '#F3F4F6',
              color: isCompletedOrder
                ? '#059669'
                : isDisputedOrder
                ? '#DC2626'
                : '#4B5563',
            }}
          >
            {isDisputedOrder ? 'Under review' : `Step ${currentLevel} of ${STEPS.length}`}
          </span>
        </div>

        {order.service?.deliveryDays && !isCompletedOrder && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', color: '#6B7280' }}>
            <Clock style={{ width: 13.5, height: 13.5 }} />
            Est. delivery: <strong style={{ color: '#111827', fontWeight: 600 }}>{order.service.deliveryDays}d</strong>
          </span>
        )}
      </div>

      {/* Horizontal Stepper */}
      <div style={{ position: 'relative', maxWidth: '820px', margin: '0 auto' }}>
        {/* Background Track */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '12.5%',
            right: '12.5%',
            top: '15px',
            height: '2px',
            backgroundColor: '#E5E7EB',
            zIndex: 0,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              backgroundColor: isDisputedOrder ? '#DC2626' : '#059669',
              transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', position: 'relative', zIndex: 1 }}>
          {STEPS.map((step) => {
            const isPast = step.id < currentLevel || isCompletedOrder;
            const isCurrent = step.id === currentLevel && !isCompletedOrder;
            const isDisputeStep = isDisputedOrder && step.id === 3;

            let circleBg = '#FFFFFF';
            let circleColor = '#9CA3AF';
            let circleBorder = '1.5px solid #D1D5DB';
            let circleRing = 'none';

            if (isDisputeStep) {
              circleBg = '#DC2626';
              circleColor = '#FFFFFF';
              circleBorder = '1.5px solid #DC2626';
              circleRing = '0 0 0 4px #FEF2F2';
            } else if (isPast) {
              circleBg = '#059669';
              circleColor = '#FFFFFF';
              circleBorder = '1.5px solid #059669';
            } else if (isCurrent) {
              circleBg = '#111827';
              circleColor = '#FFFFFF';
              circleBorder = '1.5px solid #111827';
              circleRing = '0 0 0 4px rgba(17, 24, 39, 0.08)';
            }

            return (
              <div
                key={step.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  padding: '0 4px',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: circleBg,
                    color: circleColor,
                    border: circleBorder,
                    boxShadow: circleRing,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    marginBottom: '8px',
                    transition: 'all 0.25s ease',
                  }}
                >
                  {isDisputeStep ? (
                    <AlertTriangle style={{ width: 15, height: 15 }} />
                  ) : isPast ? (
                    <Check style={{ width: 15, height: 15, strokeWidth: 2.5 }} />
                  ) : (
                    step.id
                  )}
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: isPast || isCurrent ? 600 : 500,
                    color: isDisputeStep ? '#DC2626' : isPast || isCurrent ? '#111827' : '#9CA3AF',
                    lineHeight: 1.25,
                  }}
                >
                  {isDisputeStep ? 'Disputed' : step.title}
                </div>
                <div
                  className="hidden sm:block"
                  style={{
                    fontSize: '11.5px',
                    color: '#6B7280',
                    marginTop: '2px',
                    lineHeight: 1.35,
                    maxWidth: '140px',
                  }}
                >
                  {step.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contextual Action / Next-Step Strip */}
      {(!isBuyer && order.status === 'inProgress') && (
        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid #F3F4F6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '13.5px', color: '#4B5563' }}>
            <strong style={{ color: '#111827', fontWeight: 600 }}>Ready to submit?</strong> Share files or links in chat, then mark this order as delivered.
          </div>
          <button
            type="button"
            onClick={() => setShowDeliverModal(true)}
            disabled={actionLoading === 'deliver'}
            style={{
              fontFamily: FONT_STACK,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              height: '40px',
              padding: '0 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: actionLoading === 'deliver' ? 'not-allowed' : 'pointer',
              opacity: actionLoading === 'deliver' ? 0.65 : 1,
            }}
          >
            {actionLoading === 'deliver' ? (
              <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
            ) : (
              <PackageCheck style={{ width: 16, height: 16 }} />
            )}
            Mark as Delivered
          </button>
        </div>
      )}

      {isBuyer && order.status === 'inProgress' && (
        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid #F3F4F6',
            fontSize: '13px',
            color: '#6B7280',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#10B981', flexShrink: 0 }} />
          Seller is actively working on your order. You&apos;ll be notified here as soon as they deliver.
        </div>
      )}

      {isBuyer && order.status === 'delivered' && (
        <div
          style={{
            marginTop: '20px',
            padding: '14px 16px',
            borderRadius: '12px',
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '13.5px', color: '#065F46' }}>
            <strong style={{ fontWeight: 600 }}>Work delivered!</strong> Review the submission in chat and accept to release funds.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowDisputeModal(true)}
              style={{
                fontFamily: FONT_STACK,
                height: '38px',
                padding: '0 14px',
                borderRadius: '10px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Raise a Dispute
            </button>
            <button
              type="button"
              onClick={() => handleAction('complete')}
              disabled={actionLoading === 'complete'}
              style={{
                fontFamily: FONT_STACK,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                height: '38px',
                padding: '0 16px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#059669',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                cursor: actionLoading === 'complete' ? 'not-allowed' : 'pointer',
                opacity: actionLoading === 'complete' ? 0.65 : 1,
              }}
            >
              {actionLoading === 'complete' ? (
                <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
              ) : (
                <ShieldCheck style={{ width: 16, height: 16 }} />
              )}
              Accept &amp; Release Escrow
            </button>
          </div>
        </div>
      )}

      {!isBuyer && order.status === 'delivered' && (
        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid #F3F4F6',
            fontSize: '13px',
            color: '#4B5563',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Check style={{ width: 15, height: 15, color: '#059669', flexShrink: 0 }} />
          Delivery submitted — waiting for the buyer to review and approve completion.
        </div>
      )}

      {isDisputedOrder && (
        <div
          style={{
            marginTop: '20px',
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <AlertTriangle style={{ width: 16, height: 16, color: '#DC2626', flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ fontWeight: 600 }}>Dispute under review.</strong> Cosen moderators are reviewing this order and escrow funds remain safely held.
            {order.disputeReason && (
              <div style={{ marginTop: '4px', fontSize: '12.5px', color: '#B91C1C' }}>
                Reason: &ldquo;{order.disputeReason}&rdquo;
              </div>
            )}
          </div>
        </div>
      )}

      {isBuyer && isCompletedOrder && !order.isReviewed && (
        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid #F3F4F6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '13.5px', color: '#4B5563' }}>
            Order complete! Help fellow students by rating your experience.
          </span>
          <button
            type="button"
            onClick={onReview}
            style={{
              fontFamily: FONT_STACK,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              height: '38px',
              padding: '0 16px',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Star style={{ width: 15, height: 15, color: '#F59E0B', fill: '#F59E0B' }} />
            Leave a Review
          </button>
        </div>
      )}

      {/* ── Deliver Work Modal ── */}
      {showDeliverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeliverModal(false)}
          />
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '20px',
              padding: '28px',
              width: '100%',
              maxWidth: '440px',
              fontFamily: FONT_STACK,
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.18)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <h2 style={{ fontFamily: FONT_STACK, fontSize: '19px', fontWeight: 700, color: '#111827', margin: 0 }}>
                Mark order as delivered
              </h2>
              <button
                type="button"
                onClick={() => setShowDeliverModal(false)}
                style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', padding: 4 }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 16px', lineHeight: 1.5 }}>
              Add an optional summary or link to your completed deliverables so the buyer can review and approve.
            </p>

            <form onSubmit={handleDeliverSubmit}>
              <textarea
                style={{
                  fontFamily: FONT_STACK,
                  width: '100%',
                  minHeight: '96px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #D1D5DB',
                  fontSize: '14px',
                  color: '#111827',
                  resize: 'none',
                  outline: 'none',
                  marginBottom: '18px',
                }}
                placeholder="e.g. Uploaded final logo files & brand guide link in chat…"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                autoFocus
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowDeliverModal(false)}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '42px',
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    color: '#374151',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'deliver'}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '42px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                  }}
                >
                  {actionLoading === 'deliver' ? (
                    <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                  ) : (
                    'Confirm Delivery'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Dispute Modal ── */}
      {showDisputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDisputeModal(false)}
          />
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '20px',
              padding: '28px',
              width: '100%',
              maxWidth: '440px',
              fontFamily: FONT_STACK,
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.18)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <h2 style={{ fontFamily: FONT_STACK, fontSize: '19px', fontWeight: 700, color: '#DC2626', margin: 0 }}>
                Raise a dispute
              </h2>
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', padding: 4 }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 16px', lineHeight: 1.5 }}>
              Describe what went wrong with the delivery. Escrow funds will remain frozen while Cosen moderators review both sides.
            </p>

            <form onSubmit={handleDisputeSubmit}>
              <textarea
                style={{
                  fontFamily: FONT_STACK,
                  width: '100%',
                  minHeight: '104px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #D1D5DB',
                  fontSize: '14px',
                  color: '#111827',
                  resize: 'none',
                  outline: 'none',
                  marginBottom: '18px',
                }}
                placeholder="Explain the issue clearly…"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                autoFocus
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(false)}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '42px',
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    color: '#374151',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={disputing || !disputeReason.trim()}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '42px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#DC2626',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: disputing || !disputeReason.trim() ? 'not-allowed' : 'pointer',
                    opacity: disputing || !disputeReason.trim() ? 0.55 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                  }}
                >
                  {disputing ? <Loader style={{ width: 15, height: 15 }} className="animate-spin" /> : 'Submit Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
