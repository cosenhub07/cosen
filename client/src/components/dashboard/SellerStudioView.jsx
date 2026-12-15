import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, ShoppingBag, Layers, Star, Plus,
  ChevronRight, AlertCircle, Pencil, Trash2, Clock,
  ShieldCheck, MessageCircle, User, ExternalLink, CheckCircle2,
  PauseCircle, PlayCircle, Loader,
} from 'lucide-react';
import {
  FONT_STACK,
  SURFACE_CARD_STYLE,
  StatCard,
  StatusPill,
  PeerAvatar,
  RealAreaChart,
  buildOrderAmountBuckets,
  formatINR,
} from './DashboardPrimitives';

export default function SellerStudioView({
  user,
  isSellerVerified = false,
  sellerOrders = [],
  allOrdersInPeriod = [],
  myServices = [],
  myPayouts = [],
  timeRange = '30d',
  togglingId = null,
  onToggleServiceActive,
  onRequestDeleteService,
}) {
  const [workspaceTab, setWorkspaceTab] = useState('orders'); // 'orders' | 'services' | 'payouts'
  const userId = user?._id || user?.id;

  /* ── Real Seller Earnings Helper ────────────────────────────── */
  const getSellerEarningOnOrder = (o) => {
    if (o.status !== 'completed') return 0;
    if (o.service?.category === 'Playground') {
      if (o.winnerId === userId) {
        return Number(o.winnerEarnings || o.price * 1.8 || 0);
      }
      return 0;
    }
    const sId = o.sellerId || (typeof o.seller === 'object' ? o.seller?._id : o.seller);
    if (sId === userId) {
      return Number(o.sellerEarnings || Math.round((o.price || 0) * 0.9));
    }
    return 0;
  };

  const netEarnings = useMemo(
    () => allOrdersInPeriod.reduce((sum, o) => sum + getSellerEarningOnOrder(o), 0),
    [allOrdersInPeriod, userId]
  );

  const activeClientOrders = useMemo(
    () =>
      sellerOrders.filter((o) =>
        ['pending', 'pending_negotiation', 'inProgress', 'delivered'].includes(o.status)
      ),
    [sellerOrders]
  );

  const completedClientOrders = useMemo(
    () => sellerOrders.filter((o) => o.status === 'completed'),
    [sellerOrders]
  );

  const activeServicesCount = useMemo(
    () => myServices.filter((s) => s.isActive).length,
    [myServices]
  );

  /* ── Escrow & UPI Payout Pipeline Math ──────────────────────── */
  const lockedInEscrow = useMemo(
    () =>
      sellerOrders
        .filter((o) => o.status === 'inProgress' || o.status === 'delivered')
        .reduce((sum, o) => sum + Number(o.sellerEarnings || Math.round((o.price || 0) * 0.9)), 0),
    [sellerOrders]
  );

  const pendingPayoutTotal = useMemo(
    () =>
      myPayouts
        .filter((p) => p.status === 'pending')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [myPayouts]
  );

  const paidPayoutTotal = useMemo(
    () =>
      myPayouts
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [myPayouts]
  );

  /* ── Real Date-Bucketed Revenue Chart ───────────────────────── */
  const revenueBuckets = useMemo(
    () =>
      buildOrderAmountBuckets(
        allOrdersInPeriod.filter((o) => o.status === 'completed'),
        timeRange,
        getSellerEarningOnOrder
      ),
    [allOrdersInPeriod, timeRange, userId]
  );

  const periodText =
    timeRange === '7d' ? 'Last 7 days' : timeRange === '30d' ? 'Last 30 days' : 'All time';

  const avgRating = user?.rating && Number(user.rating) > 0 ? `★ ${Number(user.rating).toFixed(1)}` : 'New';

  const isPendingVerification = user?.idCardStatus === 'pending' && Boolean(user?.idCardImageUrl);
  const isRejectedVerification = user?.idCardStatus === 'rejected';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontFamily: FONT_STACK }}>
      {/* ── Seller Verification Gate Banner (Shown until Admin approves) ── */}
      {!isSellerVerified && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '16px 20px',
            borderRadius: '14px',
            backgroundColor: isRejectedVerification ? '#FEF2F2' : '#FFFBEB',
            border: `1px solid ${isRejectedVerification ? '#FECACA' : '#FDE68A'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '680px' }}>
            {isPendingVerification ? (
              <Clock style={{ width: 19, height: 19, color: '#D97706', flexShrink: 0, marginTop: '2px' }} />
            ) : (
              <ShieldCheck style={{ width: 19, height: 19, color: isRejectedVerification ? '#DC2626' : '#D97706', flexShrink: 0, marginTop: '2px' }} />
            )}
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: isRejectedVerification ? '#991B1B' : '#92400E' }}>
                {isPendingVerification
                  ? 'Seller Verification Pending Admin Approval'
                  : isRejectedVerification
                    ? 'Seller Verification Needs Update'
                    : 'Complete Seller Verification to Post Services'}
              </div>
              <div style={{ fontSize: '13px', color: isRejectedVerification ? '#B91C1C' : '#B45309', marginTop: '2px', lineHeight: 1.45 }}>
                {isPendingVerification
                  ? 'Your student details and College ID card are under review. Service posting will unlock automatically as soon as Admin approves.'
                  : isRejectedVerification
                    ? `Admin note: "${user?.idCardRejectionReason || 'Please upload a clearer photo of your valid Student ID card.'}"`
                    : 'Submit your student details, payout UPI ID, and College ID card so Admin can verify your seller account.'}
              </div>
            </div>
          </div>

          <Link
            to="/seller-verification"
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {isPendingVerification ? 'Check Status →' : isRejectedVerification ? 'Update & Re-submit →' : 'Verify Now →'}
          </Link>
        </div>
      )}

      {/* ── Missing UPI ID Alert for Approved Sellers ── */}
      {isSellerVerified && !user?.upiId && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '14px 18px',
            borderRadius: '14px',
            backgroundColor: '#FFFBEB',
            border: '1px solid #FDE68A',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle style={{ width: 18, height: 18, color: '#D97706', flexShrink: 0 }} />
            <div style={{ fontSize: '13.5px', color: '#92400E' }}>
              <strong style={{ fontWeight: 600 }}>Add your UPI ID for payouts:</strong> Set your UPI handle in Profile so completed order earnings transfer smoothly.
            </div>
          </div>
          <Link
            to="/profile"
            style={{
              padding: '7px 14px',
              borderRadius: '999px',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Add UPI ID →
          </Link>
        </div>
      )}

      {/* ── Row 1: 4 Seller Studio KPIs ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="stat-card-0"
          label="Net Earnings"
          value={formatINR(netEarnings)}
          badgeText={netEarnings > 0 ? 'Escrow verified' : periodText}
          badgeTone={netEarnings > 0 ? 'green' : 'neutral'}
          subtext={netEarnings > 0 ? periodText : '90% payout on standard gigs'}
          icon={IndianRupee}
        />

        <StatCard
          id="stat-card-1"
          label="Client Orders"
          value={sellerOrders.length}
          badgeText={
            activeClientOrders.length > 0
              ? `${activeClientOrders.length} active`
              : `${completedClientOrders.length} completed`
          }
          badgeTone={activeClientOrders.length > 0 ? 'indigo' : 'neutral'}
          subtext={`${completedClientOrders.length} delivered & done`}
          icon={ShoppingBag}
        />

        <StatCard
          id="stat-card-2"
          label="Listed Services"
          value={myServices.length}
          badgeText={`${activeServicesCount} active`}
          badgeTone={activeServicesCount > 0 ? 'green' : 'neutral'}
          subtext={myServices.length > 0 ? 'Visible on campus' : 'Post your first skill'}
          icon={Layers}
        />

        <StatCard
          id="stat-card-3"
          label="Seller Rating"
          value={avgRating}
          badgeText={user?.reviewCount > 0 ? 'Peer verified' : 'Campus seller'}
          badgeTone={user?.reviewCount > 0 ? 'amber' : 'neutral'}
          subtext={`${user?.reviewCount || 0} student review${user?.reviewCount === 1 ? '' : 's'}`}
          icon={Star}
        />
      </div>

      {/* ── Row 2: Real Revenue Timeline + Escrow & UPI Payout Pipeline ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Real Date-Bucketed Earnings Chart */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <h2 style={{ fontSize: '16.5px', fontWeight: 700, color: '#111827', letterSpacing: '-0.015em', margin: 0 }}>
              Earnings Timeline
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: '999px',
                backgroundColor: '#ECFDF5',
                color: '#047857',
              }}
            >
              {periodText}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 14px 0' }}>
            Completed gig & Playground payouts earned over time
          </p>

          <RealAreaChart
            buckets={revenueBuckets}
            accentColor="#059669"
            height={152}
            emptyTitle="No completed earnings in this window yet"
            emptySubtitle="Once a classmate confirms delivery on your service, your net payout plots here."
          />
        </div>

        {/* Right: Escrow & UPI Settlement Pipeline */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '16.5px', fontWeight: 700, color: '#111827', letterSpacing: '-0.015em', margin: 0 }}>
                Escrow & Payout Pipeline
              </h2>
              {user?.upiId && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#F3F4F6',
                    color: '#374151',
                  }}
                >
                  UPI: {user.upiId}
                </span>
              )}
            </div>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 18px 0' }}>
              Transparent breakdown of funds in active orders vs. settled to your bank
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                {
                  title: 'Held in Escrow (Active Gigs)',
                  desc: 'Releases automatically when buyer confirms delivery',
                  amount: lockedInEscrow,
                  dot: '#4F46E5',
                  bg: '#FAFAFA',
                },
                {
                  title: 'Processing UPI Settlement',
                  desc: 'Completed orders queued for UPI transfer',
                  amount: pendingPayoutTotal,
                  dot: '#F59E0B',
                  bg: '#FAFAFA',
                },
                {
                  title: 'Settled to Your UPI',
                  desc: 'Total verified payouts transferred to you',
                  amount: paidPayoutTotal,
                  dot: '#10B981',
                  bg: '#ECFDF5',
                },
              ].map((row) => (
                <div
                  key={row.title}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: row.bg,
                    border: '1px solid #E5E7EB',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: row.dot,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>{row.title}</div>
                      <div style={{ fontSize: '11.5px', color: '#6B7280' }}>{row.desc}</div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: '#111827',
                      fontVariantNumeric: 'tabular-nums',
                      flexShrink: 0,
                    }}
                  >
                    {formatINR(row.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid #F3F4F6',
              fontSize: '12px',
              color: '#6B7280',
            }}
          >
            <ShieldCheck style={{ width: 14, height: 14, color: '#059669', flexShrink: 0 }} />
            <span>Buyers pay upfront into Escrow before you begin working.</span>
          </div>
        </div>
      </div>

      {/* ── Row 3: Seller Tabbed Workspace (2/3) + Delivery Queue & Actions (1/3) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left (2/3): Client Orders | My Services | Payouts */}
        <div className="lg:col-span-2" style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'orders', label: `Client Orders (${sellerOrders.length})` },
                { key: 'services', label: `My Services (${myServices.length})` },
                { key: 'payouts', label: `Payouts (${myPayouts.length})` },
              ].map((tab) => {
                const active = workspaceTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setWorkspaceTab(tab.key)}
                    style={{
                      fontFamily: FONT_STACK,
                      fontSize: '13px',
                      fontWeight: active ? 600 : 500,
                      padding: '7px 14px',
                      borderRadius: '999px',
                      border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                      backgroundColor: active ? '#111827' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#374151',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {workspaceTab === 'services' && (
              <Link
                to={isSellerVerified ? '/services/new' : '/seller-verification'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  backgroundColor: '#FAFAFA',
                  border: '1px solid #D1D5DB',
                  color: '#111827',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                {isSellerVerified ? (
                  <>
                    <Plus style={{ width: 14, height: 14 }} /> New Listing
                  </>
                ) : (
                  <>
                    <ShieldCheck style={{ width: 14, height: 14 }} /> Verify to List
                  </>
                )}
              </Link>
            )}
          </div>

          {/* Tab 1: Incoming Client Orders (Displays Buyer's Real Name & Avatar!) */}
          {workspaceTab === 'orders' && (
            <>
              {sellerOrders.length === 0 ? (
                <div
                  style={{
                    padding: '42px 20px',
                    textAlign: 'center',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px dashed #E5E7EB',
                  }}
                >
                  <ShoppingBag style={{ width: 26, height: 26, color: '#9CA3AF', margin: '0 auto 10px' }} />
                  <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                    No client orders in this period
                  </div>
                  <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
                    Share your service link with classmates or list a new campus skill to start getting orders.
                  </p>
                  <Link
                    to={isSellerVerified ? '/services/new' : '/seller-verification'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 18px',
                      borderRadius: '999px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    {isSellerVerified ? (
                      <>
                        <Plus style={{ width: 15, height: 15 }} /> Post a Service
                      </>
                    ) : (
                      <>
                        <ShieldCheck style={{ width: 15, height: 15 }} /> Complete Seller Verification
                      </>
                    )}
                  </Link>
                </div>
              ) : (
                <div>
                  {sellerOrders.map((order, idx) => {
                    const buyerObj = typeof order.buyer === 'object' ? order.buyer : null;
                    const buyerName = buyerObj?.name || 'Campus Student';
                    const dt = new Date(order.createdAt);
                    const dateStr = dt.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
                    const payout =
                      order.status === 'completed'
                        ? myPayouts.find((p) => p.order_id === order._id)
                        : null;
                    const netAmount =
                      order.service?.category === 'SendiYou'
                        ? 0
                        : Number(order.sellerEarnings || Math.round((order.price || 0) * 0.9));

                    return (
                      <Link
                        key={order._id || idx}
                        to={`/orders/${order._id}`}
                        data-order-status={order.status}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '14px 10px',
                          margin: '0 -10px',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          color: 'inherit',
                          borderBottom: idx < sellerOrders.length - 1 ? '1px solid #F3F4F6' : 'none',
                          transition: 'background-color 0.15s ease',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFA'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          <PeerAvatar userObj={buyerObj} fallbackName={buyerName} size={38} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: '14.5px',
                                fontWeight: 600,
                                color: '#111827',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {order.service?.title || 'Client Order'}
                            </div>
                            <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                              Ordered by <span style={{ color: '#111827', fontWeight: 500 }}>{buyerName}</span> · {dateStr} ·{' '}
                              <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: '11.5px' }}>
                                #{String(order._id).slice(-6).toUpperCase()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                          <div style={{ textAlign: 'right' }}>
                            <div
                              style={{
                                fontSize: '14.5px',
                                fontWeight: 700,
                                color: '#111827',
                                fontVariantNumeric: 'tabular-nums',
                                marginBottom: '4px',
                              }}
                            >
                              {order.service?.category === 'SendiYou' ? 'Free' : formatINR(netAmount)}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                              <StatusPill status={order.status} />
                              {payout && (
                                <span
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    padding: '3px 8px',
                                    borderRadius: '999px',
                                    backgroundColor: payout.status === 'paid' ? '#ECFDF5' : '#FFFBEB',
                                    color: payout.status === 'paid' ? '#047857' : '#B45309',
                                    border: `1px solid ${payout.status === 'paid' ? '#A7F3D0' : '#FDE68A'}`,
                                  }}
                                >
                                  {payout.status === 'paid' ? 'UPI Paid ✓' : 'Payout queued'}
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Tab 2: My Listed Services */}
          {workspaceTab === 'services' && (
            <>
              {myServices.length === 0 ? (
                <div
                  style={{
                    padding: '42px 20px',
                    textAlign: 'center',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px dashed #E5E7EB',
                  }}
                >
                  <Layers style={{ width: 26, height: 26, color: '#9CA3AF', margin: '0 auto 10px' }} />
                  <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                    You haven&apos;t posted a service yet
                  </div>
                  <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
                    Turn your coding, tutoring, design, photography, or cooking skills into campus income.
                  </p>
                  <Link
                    to={isSellerVerified ? '/services/new' : '/seller-verification'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 18px',
                      borderRadius: '999px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    {isSellerVerified ? (
                      <>
                        <Plus style={{ width: 15, height: 15 }} /> Post Your First Service
                      </>
                    ) : (
                      <>
                        <ShieldCheck style={{ width: 15, height: 15 }} /> Verify Seller Account
                      </>
                    )}
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {myServices.map((svc) => {
                    const thumb = svc.coverImageUrl || svc.images?.[0]?.url || (typeof svc.images?.[0] === 'string' ? svc.images[0] : '');
                    return (
                      <div
                        key={svc._id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          padding: '14px',
                          borderRadius: '14px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={svc.title}
                            style={{
                              width: 52,
                              height: 52,
                              borderRadius: '10px',
                              objectFit: 'cover',
                              border: '1px solid #E5E7EB',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 52,
                              height: 52,
                              borderRadius: '10px',
                              backgroundColor: '#FAFAFA',
                              border: '1px solid #E5E7EB',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#111827',
                              flexShrink: 0,
                            }}
                          >
                            <Layers style={{ width: 18, height: 18 }} />
                          </div>
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Link
                            to={`/services/${svc._id}`}
                            style={{
                              fontSize: '14.5px',
                              fontWeight: 600,
                              color: '#111827',
                              textDecoration: 'none',
                              display: 'block',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {svc.title}
                          </Link>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px', fontSize: '12.5px', color: '#6B7280' }}>
                            <span>{svc.category}</span>
                            <span>·</span>
                            <span style={{ color: '#D97706', fontWeight: 600 }}>
                              ★ {svc.rating ? Number(svc.rating).toFixed(1) : 'New'}
                            </span>
                            <span>({svc.reviewCount || 0})</span>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums', marginBottom: '4px' }}>
                            {svc.category === 'SendiYou' ? 'Free' : formatINR(svc.price)}
                          </div>
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: svc.isActive ? '#ECFDF5' : '#F3F4F6',
                              color: svc.isActive ? '#047857' : '#6B7280',
                            }}
                          >
                            {svc.isActive ? 'Active' : 'Paused'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          {svc.category !== 'SendiYou' && onToggleServiceActive && (
                            <button
                              type="button"
                              disabled={togglingId === svc._id}
                              onClick={() => onToggleServiceActive(svc)}
                              title={svc.isActive ? 'Pause service' : 'Resume service'}
                              style={{
                                height: 34,
                                padding: '0 10px',
                                borderRadius: '9px',
                                border: '1px solid #E5E7EB',
                                backgroundColor: '#FFFFFF',
                                color: svc.isActive ? '#B45309' : '#047857',
                                fontSize: '12px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                cursor: togglingId === svc._id ? 'wait' : 'pointer',
                              }}
                            >
                              {togglingId === svc._id ? (
                                <Loader style={{ width: 13, height: 13 }} className="animate-spin" />
                              ) : svc.isActive ? (
                                <>
                                  <PauseCircle style={{ width: 13.5, height: 13.5 }} /> Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle style={{ width: 13.5, height: 13.5 }} /> Resume
                                </>
                              )}
                            </button>
                          )}
                          <Link
                            to={`/services/new?edit=${svc._id}`}
                            title="Edit service"
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: '9px',
                              border: '1px solid #E5E7EB',
                              backgroundColor: '#FFFFFF',
                              color: '#374151',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textDecoration: 'none',
                            }}
                          >
                            <Pencil style={{ width: 14, height: 14 }} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteService && onRequestDeleteService(svc)}
                            title="Remove service from platform"
                            style={{
                              height: 34,
                              padding: '0 10px',
                              borderRadius: '9px',
                              border: '1px solid #FECACA',
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              fontSize: '12px',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 style={{ width: 13.5, height: 13.5 }} /> Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Tab 3: UPI Payout Ledger */}
          {workspaceTab === 'payouts' && (
            <>
              {myPayouts.length === 0 ? (
                <div
                  style={{
                    padding: '42px 20px',
                    textAlign: 'center',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px dashed #E5E7EB',
                  }}
                >
                  <CheckCircle2 style={{ width: 26, height: 26, color: '#9CA3AF', margin: '0 auto 10px' }} />
                  <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                    No UPI payouts recorded yet
                  </div>
                  <p style={{ fontSize: '13px', color: '#6B7280', margin: 0 }}>
                    Completed Escrow orders generate a payout record here with live UPI settlement status.
                  </p>
                </div>
              ) : (
                <div>
                  {myPayouts.map((p, idx) => {
                    const dt = new Date(p.paid_at || p.created_at);
                    const dateStr = dt.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
                    const isPaid = p.status === 'paid';
                    return (
                      <Link
                        key={p.id || idx}
                        to={`/orders/${p.order_id}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '14px 8px',
                          textDecoration: 'none',
                          color: 'inherit',
                          borderBottom: idx < myPayouts.length - 1 ? '1px solid #F3F4F6' : 'none',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                            {p.order?.service?.title || `Order #${String(p.order_id).slice(-6).toUpperCase()}`}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                            UPI: {p.upi_id || user?.upiId || 'Pending UPI'} · {dateStr}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums', marginBottom: '4px' }}>
                            {formatINR(p.amount)}
                          </div>
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              backgroundColor: isPaid ? '#ECFDF5' : '#FFFBEB',
                              color: isPaid ? '#047857' : '#B45309',
                              border: `1px solid ${isPaid ? '#A7F3D0' : '#FDE68A'}`,
                            }}
                          >
                            {isPaid ? 'Transferred ✓' : 'Processing'}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right (1/3): Active Delivery Queue + Seller Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ ...SURFACE_CARD_STYLE, padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '15.5px', fontWeight: 700, color: '#111827', margin: 0 }}>
                Delivery Queue
              </h2>
              {activeClientOrders.length > 0 && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                  }}
                >
                  {activeClientOrders.length} open
                </span>
              )}
            </div>

            {activeClientOrders.length === 0 ? (
              <div
                style={{
                  padding: '22px 14px',
                  borderRadius: '12px',
                  backgroundColor: '#FAFAFA',
                  border: '1px dashed #E5E7EB',
                  textAlign: 'center',
                }}
              >
                <Clock style={{ width: 20, height: 20, color: '#9CA3AF', margin: '0 auto 6px' }} />
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Queue is clear</div>
                <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                  No pending client deliveries right now.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '260px', overflowY: 'auto' }}>
                {activeClientOrders.map((o) => {
                  const buyerObj = typeof o.buyer === 'object' ? o.buyer : null;
                  const buyerName = buyerObj?.name || 'Student';
                  return (
                    <Link
                      key={o._id}
                      to={`/orders/${o._id}`}
                      style={{
                        display: 'block',
                        padding: '12px',
                        borderRadius: '12px',
                        border: '1px solid #E5E7EB',
                        backgroundColor: '#FAFAFA',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                        <span
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 600,
                            color: '#111827',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {o.service?.title || 'Active Gig'}
                        </span>
                        <StatusPill status={o.status} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#6B7280', marginTop: '6px' }}>
                        <span>Client: {buyerName}</span>
                        <span style={{ fontWeight: 600, color: '#111827' }}>Manage →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ ...SURFACE_CARD_STYLE, padding: '22px' }}>
            <h2 style={{ fontSize: '15.5px', fontWeight: 700, color: '#111827', margin: '0 0 14px 0' }}>
              Seller Actions
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                isSellerVerified
                  ? { label: 'Post a New Service', sub: 'Create a campus gig listing', href: '/services/new', icon: Plus }
                  : { label: 'Seller Verification', sub: isPendingVerification ? 'Pending Admin review' : 'Verify ID card to unlock posting', href: '/seller-verification', icon: ShieldCheck },
                { label: 'Client Messages', sub: 'Reply fast to boost conversion', href: '/messages', icon: MessageCircle },
                { label: 'Public Seller Profile', sub: 'Preview how peers see your page', href: `/profile/${userId}`, icon: ExternalLink },
                { label: 'Profile & UPI Settings', sub: 'Update skills, bio & payout UPI', href: '/profile', icon: User },
              ].map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '11px 12px',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    textDecoration: 'none',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFA'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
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
                    <item.icon style={{ width: 15, height: 15 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>{item.label}</div>
                    <div style={{ fontSize: '11.5px', color: '#6B7280' }}>{item.sub}</div>
                  </div>
                  <ChevronRight style={{ width: 15, height: 15, color: '#9CA3AF', flexShrink: 0 }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
