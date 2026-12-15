import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, ChevronRight, LogIn, Search, Heart,
  AlertTriangle, CheckCircle2, AlertCircle, BadgeCheck,
  Briefcase, ShoppingBag, ShieldCheck, Clock,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import {
  FONT_STACK,
  TimeRangePills,
  DashboardSkeleton,
} from '../components/dashboard/DashboardPrimitives';
import StudentDashboardView from '../components/dashboard/StudentDashboardView';
import SellerStudioView from '../components/dashboard/SellerStudioView';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user, setUser } = useAuthStore();

  const isSellerAccount = user?.role === 'both' || user?.role === 'seller' || user?.role === 'admin';
  const isSellerVerified =
    user?.role === 'admin' ||
    ((user?.role === 'both' || user?.role === 'seller') && user?.idCardStatus === 'approved');
  const isVerificationPending = user?.idCardStatus === 'pending' && Boolean(user?.idCardImageUrl);

  const [viewMode, setViewMode] = useState(isSellerAccount ? 'seller' : 'student');
  const [timeRange, setTimeRange] = useState('all');

  const [orders, setOrders] = useState([]);
  const [myServices, setMyServices] = useState([]);
  const [myPayouts, setMyPayouts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  /* Keep viewMode aligned if user logs in or upgrades role */
  useEffect(() => {
    if (!isSellerAccount) {
      setViewMode('student');
    }
  }, [isSellerAccount]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [ordersRes, servicesRes] = await Promise.all([
          api.get('/orders'),
          api.get('/services/me'),
        ]);
        if (!active) return;
        setOrders(ordersRes.data.orders || []);
        setMyServices(servicesRes.data.services || []);
      } catch {
        if (active) setOrders([]);
      } finally {
        if (active) setLoading(false);
      }

      // Sync fresh user profile (ensures upiId, rating, role stay accurate)
      api
        .get('/users/me')
        .then((res) => {
          if (active && res.data?.user) setUser(res.data.user);
        })
        .catch(() => {});

      // Fetch payouts only for seller-enabled accounts
      if (user.role === 'both' || user.role === 'seller') {
        api
          .get('/payouts/my')
          .then((res) => {
            if (active) setMyPayouts(res.data?.payouts || []);
          })
          .catch(() => {});
      }
    };

    fetchDashboardData();
    return () => {
      active = false;
    };
  }, [user?._id, user?.role]);

  /* ── Time-Filtered Orders ───────────────────────────────────── */
  const filteredOrders = useMemo(() => {
    if (timeRange === 'all') return orders;
    const cutoff = new Date();
    if (timeRange === '7d') cutoff.setDate(cutoff.getDate() - 7);
    if (timeRange === '30d') cutoff.setDate(cutoff.getDate() - 30);
    return orders.filter((o) => new Date(o.createdAt || o.date || Date.now()) >= cutoff);
  }, [orders, timeRange]);

  const userId = user?._id || user?.id;

  const sellerOrders = useMemo(
    () =>
      filteredOrders.filter((o) => {
        const sId = o.sellerId || (typeof o.seller === 'object' ? o.seller?._id : o.seller);
        return sId === userId;
      }),
    [filteredOrders, userId]
  );

  const buyerOrders = useMemo(
    () =>
      filteredOrders.filter((o) => {
        const bId = o.buyerId || (typeof o.buyer === 'object' ? o.buyer?._id : o.buyer);
        const inGroup = Array.isArray(o.buyer_ids) && o.buyer_ids.includes(userId);
        return bId === userId || inGroup;
      }),
    [filteredOrders, userId]
  );

  const buyerActionCount = useMemo(
    () =>
      orders.filter((o) => {
        const bId = o.buyerId || (typeof o.buyer === 'object' ? o.buyer?._id : o.buyer);
        return bId === userId && o.status === 'delivered';
      }).length,
    [orders, userId]
  );

  const mySendiYouPosts = useMemo(
    () => myServices.filter((s) => s.category === 'SendiYou'),
    [myServices]
  );

  /* ── Pause / Resume & Delete Service Handlers ───────────────── */
  const handleToggleServiceActive = async (service) => {
    try {
      setTogglingId(service._id);
      const { data } = await api.patch(`/services/${service._id}/toggle-active`);
      if (data?.service) {
        setMyServices((prev) =>
          prev.map((s) => (s._id === service._id ? data.service : s))
        );
        showToast(data.message || 'Service visibility updated.');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update listing status.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteService = async (service) => {
    try {
      setDeletingId(service._id);
      const { data } = await api.delete(`/services/${service._id}`);
      setMyServices((prev) => prev.filter((s) => s._id !== service._id));
      setConfirmDelete(null);
      showToast(data?.message || 'Service permanently removed from Cosen.');
    } catch (err) {
      setConfirmDelete(null);
      showToast(
        err.response?.data?.message || 'Failed to remove service. Please try again.',
        'error'
      );
    } finally {
      setDeletingId(null);
    }
  };

  /* ── Unauthenticated State (DESIGN.md v2.0) ─────────────────── */
  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FAFAFA',
          fontFamily: FONT_STACK,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 16px 32px',
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '16px',
            padding: '36px 28px',
            maxWidth: '380px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              backgroundColor: '#F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#111827',
            }}
          >
            <LogIn style={{ width: 22, height: 22 }} />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#111827', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
            Sign in to view your dashboard
          </h2>
          <p style={{ fontSize: '14px', color: '#6B7280', margin: '0 0 22px', lineHeight: 1.5 }}>
            Track your campus orders, messages, and activity in one place.
          </p>
          <Link
            to="/login"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              height: '44px',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              borderRadius: '10px',
              fontSize: '14.5px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Sign in <ChevronRight style={{ width: 16, height: 16 }} />
          </Link>
          <Link
            to="/signup"
            style={{
              display: 'block',
              marginTop: '14px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#111827',
              textDecoration: 'none',
            }}
          >
            Create a student account →
          </Link>
        </div>
      </div>
    );
  }

  const firstName = user.name?.trim()?.split(/\s+/)[0] || 'Student';

  return (
    <div
      style={{
        minHeight: '100vh',
        paddingTop: '64px',
        paddingBottom: '72px',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        color: '#111827',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '80px',
            right: '16px',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '13.5px',
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)',
            backgroundColor: toast.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: toast.type === 'success' ? '#065F46' : '#991B1B',
            border: toast.type === 'success' ? '1px solid #A7F3D0' : '1px solid #FECACA',
          }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 style={{ width: 17, height: 17, color: '#059669', flexShrink: 0 }} />
          ) : (
            <AlertCircle style={{ width: 17, height: 17, color: '#DC2626', flexShrink: 0 }} />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ── Role-Adaptive Header ───────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '22px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: isSellerVerified
                    ? '#ECFDF5'
                    : isVerificationPending
                      ? '#FFFBEB'
                      : '#ECFDF5',
                  color: isSellerVerified
                    ? '#059669'
                    : isVerificationPending
                      ? '#B45309'
                      : '#059669',
                  border: `1px solid ${
                    isSellerVerified
                      ? '#A7F3D0'
                      : isVerificationPending
                        ? '#FDE68A'
                        : '#A7F3D0'
                  }`,
                }}
              >
                {isVerificationPending ? (
                  <Clock style={{ width: 13, height: 13 }} />
                ) : (
                  <BadgeCheck style={{ width: 13, height: 13 }} />
                )}
                {isSellerVerified
                  ? 'Verified Seller'
                  : isVerificationPending
                    ? 'Seller Verification Pending'
                    : 'Verified Student'}
              </span>
              {(user.department || user.yearOfStudy) && (
                <span style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500 }}>
                  {[user.department, user.yearOfStudy].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>

            <h1
              style={{
                fontFamily: FONT_STACK,
                fontSize: 'clamp(1.6rem, 2.8vw, 2rem)',
                fontWeight: 700,
                color: '#111827',
                letterSpacing: '-0.03em',
                lineHeight: 1.15,
                margin: 0,
              }}
            >
              {getGreeting()}, {firstName}
            </h1>
          </div>

          {/* Right Controls: Role Mode Switcher (if Both/Seller) + Primary CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {isSellerAccount ? (
              <>
                {/* Dual-Role Mode Toggle for "Student + Seller both" */}
                <div
                  role="tablist"
                  aria-label="Dashboard mode"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    backgroundColor: '#FFFFFF',
                    padding: '4px',
                    borderRadius: '999px',
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'seller'}
                    onClick={() => setViewMode('seller')}
                    style={{
                      fontFamily: FONT_STACK,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 600,
                      backgroundColor: viewMode === 'seller' ? '#111827' : 'transparent',
                      color: viewMode === 'seller' ? '#FFFFFF' : '#4B5563',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Briefcase style={{ width: 14, height: 14 }} />
                    Seller Studio
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'student'}
                    onClick={() => setViewMode('student')}
                    style={{
                      fontFamily: FONT_STACK,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 600,
                      backgroundColor: viewMode === 'student' ? '#111827' : 'transparent',
                      color: viewMode === 'student' ? '#FFFFFF' : '#4B5563',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <ShoppingBag style={{ width: 14, height: 14 }} />
                    My Purchases
                    {buyerActionCount > 0 && (
                      <span
                        style={{
                          padding: '1px 6px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: '#F59E0B',
                          color: '#FFFFFF',
                        }}
                      >
                        {buyerActionCount}
                      </span>
                    )}
                  </button>
                </div>

                {isSellerVerified ? (
                  <Link
                    to="/services/new"
                    id="dashboard-post-service"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      height: '40px',
                      padding: '0 18px',
                      borderRadius: '999px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <Plus style={{ width: 15, height: 15 }} /> Post a Service
                  </Link>
                ) : (
                  <Link
                    to="/seller-verification"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      height: '40px',
                      padding: '0 18px',
                      borderRadius: '999px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <ShieldCheck style={{ width: 15, height: 15 }} />
                    {isVerificationPending ? 'Verification Status' : 'Verify to Sell'}
                  </Link>
                )}
              </>
            ) : (
              /* Student-Only Header CTAs: Zero "+ Post a Service" clutter */
              <>
                <Link
                  to="/browse?category=SendiYou"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '40px',
                    padding: '0 16px',
                    borderRadius: '999px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <Heart style={{ width: 14, height: 14 }} /> SendiYou
                </Link>

                <Link
                  to="/browse"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '40px',
                    padding: '0 18px',
                    borderRadius: '999px',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <Search style={{ width: 14, height: 14 }} /> Explore Services
                </Link>
              </>
            )}
          </div>
        </div>

        {/* ── Filter Sub-Bar: Context Subtitle + Time Range Pills ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <p style={{ fontSize: '14px', color: '#6B7280', margin: 0 }}>
            {isSellerAccount && viewMode === 'seller'
              ? 'Manage incoming client orders, listed campus services, and UPI payouts.'
              : 'Track your campus orders, spending breakdown, and live peer deliveries.'}
          </p>
          <TimeRangePills value={timeRange} onChange={setTimeRange} />
        </div>

        {/* ── Main Content Body ─────────────────────────────────── */}
        {loading ? (
          <DashboardSkeleton />
        ) : isSellerAccount && viewMode === 'seller' ? (
          <SellerStudioView
            user={user}
            isSellerVerified={isSellerVerified}
            sellerOrders={sellerOrders}
            allOrdersInPeriod={filteredOrders}
            myServices={myServices}
            myPayouts={myPayouts}
            timeRange={timeRange}
            togglingId={togglingId}
            onToggleServiceActive={handleToggleServiceActive}
            onRequestDeleteService={setConfirmDelete}
          />
        ) : (
          <StudentDashboardView
            user={user}
            buyerOrders={buyerOrders}
            mySendiYouPosts={mySendiYouPosts}
            timeRange={timeRange}
            isStudentOnly={!isSellerAccount}
            onRequestDeleteService={setConfirmDelete}
          />
        )}
      </div>

      {/* ── Delete Service Confirmation Modal (DESIGN.md v2.0) ─── */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(17, 24, 39, 0.45)', backdropFilter: 'blur(4px)' }}
          onClick={() => !deletingId && setConfirmDelete(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              padding: '28px',
              width: '100%',
              maxWidth: '400px',
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.18)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '10px',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#DC2626',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle style={{ width: 20, height: 20 }} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Delete listing?
                </h3>
                <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '2px 0 0 0' }}>
                  This action cannot be undone
                </p>
              </div>
            </div>

            <p style={{ fontSize: '14px', color: '#4B5563', lineHeight: 1.55, margin: '0 0 22px 0' }}>
              Are you sure you want to permanently remove{' '}
              <strong style={{ color: '#111827', fontWeight: 600 }}>{confirmDelete.title}</strong> from Cosen?
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmDelete(null)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontFamily: FONT_STACK,
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === confirmDelete._id}
                onClick={() => handleDeleteService(confirmDelete)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontFamily: FONT_STACK,
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: deletingId ? 'wait' : 'pointer',
                  opacity: deletingId === confirmDelete._id ? 0.65 : 1,
                }}
              >
                {deletingId === confirmDelete._id ? 'Deleting…' : 'Delete Listing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
