import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag, CheckCircle2, IndianRupee, Heart,
  ChevronRight, ShieldCheck, Search, MessageCircle,
  User, Sparkles, Clock, PackageCheck, Trash2, Loader,
} from 'lucide-react';
import {
  FONT_STACK,
  SURFACE_CARD_STYLE,
  CATEGORY_META,
  StatCard,
  StatusPill,
  PeerAvatar,
  formatINR,
} from './DashboardPrimitives';

const POPULAR_CAMPUS_SEARCHES = [
  { label: 'Python Tutor', href: '/browse?search=Python' },
  { label: 'Homemade Tiffin', href: '/browse?category=Food%20Friendship' },
  { label: 'Club Logo & Posters', href: '/browse?category=Art%20%26%20Design' },
  { label: 'Assignment & Study Help', href: '/browse?category=Study%20Helper' },
  { label: 'Playground 1v1', href: '/browse?category=Playground' },
  { label: 'SendiYou 💌', href: '/browse?category=SendiYou' },
];

const ORDER_STEP_INDEX = {
  pending: 1,
  pending_negotiation: 1,
  inProgress: 2,
  delivered: 3,
  completed: 4,
};

export default function StudentDashboardView({
  user,
  buyerOrders = [],
  mySendiYouPosts = [],
  timeRange = '30d',
  isStudentOnly = true,
  onRequestDeleteService,
}) {
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' | 'active' | 'review' | 'completed' | 'sendiyou'

  const userId = user?._id || user?.id;

  /* ── Compute Real Student Metrics ───────────────────────────── */
  const activeStatuses = ['pending', 'pending_negotiation', 'inProgress', 'delivered'];
  const activeOrders = useMemo(
    () => buyerOrders.filter((o) => activeStatuses.includes(o.status)),
    [buyerOrders]
  );
  const deliveredNeedingAction = useMemo(
    () => buyerOrders.filter((o) => o.status === 'delivered'),
    [buyerOrders]
  );
  const completedOrders = useMemo(
    () => buyerOrders.filter((o) => o.status === 'completed'),
    [buyerOrders]
  );

  // Real student spend across completed + paid active orders
  const getStudentSpendOnOrder = (o) => {
    if (o.status === 'cancelled') return 0;
    const cat = o.service?.category;
    if (cat === 'SendiYou') return 0;
    if (cat === 'Playground') {
      const isBuyer = (o.buyerId || o.buyer?._id || o.buyer) === userId;
      const isSeller = (o.sellerId || o.seller?._id || o.seller) === userId;
      if (isBuyer && (o.buyerPaid || o.status === 'completed')) return Number(o.price) || 0;
      if (isSeller && (o.sellerPaid || o.status === 'completed')) return Number(o.price) || 0;
      return 0;
    }
    if (['inProgress', 'delivered', 'completed'].includes(o.status)) {
      return Number(o.price) || 0;
    }
    return 0;
  };

  const totalSpent = useMemo(
    () => buyerOrders.reduce((sum, o) => sum + getStudentSpendOnOrder(o), 0),
    [buyerOrders, userId]
  );

  const socialAndMatchesCount = useMemo(
    () =>
      buyerOrders.filter(
        (o) => o.service?.category === 'SendiYou' || o.service?.category === 'Playground'
      ).length + mySendiYouPosts.length,
    [buyerOrders, mySendiYouPosts]
  );

  /* ── Category Spending Breakdown (100% Real Categories) ─────── */
  const categoryBreakdown = useMemo(() => {
    const totals = {};
    buyerOrders.forEach((o) => {
      const amt = getStudentSpendOnOrder(o);
      if (amt <= 0) return;
      const cat = o.service?.category || 'Study Helper';
      totals[cat] = (totals[cat] || 0) + amt;
    });
    return Object.entries(totals)
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [buyerOrders, totalSpent]);

  /* ── Filtered Order List ────────────────────────────────────── */
  const displayedOrders = useMemo(() => {
    if (orderFilter === 'active') return activeOrders;
    if (orderFilter === 'review') return deliveredNeedingAction;
    if (orderFilter === 'completed') return completedOrders;
    return buyerOrders;
  }, [buyerOrders, activeOrders, deliveredNeedingAction, completedOrders, orderFilter]);

  const periodText =
    timeRange === '7d' ? 'Last 7 days' : timeRange === '30d' ? 'Last 30 days' : 'All time';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontFamily: FONT_STACK }}>
      {/* ── Smart Action Banner: Delivered Orders Awaiting Buyer Confirmation ── */}
      {deliveredNeedingAction.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '14px 18px',
            borderRadius: '14px',
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #A7F3D0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#059669',
                flexShrink: 0,
              }}
            >
              <PackageCheck style={{ width: 18, height: 18 }} />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#065F46' }}>
                {deliveredNeedingAction.length === 1
                  ? `"${deliveredNeedingAction[0].service?.title || 'Your order'}" has been delivered`
                  : `${deliveredNeedingAction.length} orders have been delivered and await your confirmation`}
              </div>
              <div style={{ fontSize: '12.5px', color: '#047857' }}>
                Review the work and confirm completion to release Escrow payment to your classmate.
              </div>
            </div>
          </div>

          <Link
            to={`/orders/${deliveredNeedingAction[0]._id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '999px',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Review & Confirm <ChevronRight style={{ width: 14, height: 14 }} />
          </Link>
        </div>
      )}

      {/* ── Row 1: 4 Student-Centric KPI Cards (Zero Earnings/Seller Clutter) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="stat-card-0"
          label="Active Orders"
          value={activeOrders.length}
          badgeText={
            deliveredNeedingAction.length > 0
              ? `${deliveredNeedingAction.length} ready to confirm`
              : activeOrders.length > 0
                ? 'Escrow protected'
                : 'All caught up'
          }
          badgeTone={
            deliveredNeedingAction.length > 0
              ? 'amber'
              : activeOrders.length > 0
                ? 'green'
                : 'neutral'
          }
          icon={ShoppingBag}
        />

        <StatCard
          id="stat-card-1"
          label="Completed Orders"
          value={completedOrders.length}
          badgeText={completedOrders.length > 0 ? 'Verified peers' : periodText}
          badgeTone={completedOrders.length > 0 ? 'green' : 'neutral'}
          subtext={completedOrders.length > 0 ? periodText : 'Hire classmates anytime'}
          icon={CheckCircle2}
        />

        <StatCard
          id="stat-card-2"
          label="Campus Spend"
          value={formatINR(totalSpent)}
          badgeText={periodText}
          badgeTone="neutral"
          subtext={
            buyerOrders.length > 0
              ? `Across ${buyerOrders.length} order${buyerOrders.length === 1 ? '' : 's'}`
              : 'Zero platform buyer fee'
          }
          icon={IndianRupee}
        />

        <StatCard
          id="stat-card-3"
          label="Social & Matches"
          value={socialAndMatchesCount}
          badgeText="Campus life"
          badgeTone="indigo"
          subtext="SendiYou & Playground"
          icon={Heart}
        />
      </div>

      {/* ── Row 2: Campus Spending Breakdown + Live Active Order Stepper ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Real Category Spending OR Zero-Typing Quick Discovery */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '16.5px', fontWeight: 700, color: '#111827', letterSpacing: '-0.015em', margin: 0 }}>
                Spending by Category
              </h2>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                {formatINR(totalSpent)}
              </span>
            </div>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 18px 0' }}>
              Where your campus budget went ({periodText.toLowerCase()})
            </p>

            {categoryBreakdown.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {categoryBreakdown.map((item) => {
                  const meta = CATEGORY_META[item.category] || { icon: ShoppingBag, bar: '#111827' };
                  const CatIcon = meta.icon;
                  return (
                    <div key={item.category}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <CatIcon style={{ width: 14, height: 14, color: '#4B5563' }} />
                          <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#111827' }}>
                            {item.category}
                          </span>
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                          {formatINR(item.amount)}{' '}
                          <span style={{ color: '#9CA3AF', fontWeight: 500 }}>({item.pct}%)</span>
                        </div>
                      </div>
                      <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: '#F3F4F6', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.max(item.pct, 4)}%`,
                            height: '100%',
                            borderRadius: '999px',
                            backgroundColor: meta.bar,
                            transition: 'width 0.35s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Zero-Typing Discovery (Google Search Psychology — DESIGN.md §3.5) */
              <div
                style={{
                  borderRadius: '12px',
                  backgroundColor: '#FAFAFA',
                  border: '1px solid #E5E7EB',
                  padding: '18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <Search style={{ width: 15, height: 15, color: '#111827' }} />
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>
                    No campus spend yet — explore in one tap
                  </span>
                </div>
                <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '0 0 14px 0', lineHeight: 1.5 }}>
                  Hire verified seniors & batchmates for tutoring, projects, homemade food, or campus matches:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {POPULAR_CAMPUS_SEARCHES.map((chip) => (
                    <Link
                      key={chip.label}
                      to={chip.href}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        color: '#111827',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D1D5DB',
                        textDecoration: 'none',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease',
                      }}
                    >
                      {chip.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid #F3F4F6',
              fontSize: '12px',
              color: '#6B7280',
            }}
          >
            <ShieldCheck style={{ width: 14, height: 14, color: '#059669', flexShrink: 0 }} />
            <span>Razorpay Escrow holds payment safely until you confirm delivery.</span>
          </div>
        </div>

        {/* Right: Live Active Order Tracker (4-Step Story Progress Bar) */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '16.5px', fontWeight: 700, color: '#111827', letterSpacing: '-0.015em', margin: 0 }}>
                Live Order Tracker
              </h2>
              {activeOrders.length > 0 && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                  }}
                >
                  {activeOrders.length} active
                </span>
              )}
            </div>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
              Real-time delivery progress with your campus peers
            </p>

            {activeOrders.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '220px', overflowY: 'auto' }}>
                {activeOrders.slice(0, 3).map((order) => {
                  const stepIdx = ORDER_STEP_INDEX[order.status] || 1;
                  const sellerObj = typeof order.seller === 'object' ? order.seller : null;
                  const sellerName = sellerObj?.name || 'Campus Peer';

                  return (
                    <Link
                      key={order._id}
                      to={`/orders/${order._id}`}
                      data-order-status={order.status}
                      style={{
                        display: 'block',
                        padding: '14px',
                        borderRadius: '12px',
                        border: '1px solid #E5E7EB',
                        backgroundColor: '#FAFAFA',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <PeerAvatar userObj={sellerObj} fallbackName={sellerName} size={32} />
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '13.5px',
                                fontWeight: 600,
                                color: '#111827',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {order.service?.title || 'Campus Order'}
                            </div>
                            <div style={{ fontSize: '12px', color: '#6B7280' }}>
                              with {sellerName} · {formatINR(order.price)}
                            </div>
                          </div>
                        </div>
                        <StatusPill status={order.status} />
                      </div>

                      {/* Instagram-Story 4-Segment Progress Bar */}
                      <div style={{ display: 'flex', gap: '5px', marginBottom: '6px' }}>
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            style={{
                              flex: 1,
                              height: '4px',
                              borderRadius: '999px',
                              backgroundColor:
                                seg <= stepIdx
                                  ? order.status === 'delivered'
                                    ? '#059669'
                                    : '#111827'
                                  : '#E5E7EB',
                            }}
                          />
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6B7280' }}>
                        <span>
                          {order.status === 'delivered'
                            ? 'Action needed: Review & confirm delivery'
                            : order.status === 'inProgress'
                              ? 'Peer is working on your order'
                              : 'Awaiting payment / confirmation'}
                        </span>
                        <span style={{ fontWeight: 600, color: '#111827' }}>Open →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  borderRadius: '12px',
                  backgroundColor: '#FAFAFA',
                  border: '1px dashed #E5E7EB',
                  padding: '28px 20px',
                  textAlign: 'center',
                }}
              >
                <Clock style={{ width: 22, height: 22, color: '#9CA3AF', margin: '0 auto 8px' }} />
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                  No orders in progress right now
                </div>
                <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '0 0 14px 0' }}>
                  When you book a classmate or join a match, live delivery steps appear here.
                </p>
                <Link
                  to="/browse"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '8px 16px',
                    borderRadius: '999px',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Browse Campus Services <ChevronRight style={{ width: 14, height: 14 }} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Row 3: Order History (2/3) + Campus Hub & Optional Seller Upgrade (1/3) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left (2/3): Buyer Order History */}
        <div className="lg:col-span-2" style={{ ...SURFACE_CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', letterSpacing: '-0.015em', margin: 0 }}>
                My Orders
              </h2>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '2px 0 0 0' }}>
                Services, tiffins, matches, and connections you joined
              </p>
            </div>

            {/* Clean Selectable Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: `All (${buyerOrders.length})` },
                { key: 'active', label: `Active (${activeOrders.length})` },
                ...(deliveredNeedingAction.length > 0
                  ? [{ key: 'review', label: `Needs Review (${deliveredNeedingAction.length})` }]
                  : []),
                { key: 'completed', label: `Completed (${completedOrders.length})` },
                ...(mySendiYouPosts.length > 0
                  ? [{ key: 'sendiyou', label: `My SendiYou (${mySendiYouPosts.length})` }]
                  : []),
              ].map((tab) => {
                const active = orderFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setOrderFilter(tab.key)}
                    style={{
                      fontFamily: FONT_STACK,
                      fontSize: '12.5px',
                      fontWeight: active ? 600 : 500,
                      padding: '6px 12px',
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
          </div>

          {orderFilter === 'sendiyou' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {mySendiYouPosts.map((post) => (
                <div
                  key={post._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '14px',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{post.title}</div>
                    <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                      SendiYou · Alias: {post.displayName || 'Anonymous'} · {post.isActive ? 'Open' : 'Matched'}
                    </div>
                  </div>
                  {onRequestDeleteService && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteService(post)}
                      title="Delete SendiYou post"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '9px',
                        border: '1px solid #E5E7EB',
                        backgroundColor: '#FFFFFF',
                        color: '#6B7280',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 style={{ width: 15, height: 15 }} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : displayedOrders.length === 0 ? (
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
                No orders in this view
              </div>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px 0' }}>
                Discover verified students offering study help, tech, design, and food on your campus.
              </p>
              <Link
                to="/browse"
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
                Explore Services <ChevronRight style={{ width: 14, height: 14 }} />
              </Link>
            </div>
          ) : (
            <div>
              {displayedOrders.map((order, idx) => {
                const sellerObj = typeof order.seller === 'object' ? order.seller : null;
                const sellerName = sellerObj?.name || 'Campus Seller';
                const dt = new Date(order.createdAt);
                const dateStr = dt.toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const needsReview = order.status === 'completed' && !order.isReviewed && order.service?.category !== 'SendiYou';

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
                      borderBottom: idx < displayedOrders.length - 1 ? '1px solid #F3F4F6' : 'none',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFA'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                      <PeerAvatar userObj={sellerObj} fallbackName={sellerName} size={38} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '14.5px',
                              fontWeight: 600,
                              color: '#111827',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '280px',
                            }}
                          >
                            {order.service?.title || 'Campus Service'}
                          </span>
                          {order.service?.category && (
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 500,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#F3F4F6',
                                color: '#4B5563',
                              }}
                            >
                              {order.service.category}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                          Seller: <span style={{ color: '#374151', fontWeight: 500 }}>{sellerName}</span> · {dateStr}
                          {needsReview && (
                            <span style={{ marginLeft: '8px', color: '#D97706', fontWeight: 600 }}>
                              · ★ Leave review
                            </span>
                          )}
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
                          {order.service?.category === 'SendiYou' ? 'Free' : formatINR(order.price)}
                        </div>
                        <StatusPill status={order.status} />
                      </div>
                      <ChevronRight style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right (1/3): Student Quick Actions + Calm 1-Click Seller Upgrade */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ ...SURFACE_CARD_STYLE, padding: '22px' }}>
            <h2 style={{ fontSize: '15.5px', fontWeight: 700, color: '#111827', margin: '0 0 14px 0' }}>
              Campus Quick Hub
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { label: 'Browse Campus Services', sub: 'Tutoring, code, food & design', href: '/browse', icon: Search },
                { label: 'Messages & Order Chat', sub: 'Talk directly with peers', href: '/messages', icon: MessageCircle },
                { label: 'SendiYou Connections', sub: '100% anonymous until mutual reveal', href: '/browse?category=SendiYou', icon: Heart },
                { label: 'My Campus Profile', sub: 'Manage bio, ID & preferences', href: '/profile', icon: User },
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
                    transition: 'background-color 0.15s ease, border-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#FAFAFA';
                    e.currentTarget.style.borderColor = '#D1D5DB';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#FFFFFF';
                    e.currentTarget.style.borderColor = '#E5E7EB';
                  }}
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

          {/* Seller Verification Invite Card — ONLY for Student-Only accounts */}
          {isStudentOnly && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '16px',
                padding: '22px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  backgroundColor: user?.idCardStatus === 'pending' ? '#FFFBEB' : '#EEF2FF',
                  color: user?.idCardStatus === 'pending' ? '#B45309' : '#4F46E5',
                  marginBottom: '10px',
                }}
              >
                <Sparkles style={{ width: 12, height: 12 }} />
                {user?.idCardStatus === 'pending' ? 'Verification in review' : 'Become a verified seller'}
              </span>

              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 6px 0', letterSpacing: '-0.015em' }}>
                {user?.idCardStatus === 'pending'
                  ? 'Seller application under review'
                  : 'Want to earn from your skills too?'}
              </h3>
              <p style={{ fontSize: '13px', color: '#6B7280', lineHeight: 1.55, margin: '0 0 16px 0' }}>
                {user?.idCardStatus === 'pending'
                  ? 'Admin is verifying your details and College ID card. Service posting will unlock once approved.'
                  : 'Verify your student details and College ID card with Admin to unlock service posting and campus payouts.'}
              </p>

              <Link
                to="/seller-verification"
                style={{
                  width: '100%',
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #111827',
                  backgroundColor: '#111827',
                  color: '#FFFFFF',
                  fontFamily: FONT_STACK,
                  fontSize: '13.5px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                }}
              >
                {user?.idCardStatus === 'pending' ? 'View Verification Status' : 'Apply for Seller Verification'}
                <ChevronRight style={{ width: 15, height: 15 }} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
