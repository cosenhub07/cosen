import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star, Clock, RefreshCw, Shield, ChevronRight, MessageCircle, Loader, AlertCircle, Trophy, Heart, Eye, EyeOff, Pencil, Trash2, PauseCircle, PlayCircle, AlertTriangle } from 'lucide-react';
import useRazorpay from '../hooks/useRazorpay';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import LottieUrlRenderer from '../components/LottieUrlRenderer';
import LottieLoader from '../components/LottieLoader';
import ReviewSection from '../components/reviews/ReviewSection';
import ErrorState from '../components/errors/ErrorState';

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const openCheckout = useRazorpay();

  const [service, setService]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [fetchErrorStatus, setFetchErrorStatus] = useState(null);

  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError]     = useState('');
  const [requirements, setRequirements] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [acceptLoading, setAcceptLoading] = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [removingService, setRemovingService] = useState(false);
  const [manageMsg, setManageMsg] = useState(null); // { type: 'success'|'error', text }

  // ── Fetch service from API ──────────────────────────────
  const fetchService = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setFetchError('');
    setFetchErrorStatus(null);
    try {
      const { data } = await api.get(`/services/${id}`);
      if (data.success) {
        setService(data.service);
      } else {
        setFetchErrorStatus(404);
        setFetchError('Service not found.');
      }
    } catch (err) {
      const status = err.response?.status || null;
      setFetchErrorStatus(status);
      setFetchError(err.response?.data?.message || 'Failed to load service. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchService();
  }, [fetchService]);

  // ── Loading state ───────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-20 flex items-center justify-center">
        <LottieLoader size={120} text="Loading service details..." />
      </div>
    );
  }

  // ── Error / Not found state ─────────────────────────────
  if (fetchError || !service) {
    const isNotFound = fetchErrorStatus === 404 || fetchErrorStatus === 400 || (!fetchErrorStatus && !fetchError);
    if (isNotFound) {
      return (
        <ErrorState
          variant="not-found-resource"
          badge="404 · Service not found"
          title="This service is no longer available."
          description={fetchError || 'This service does not exist or may have been removed by the student.'}
          primaryAction={{ label: 'Browse Services', to: '/browse' }}
        />
      );
    }
    return (
      <ErrorState
        variant="network"
        title="Couldn't load this service."
        description={fetchError}
        onRetry={fetchService}
        secondaryAction={{ label: 'Browse Services', to: '/browse' }}
      />
    );
  }

  // ── Negotiation handler ─────────────────────────────────
  const handleRequestNegotiation = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setPayLoading(true);
    setPayError('');

    try {
      const { data } = await api.post('/orders', {
        serviceId: service._id || service.id,
        requirements: requirements.trim(),
      });

      if (data.success) {
        navigate(`/orders/${data.order._id || data.order.id}`);
      } else {
        setPayError(data.message || 'Could not request service.');
      }
    } catch (err) {
      setPayError(err.response?.data?.message || 'Failed to request service.');
    } finally {
      setPayLoading(false);
    }
  };

  // ── Payment handler ─────────────────────────────────────
  const handleOrderNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setPayLoading(true);
    setPayError('');

    try {
      // Step 1: Create Razorpay order on backend
      const { data } = await api.post('/payments/create-order', {
        serviceId:    service._id || service.id,
        requirements: requirements.trim(),
      });

      if (!data.success) {
        setPayError(data.message || 'Could not initiate payment.');
        setPayLoading(false);
        return;
      }

      setPayLoading(false);

      // Step 2: Open Razorpay checkout popup
      openCheckout({
        options: {
          key:         data.keyId,
          amount:      data.amount,
          currency:    data.currency,
          order_id:    data.razorpayOrderId,
          name:        'Cosen Marketplace',
          description: data.serviceTitle,
          image:       '/cosen_brand_logo.svg',
          prefill: {
            name:  user.name,
            email: user.email,
          },
          notes: { serviceId: service._id || service.id },
        },

        // Step 3: Verify payment on backend → create DB order
        onSuccess: async (response) => {
          setPayLoading(true);
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              serviceId:           service._id || service.id,
              requirements:        requirements.trim(),
            });

            if (verifyRes.data.success) {
              navigate('/payment-success', {
                state: { order: verifyRes.data.order, paymentId: response.razorpay_payment_id },
              });
            } else {
              setPayError('Payment made but verification failed. Please contact support.');
            }
          } catch {
            setPayError('Payment made but verification failed. Please contact support.');
          } finally {
            setPayLoading(false);
          }
        },

        onDismiss: () => {
          setPayLoading(false);
          setPayError('Payment was cancelled. You have not been charged.');
        },
      });
    } catch (err) {
      setPayLoading(false);
      setPayError(err.response?.data?.message || 'Payment initiation failed. Please try again.');
    }
  };
  const sellerId      = service.seller?._id;
  const sellerAvatar  = service.seller?.avatar?.url;
  const sellerInitials = service.seller?.name
    ?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';

  const isPlayground = service?.category === 'Playground';
  const isSendiYou   = service?.category === 'SendiYou';

  // Gender gating: check if the current user can accept this SendiYou post
  const canAcceptSendiYou = () => {
    if (!isSendiYou) return true;
    const preferred = service.preferredGender;
    if (!preferred || preferred === 'Any') return true;
    return user?.gender === preferred;
  };

  const handleAcceptSendiYou = async () => {
    if (!user?.gender) {
      setPayError('Please set your gender in your profile before accepting a SendiYou connection.');
      return;
    }
    if (!canAcceptSendiYou()) {
      setPayError(`This connection is looking for a ${service.preferredGender} match. Your gender doesn't match.`);
      return;
    }
    setAcceptLoading(true);
    setPayError('');
    try {
      const { data } = await api.post(`/sendiyou/${service._id || service.id}/accept`);
      if (data.success || data.orderId) {
        navigate(`/orders/${data.orderId}`);
      }
    } catch (err) {
      // If already joined, redirect to the existing order
      if (err.response?.data?.orderId) {
        navigate(`/orders/${err.response.data.orderId}`);
        return;
      }
      setPayError(err.response?.data?.message || 'Failed to accept connection.');
    } finally {
      setAcceptLoading(false);
    }
  };
  let gameName = '';
  let bookedCampus = 'No';
  let locationVal = '';
  let playerCountVal = '';
  let cleanDesc = service?.description || '';

  if (isPlayground && cleanDesc) {
    const gameMatch = cleanDesc.match(/🎮 \*\*Game Name:\*\* (.*)/);
    const bookedMatch = cleanDesc.match(/🏟️ \*\*Campus Ground Booked:\*\* (Yes|No)/i);
    const locMatch = cleanDesc.match(/📍 \*\*Location:\*\* (.*)/);
    const countMatch = cleanDesc.match(/👥 \*\*Team Size:\*\* (\d+) members/);

    if (gameMatch) gameName = gameMatch[1];
    if (bookedMatch) bookedCampus = bookedMatch[1];
    if (locMatch) locationVal = locMatch[1];
    if (countMatch) playerCountVal = countMatch[1];

    cleanDesc = cleanDesc
      .replace(/🎮 \*\*Game Name:\*\* .*/, '')
      .replace(/🏟️ \*\*Campus Ground Booked:\*\* .*/, '')
      .replace(/📍 \*\*Location:\*\* .*/, '')
      .replace(/👥 \*\*Team Size:\*\* .*/, '')
      .trim();
  }

  const isOwnService = Boolean(
    user &&
      (user._id === service.sellerId ||
        user.id === service.sellerId ||
        user._id === service.seller?._id)
  );

  const handleToggleListingActive = async () => {
    setTogglingActive(true);
    setManageMsg(null);
    try {
      const { data } = await api.patch(`/services/${service._id || service.id}/toggle-active`);
      if (data?.service) {
        setService(data.service);
        setManageMsg({ type: 'success', text: data.message });
      }
    } catch (err) {
      setManageMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not update listing visibility.',
      });
    } finally {
      setTogglingActive(false);
    }
  };

  const handleRemoveOwnService = async () => {
    setRemovingService(true);
    setManageMsg(null);
    try {
      await api.delete(`/services/${service._id || service.id}`);
      setShowRemoveModal(false);
      navigate('/dashboard');
    } catch (err) {
      setShowRemoveModal(false);
      setManageMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Failed to remove service. Make sure no active orders are in progress.',
      });
    } finally {
      setRemovingService(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pt-20">
      {/* Breadcrumb */}
      <div className="bg-stripe-bg border-b border-stripe-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3 flex items-center gap-2 text-sm text-stripe-muted">
          <Link to="/browse" className="hover:text-stripe-purple transition-colors">Browse</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-stripe-purple font-medium">{service.category}</span>
          <ChevronRight className="h-3 w-3" />
          <span className="text-stripe-slate font-medium truncate">{service.title}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-12">

          {/* ── Left: Service Details ── */}
          <div className="flex-1 min-w-0">
            {/* Category + Rating */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-stripe-purple/10 text-stripe-purple">
                {service.category}
              </span>
              {service.subCategory && (
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                  {service.subCategory}
                </span>
              )}
              {service.rating > 0 && (
                <div className="flex items-center gap-1 text-sm">
                  {[...Array(Math.round(service.rating))].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="font-semibold text-stripe-slate ml-1">{service.rating}</span>
                  <span className="text-stripe-muted">({service.reviewCount || 0} reviews)</span>
                </div>
              )}
            </div>

            <h1 className="font-display font-bold text-stripe-slate text-3xl lg:text-4xl mb-6 leading-tight">
              {service.title}
            </h1>

            {/* Image / Banner — click avatar or name to go to profile */}
            <div className="w-full h-72 rounded-2xl flex items-center justify-center mb-8 overflow-hidden relative"
              style={{ background: isSendiYou ? 'linear-gradient(135deg, #EC489920, #F43F5E40)' : 'linear-gradient(135deg, #635BFF20, #635BFF60)' }}>

              {/* Seller avatar (clickable unless identity hidden) */}
              {isSendiYou && service.identityHidden ? (
                service.coverImageUrl && service.coverImageUrl.endsWith('.json') ? (
                  <div className="w-24 h-24 rounded-3xl bg-white border border-pink-200 flex items-center justify-center shadow-stripe-card ring-4 ring-white/60 overflow-hidden p-2">
                    <LottieUrlRenderer url={service.coverImageUrl} className="w-full h-full" />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-3xl bg-pink-100 border border-pink-200 flex items-center justify-center text-pink-500 shadow-stripe-card ring-4 ring-white/60">
                    <EyeOff className="h-10 w-10" />
                  </div>
                )
              ) : (
                <Link to={`/profile/${sellerId}`} className="group" title={`View ${service.seller?.name}'s profile`}>
                  {sellerAvatar ? (
                    <img
                      src={sellerAvatar}
                      alt={service.seller?.name}
                      className="w-24 h-24 rounded-3xl object-cover shadow-stripe-card ring-4 ring-white/60 group-hover:ring-stripe-purple/60 transition-all"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-3xl bg-stripe-purple flex items-center justify-center text-white text-4xl font-bold shadow-stripe-card ring-4 ring-white/60 group-hover:ring-stripe-purple/60 transition-all">
                      {sellerInitials}
                    </div>
                  )}
                </Link>
              )}

              {/* Seller name chip (clickable unless identity hidden) */}
              {isSendiYou && service.identityHidden ? (
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-xl px-4 py-2 shadow-stripe-card-sm">
                  <p className="text-xs text-stripe-muted">{service.category}</p>
                  <p className="text-sm font-semibold text-pink-600 flex items-center gap-1">
                    <EyeOff className="h-3.5 w-3.5" /> {service.displayName || 'Anonymous'}
                  </p>
                </div>
              ) : (
                <Link
                  to={`/profile/${sellerId}`}
                  className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-xl px-4 py-2 shadow-stripe-card-sm hover:bg-white transition-colors"
                >
                  <p className="text-xs text-stripe-muted">{service.category}</p>
                  <p className="text-sm font-semibold text-stripe-purple">{service.seller?.name || 'Campus Expert'}</p>
                </Link>
              )}
            </div>

            {/* Playground Match Info Card */}
            {isPlayground && (
              <div className="bg-amber-50/50 border border-amber-200/60 p-6 rounded-2xl mb-8">
                <h3 className="font-display font-bold text-amber-800 text-lg flex items-center gap-2 mb-4">
                  <Trophy className="h-5 w-5 text-amber-600" />
                  <span>Playground Match Details</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white p-3.5 rounded-xl border border-amber-100 flex items-center gap-3">
                    <span className="text-2xl">🎮</span>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-stripe-muted tracking-wider">Game / Sport</div>
                      <div className="text-sm font-bold text-stripe-slate">{gameName || 'Not specified'}</div>
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-amber-100 flex items-center gap-3">
                    <span className="text-2xl">👥</span>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-stripe-muted tracking-wider">Team Size</div>
                      <div className="text-sm font-bold text-stripe-slate">{playerCountVal ? `${playerCountVal} Players` : 'Not specified'}</div>
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-amber-100 flex items-center gap-3">
                    <span className="text-2xl">📍</span>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-stripe-muted tracking-wider">Location / Venue</div>
                      <div className="text-sm font-bold text-stripe-slate">{locationVal || 'Not specified'}</div>
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-amber-100 flex items-center gap-3">
                    <span className="text-2xl">🏟️</span>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-stripe-muted tracking-wider">Campus Booking</div>
                      <div className="text-sm font-bold text-stripe-slate flex items-center gap-1">
                        {bookedCampus.toLowerCase() === 'yes' ? (
                          <span className="text-emerald-600 flex items-center gap-1 font-bold">✓ Campus Booked</span>
                        ) : (
                          <span className="text-slate-500 font-medium">Booking Pending / No</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            <h2 className="font-bold text-stripe-slate text-xl mb-3">About This Match / Service</h2>
            <p className="text-stripe-steel leading-relaxed mb-10 whitespace-pre-wrap">{cleanDesc}</p>

            {/* Portfolio / Past Work Samples (Art & Design) */}
            {service.portfolioImages?.length > 0 && (
              <div className="mb-10">
                <h2 className="font-bold text-stripe-slate text-xl mb-1">Past Work Samples</h2>
                <p className="text-sm text-stripe-muted mb-4">Examples of previous work by this seller</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {service.portfolioImages.map((url, idx) => {
                    const isVideo = url.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) || url.includes('/video/upload/');
                    return (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer"
                        className="group relative block rounded-xl overflow-hidden border border-stripe-border aspect-video hover:shadow-lg transition-shadow">
                        {isVideo ? (
                          <video src={url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" controls={false} muted loop playsInline autoPlay />
                        ) : (
                          <img src={url} alt={`Work sample ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        )}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 py-1 rounded-full">View full</span>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tags */}
            {service.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-10">
                {service.tags.map(tag => (
                  <span key={tag}
                    className="text-xs font-semibold px-3 py-1.5 rounded-full"
                    style={{ background: '#635BFF15', color: '#635BFF' }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}


            {/* Feature pills */}
            {!isSendiYou && (() => {
              const pills = [
                ...(isPlayground ? [] : [{ icon: Clock,     label: `${service.deliveryDays}-day delivery` }]),
                ...(service.category === 'Study Helper' ? [{ icon: RefreshCw, label: '3 revisions' }] : []),
                { icon: Shield,    label: 'Escrow protected' },
              ];
              return (
                <div className={`grid ${pills.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-4 mb-10`}>
                  {pills.map(({ icon: Icon, label }, i) => (
                    <div key={i} className="stripe-card p-4 flex flex-col items-center text-center gap-2">
                      <Icon className="h-5 w-5 text-stripe-purple" />
                      <span className="text-sm font-medium text-stripe-steel">{label}</span>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Verified Student Reviews & Rating Breakdown */}
            {!isSendiYou && (
              <div className="pt-8 border-t border-stripe-border">
                <ReviewSection
                  mode="service"
                  targetId={service._id || service.id}
                  sellerId={sellerId || service.sellerId}
                  title="Student Reviews & Ratings"
                />
              </div>
            )}
          </div>

          {/* ── Right: Order Sidebar ── */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="stripe-card p-6 sticky top-24">
              {/* Price */}
              {isSendiYou ? (
                <div className="mb-5 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-2xl p-4.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-pink-100 font-bold uppercase tracking-wider">Category</p>
                      <p className="text-base font-bold flex items-center gap-1">
                        <Heart className="h-4 w-4 fill-white" /> SendiYou Match
                      </p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/20">
                      Free Post
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-bold text-stripe-slate">
                      ₹{Number(service.price).toLocaleString('en-IN')}
                    </span>
                    <span className="text-stripe-muted">/ session</span>
                  </div>
                  <div className="flex items-center justify-between mb-5">
                    <p className="text-stripe-muted text-sm">
                      {service.deliveryDays}-day delivery{service.category === 'Study Helper' && ' · 3 revisions included'}
                    </p>
                    {service.isNegotiable && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md border border-amber-200">
                        Negotiable
                      </span>
                    )}
                  </div>
                </>
              )}

              {/* ── OWNER MANAGEMENT PANEL (Shown when viewing your own service) ── */}
              {isOwnService ? (
                <div style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 13px',
                      borderRadius: '11px',
                      backgroundColor: service.isActive !== false ? '#ECFDF5' : '#FFFBEB',
                      border: `1px solid ${service.isActive !== false ? '#A7F3D0' : '#FDE68A'}`,
                      marginBottom: '14px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: service.isActive !== false ? '#047857' : '#B45309',
                      }}
                    >
                      {service.isActive !== false ? '● Live on Campus Browse' : '⏸ Paused · Hidden from Browse'}
                    </span>
                  </div>

                  {manageMsg && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        lineHeight: 1.45,
                        marginBottom: '12px',
                        backgroundColor: manageMsg.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                        border: `1px solid ${manageMsg.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
                        color: manageMsg.type === 'success' ? '#065F46' : '#991B1B',
                      }}
                    >
                      {manageMsg.text}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    {!isSendiYou && (
                      <Link
                        to={`/services/new?edit=${service._id || service.id}`}
                        style={{
                          height: '42px',
                          borderRadius: '10px',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '7px',
                          textDecoration: 'none',
                        }}
                      >
                        <Pencil style={{ width: 15, height: 15 }} /> Edit Service Details
                      </Link>
                    )}

                    {!isSendiYou && (
                      <button
                        type="button"
                        disabled={togglingActive}
                        onClick={handleToggleListingActive}
                        style={{
                          height: '42px',
                          borderRadius: '10px',
                          border: '1px solid #D1D5DB',
                          backgroundColor: '#FFFFFF',
                          color: '#111827',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '7px',
                          cursor: togglingActive ? 'wait' : 'pointer',
                        }}
                      >
                        {togglingActive ? (
                          <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                        ) : service.isActive !== false ? (
                          <>
                            <PauseCircle style={{ width: 15, height: 15, color: '#D97706' }} /> Pause Listing
                          </>
                        ) : (
                          <>
                            <PlayCircle style={{ width: 15, height: 15, color: '#059669' }} /> Resume Listing
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowRemoveModal(true)}
                      style={{
                        height: '42px',
                        borderRadius: '10px',
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 style={{ width: 15, height: 15 }} /> Remove from Platform
                    </button>
                  </div>
                </div>
              ) : (
              <>
              {/* SendiYou Info Panel */}
              {isSendiYou && (
                <div className="bg-pink-50/40 border border-pink-100 rounded-xl p-4 mb-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs border-b border-pink-100/60 pb-2">
                    <span className="text-stripe-muted font-medium">Looking for</span>
                    <span className="font-bold px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700">
                      {service.preferredGender === 'Any' ? 'Any Gender ⚧' : `${service.preferredGender} Only 👤`}
                    </span>
                  </div>

                  {/* Group Size Indicator */}
                  {service.groupSize > 1 && (
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-stripe-muted font-medium">👥 Group Connection</span>
                      <span className="font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
                        Up to {service.groupSize} students
                      </span>
                    </div>
                  )}

                  {service.identityHidden ? (
                    <div className="flex items-center gap-2 text-[11px] text-rose-600 font-semibold">
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Poster's profile is hidden 🔒</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px] text-emerald-600 font-semibold">
                      <Eye className="h-3.5 w-3.5" />
                      <span>Poster's profile is public 🔓</span>
                    </div>
                  )}
                  <div className="text-[11px] text-stripe-muted italic pt-1 leading-normal">
                    {service.groupSize > 1
                      ? `Up to ${service.groupSize} students can join and chat together. Chat expires after 7 days.`
                      : 'Matches expire after 7 days once accepted. Profile reveal is mutual.'}
                  </div>
                </div>
              )}

              {/* Requirements input */}
              {!isSendiYou && (
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-stripe-slate mb-1.5">
                    Your requirements <span className="text-stripe-muted font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="service-requirements"
                    rows={3}
                    className="stripe-input resize-none"
                    placeholder="Describe what you need help with..."
                    value={requirements}
                    onChange={e => setRequirements(e.target.value)}
                  />
                </div>
              )}

              {/* Error */}
              {payError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2.5 mb-4 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  {payError}
                </div>
              )}

              {/* CTA Button */}
              {isSendiYou ? (
                <button
                  id="service-accept-connection"
                  onClick={handleAcceptSendiYou}
                  disabled={acceptLoading || (user && (user._id === service.sellerId || user.id === service.sellerId))}
                  className="btn-primary w-full justify-center py-3.5 mb-3 text-white transition-all shadow-md active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
                  style={{ background: 'linear-gradient(135deg, #EC4899, #F43F5E)' }}
                >
                  {acceptLoading ? (
                    <><Loader className="h-4 w-4 animate-spin" /> Accepting...</>
                  ) : (
                    <><Heart className="h-4 w-4 fill-white shrink-0 mr-1.5 animate-pulse" /> Accept Connection</>
                  )}
                </button>
              ) : (
                <>
                  {service.isNegotiable ? (
                    <button
                      id="service-negotiate"
                      onClick={handleRequestNegotiation}
                      disabled={payLoading || (user && (user._id === service.sellerId || user.id === service.sellerId))}
                      className="btn-primary w-full justify-center py-3.5 mb-3 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {payLoading ? <><Loader className="h-4 w-4 animate-spin" /> Processing...</> : 'Request Service & Negotiate'}
                    </button>
                  ) : (
                    <div className="space-y-2.5 mb-3">
                      {/* Option 1: Razorpay — Coming Soon */}
                      <button
                        disabled
                        className="w-full flex items-center gap-3 p-3.5 rounded-xl border-2 border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed relative"
                      >
                        <div className="w-10 h-10 rounded-lg bg-slate-200 flex items-center justify-center shrink-0">
                          <Shield className="h-5 w-5 text-slate-400" />
                        </div>
                        <div className="text-left flex-1">
                          <div className="text-sm font-bold text-slate-400">Pay with Razorpay</div>
                          <div className="text-[10px] text-slate-400">Secure automated payment</div>
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full border border-amber-200">
                          Coming Soon
                        </span>
                      </button>

                      {/* Option 2: Manual UPI — Active */}
                      <button
                        id="service-order-manual"
                        onClick={async () => {
                          if (!user) { navigate('/login'); return; }
                          setPayLoading(true);
                          setPayError('');
                          try {
                            // Create order first
                            const { data } = await api.post('/orders', {
                              serviceId: service._id || service.id,
                              requirements: requirements.trim(),
                            });
                            if (data.success) {
                              const orderId = data.order._id || data.order.id;
                              // Then mark it as manual payment
                              await api.put(`/orders/${orderId}/choose-manual-payment`);
                              navigate(`/orders/${orderId}`);
                            } else {
                              setPayError(data.message || 'Could not create order.');
                            }
                          } catch (err) {
                            setPayError(err.response?.data?.message || 'Failed to create order.');
                          } finally {
                            setPayLoading(false);
                          }
                        }}
                        disabled={payLoading || (user && (user._id === service.sellerId || user.id === service.sellerId))}
                        className="w-full flex items-center gap-3 p-3.5 rounded-xl border-2 border-stripe-purple/40 bg-stripe-purple/5 hover:bg-stripe-purple/10 hover:border-stripe-purple/60 transition-all disabled:opacity-60 disabled:cursor-not-allowed group"
                      >
                        <div className="w-10 h-10 rounded-lg bg-stripe-purple/15 flex items-center justify-center shrink-0 group-hover:bg-stripe-purple/25 transition-colors">
                          <span className="text-lg">📱</span>
                        </div>
                        <div className="text-left flex-1">
                          <div className="text-sm font-bold text-stripe-slate">Pay Manually via UPI</div>
                          <div className="text-[10px] text-stripe-muted">Pay directly to seller's UPI ID</div>
                        </div>
                        {payLoading ? (
                          <Loader className="h-4 w-4 animate-spin text-stripe-purple" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-stripe-purple opacity-60 group-hover:opacity-100 transition-opacity" />
                        )}
                      </button>
                    </div>
                  )}


                  <button
                    id="service-contact"
                    className="btn-outline w-full justify-center py-3 gap-2"
                    disabled={chatLoading}
                    onClick={async () => {
                      if (!user) { navigate('/login'); return; }
                      setChatLoading(true);
                      try {
                        const sellerId = service.seller?._id || service.sellerId;
                        const { data } = await api.post('/conversations/start', { recipientId: sellerId });
                        navigate('/messages', { state: { conversationId: data.conversation.id } });
                      } catch {
                        navigate('/messages');
                      } finally {
                        setChatLoading(false);
                      }
                    }}
                  >
                    {chatLoading
                      ? <><Loader className="h-4 w-4 animate-spin" /> Opening chat…</>
                      : <><MessageCircle className="h-4 w-4" /> Contact Seller</>}
                  </button>
                </>
              )}

              {/* Escrow note & Razorpay badge */}
              {!isSendiYou && (
                <>
                  <div className="flex items-center gap-2 justify-center mt-4 text-xs text-stripe-muted">
                    <Shield className="h-3.5 w-3.5 text-stripe-purple" />
                    Funds held securely until you confirm delivery
                  </div>

                  <div className="flex items-center justify-center gap-1.5 mt-3">
                    <span className="text-xs text-stripe-muted">Secured by</span>
                    <span className="text-xs font-bold" style={{ color: '#072654' }}>Razorpay</span>
                  </div>
                </>
              )}
              </>
              )}

              <hr className="border-stripe-border my-6" />

              {/* Seller info */}
              {service.seller && (
                isSendiYou && service.identityHidden ? (
                  <>
                    <h4 className="font-semibold text-stripe-slate mb-3 text-sm">About the Poster</h4>
                    <div className="flex items-center gap-3 mb-4 bg-pink-50/50 border border-pink-100 p-3 rounded-xl">
                      <div className="shrink-0 w-12 h-12 rounded-full bg-pink-100 border border-pink-200 flex items-center justify-center text-pink-500">
                        <EyeOff className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-pink-600 flex items-center gap-1">
                          {service.displayName || 'Anonymous Student'}
                        </div>
                        <div className="text-xs text-stripe-muted">
                          Identity Hidden 🔒
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-stripe-muted text-center italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      This user chose to post anonymously. You can request to reveal identities mutually once you accept the connection.
                    </div>
                  </>
                ) : (
                  <>
                    <h4 className="font-semibold text-stripe-slate mb-3 text-sm">About the Seller</h4>
                    <div className="flex items-center gap-3 mb-4">

                      {/* Avatar — clickable */}
                      <Link to={`/profile/${sellerId}`} className="shrink-0 group" title="View profile">
                        {sellerAvatar ? (
                          <img
                            src={sellerAvatar}
                            alt={service.seller.name}
                            className="w-12 h-12 rounded-full object-cover ring-2 ring-transparent group-hover:ring-stripe-purple transition-all"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-stripe-purple flex items-center justify-center text-white font-bold ring-2 ring-transparent group-hover:ring-stripe-purple transition-all">
                            {sellerInitials}
                          </div>
                        )}
                      </Link>

                      <div>
                        {/* Name — clickable */}
                        <Link
                          to={`/profile/${sellerId}`}
                          className="font-semibold text-stripe-slate hover:text-stripe-purple transition-colors"
                        >
                          {service.seller.name}
                        </Link>
                        <div className="text-xs text-stripe-muted">
                          {service.seller.department}
                          {service.seller.yearOfStudy ? ` · ${service.seller.yearOfStudy}` : ''}
                        </div>
                        {service.seller.rating > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span className="text-xs font-semibold text-stripe-slate">{Number(service.seller.rating).toFixed(1)}</span>
                            <span className="text-xs text-stripe-muted">
                              · {service.seller.reviewCount || 0} {service.seller.reviewCount === 1 ? 'review' : 'reviews'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/profile/${sellerId}`}
                      id="view-seller-profile"
                      className="btn-ghost text-sm justify-center w-full"
                    >
                      View full profile <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                )
              )}

            </div>
          </div>
        </div>
      </div>

      {/* ── Remove Service Confirmation Modal ── */}
      {showRemoveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(17, 24, 39, 0.48)', backdropFilter: 'blur(4px)' }}
          onClick={() => !removingService && setShowRemoveModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              padding: '28px',
              width: '100%',
              maxWidth: '400px',
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.2)',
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
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle style={{ width: 20, height: 20 }} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Remove service from Cosen?
                </h3>
                <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '2px 0 0' }}>
                  This permanently removes your listing
                </p>
              </div>
            </div>

            <p style={{ fontSize: '14px', color: '#4B5563', lineHeight: 1.55, margin: '0 0 22px' }}>
              Students will no longer be able to find or order{' '}
              <strong style={{ color: '#111827', fontWeight: 600 }}>{service.title}</strong>. If you only want a temporary break, use <strong>Pause Listing</strong> instead.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={removingService}
                onClick={() => setShowRemoveModal(false)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingService}
                onClick={handleRemoveOwnService}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: removingService ? 'wait' : 'pointer',
                  opacity: removingService ? 0.65 : 1,
                }}
              >
                {removingService ? 'Removing…' : 'Remove Service'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
