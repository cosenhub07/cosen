import { Check, Trophy } from 'lucide-react';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const STEPS = [
  { id: 1, title: 'Match created', desc: 'Challenger entry paid' },
  { id: 2, title: 'Host matched', desc: 'Prize pool locked' },
  { id: 3, title: 'Result voting', desc: 'Both declare outcome' },
  { id: 4, title: 'Completed', desc: 'Winnings credited' },
];

export default function PlaygroundLifecycle({ order, isBuyer }) {
  const getStepLevel = () => {
    if (order.status === 'completed') return 4;
    if (order.status === 'inProgress') {
      const myVote = isBuyer ? order.buyerResult : order.sellerResult;
      const otherVote = isBuyer ? order.sellerResult : order.buyerResult;
      if (myVote || otherVote) return 3;
      return 2;
    }
    return 1;
  };

  const currentLevel = getStepLevel();
  const isCompleted = order.status === 'completed';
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
          <Trophy style={{ width: 16, height: 16, color: '#D97706' }} />
          <span style={{ fontSize: '14px', fontWeight: 700, color: '#111827', letterSpacing: '-0.01em' }}>
            Playground 1v1 match
          </span>
        </div>
        <span
          style={{
            fontSize: '12px',
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: '999px',
            backgroundColor: '#FFFBEB',
            border: '1px solid #FDE68A',
            color: '#B45309',
          }}
        >
          Prize pool · ₹{(2 * (order.price || 0)).toLocaleString('en-IN')}
        </span>
      </div>

      <div style={{ position: 'relative', maxWidth: '820px', margin: '0 auto' }}>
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
              backgroundColor: isCompleted ? '#059669' : '#D97706',
              transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', position: 'relative', zIndex: 1 }}>
          {STEPS.map((step) => {
            const isPast = step.id < currentLevel || isCompleted;
            const isCurrent = step.id === currentLevel && !isCompleted;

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
                    backgroundColor: isPast ? '#059669' : isCurrent ? '#D97706' : '#FFFFFF',
                    color: isPast || isCurrent ? '#FFFFFF' : '#9CA3AF',
                    border: isPast
                      ? '1.5px solid #059669'
                      : isCurrent
                      ? '1.5px solid #D97706'
                      : '1.5px solid #D1D5DB',
                    boxShadow: isCurrent ? '0 0 0 4px #FFFBEB' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    marginBottom: '8px',
                  }}
                >
                  {isPast ? <Check style={{ width: 15, height: 15, strokeWidth: 2.5 }} /> : step.id}
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: isPast || isCurrent ? 600 : 500,
                    color: isPast || isCurrent ? '#111827' : '#9CA3AF',
                    lineHeight: 1.25,
                  }}
                >
                  {step.title}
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
    </div>
  );
}
