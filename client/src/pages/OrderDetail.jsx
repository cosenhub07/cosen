import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Send,
  Loader,
  Clock,
  CheckCircle,
  AlertTriangle,
  Shield,
  Check,
  MessageCircle,
  Star,
  Trophy,
  Heart,
  Eye,
  EyeOff,
  Timer,
  ChevronRight,
  ArrowLeft,
  Copy,
  ExternalLink,
  FileText,
  PackageCheck,
  Smartphone,
  X,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import useRazorpay from '../hooks/useRazorpay';
import api from '../lib/api';
import { ensureSharedSocket, subscribeOnlineUsers } from '../lib/socket';
import ChatMessageContent, { DeliveryStatusIcon } from '../components/chat/ChatMessageContent';
import LottieLoader from '../components/LottieLoader';
import OrderLifecycle from '../components/OrderLifecycle';
import PlaygroundLifecycle from '../components/PlaygroundLifecycle';
import ErrorState from '../components/errors/ErrorState';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MONO_STACK = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace";
const WA_GREEN = '#25D366';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent!',
};

function formatDayLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(d, now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

function WhatsAppIcon({ className = 'h-4 w-4', fill = 'currentColor' }) {
  return (
    <svg viewBox="0 0 24 24" fill={fill} className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const chatBottomRef = useRef(null);
  const socketRef = useRef(null);
  const inputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [connected, setConnected] = useState(false);
  const [isOtherPartyOnline, setIsOtherPartyOnline] = useState(false);

  // Mobile Tab State ('chat' | 'details')
  const [mobileTab, setMobileTab] = useState('chat');

  // Clipboard & Toast Feedback
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success' | 'error' | 'info', text }

  const showToast = useCallback((text, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ text, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Negotiation & Payment State
  const [negotiationPrice, setNegotiationPrice] = useState('');
  const [updatingPrice, setUpdatingPrice] = useState(false);
  const [priceSuccessMsg, setPriceSuccessMsg] = useState('');
  const [payLoading, setPayLoading] = useState(false);
  const [manualPayLoading, setManualPayLoading] = useState(false);
  const [sellerPayLoading, setSellerPayLoading] = useState(false);
  const openCheckout = useRazorpay();

  // Playground Voting State
  const [votingOutcome, setVotingOutcome] = useState(false);
  const [voteConflictError, setVoteConflictError] = useState('');

  // SendiYou Reveal & Countdown State
  const [revealLoading, setRevealLoading] = useState(false);
  const [myAlias, setMyAlias] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  /* ── Fetch order + messages ─────────────────────────── */
  const loadOrder = useCallback(async () => {
    if (!user || !id) return;
    setLoading(true);
    setError('');
    setErrorStatus(null);
    try {
      const [orderRes, msgRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get(`/messages/order/${id}`),
      ]);
      setOrder(orderRes.data.order);
      setMessages(msgRes.data.messages || []);
      setMyAlias(msgRes.data.myAlias || null);
    } catch (err) {
      setErrorStatus(err.response?.status || null);
      setError(err.response?.data?.message || 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  /* ── Shared Singleton Socket.io ─────────────────────── */
  useEffect(() => {
    if (!user || !order) return undefined;

    const currentUserId = user?._id || user?.id;
    const buyerId = order.buyer?._id || order.buyer?.id;
    const sellerId = order.seller?._id || order.seller?.id;
    const isGroupMember = (order.buyerIds || []).includes(currentUserId);
    const isBuyerSide = buyerId === currentUserId || isGroupMember;
    const otherPartyId = isBuyerSide ? sellerId : buyerId;

    const unsubPresence = subscribeOnlineUsers((onlineSet) => {
      if (otherPartyId) {
        setIsOtherPartyOnline(onlineSet.has(String(otherPartyId)));
      }
    });

    let cancelled = false;
    let sock = null;

    const onReceiveMessage = (msg) => {
      if (msg.orderId && msg.orderId !== id) return;
      const isSelfByAlias = Boolean(myAlias && msg.senderAlias === myAlias);
      const isSelfById = (msg.sender?._id || msg.senderId) === currentUserId;
      if (isSelfByAlias || isSelfById) return;

      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      if (sock) sock.emit('mark_order_seen', { orderId: id });
    };

    const onOrderSeen = ({ orderId }) => {
      if (orderId === id) {
        setMessages((prev) => prev.map((m) => ({ ...m, read: true })));
      }
    };

    const onRevealSync = async ({ orderId }) => {
      if (orderId !== id) return;
      try {
        const [orderRes, msgRes] = await Promise.all([
          api.get(`/orders/${id}`),
          api.get(`/messages/order/${id}`),
        ]);
        if (!cancelled) {
          setOrder(orderRes.data.order);
          setMessages(msgRes.data.messages || []);
          setMyAlias(msgRes.data.myAlias || null);
        }
      } catch {
        /* ignore */
      }
    };

    ensureSharedSocket(currentUserId).then((s) => {
      if (!s || cancelled) return;
      sock = s;
      socketRef.current = s;
      setConnected(s.connected);
      s.emit('join_order', id);
      s.on('receive_message', onReceiveMessage);
      s.on('order_seen', onOrderSeen);
      s.on('sendiyou_reveal_updated', onRevealSync);
    });

    return () => {
      cancelled = true;
      unsubPresence();
      if (sock) {
        sock.emit('leave_order', id);
        sock.off('receive_message', onReceiveMessage);
        sock.off('order_seen', onOrderSeen);
        sock.off('sendiyou_reveal_updated', onRevealSync);
      }
    };
  }, [id, user, order?._id, myAlias]);

  /* ── Auto-scroll chat ───────────────────────────────── */
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  /* ── SendiYou expiry countdown ──────────────────────── */
  useEffect(() => {
    if (!order?.service?.expiresAt) return undefined;
    const tick = () => {
      const diff = new Date(order.service.expiresAt) - Date.now();
      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(`${d}d ${h}h ${m}m`);
    };
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [order?.service?.expiresAt]);

  /* ── Send message ───────────────────────────────────── */
  const handleSend = async (e) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content || sending) return;

    setSending(true);
    setNewMessage('');
    inputRef.current?.focus();

    try {
      const { data } = await api.post(`/messages/order/${id}`, { content });
      if (data.success && data.message) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch {
      showToast('Failed to send message. Please check your connection.', 'error');
    } finally {
      setSending(false);
    }
  };

  /* ── Order status actions ───────────────────────────── */
  const updateStatus = async (action, payload = null) => {
    try {
      const { data } = await api.put(`/orders/${id}/${action}`, payload);
      if (data.success) {
        setOrder((prev) => ({
          ...prev,
          status: data.order.status,
          deliveryNote: data.order.deliveryNote ?? prev.deliveryNote,
          disputeReason: data.order.disputeReason ?? prev.disputeReason,
        }));
        if (action === 'deliver') {
          showToast('Order marked as delivered! Waiting for buyer approval.', 'success');
        } else if (action === 'complete') {
          showToast('Order completed and escrow released!', 'success');
          setShowReviewModal(true);
        } else if (action === 'dispute') {
          showToast('Dispute submitted. Cosen moderators will review this order.', 'info');
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to ${action} order.`, 'error');
    }
  };

  /* ── Review Submission ──────────────────────────────── */
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        orderId: id,
        rating: reviewRating,
        comment: reviewComment,
      });
      if (data.success) {
        setOrder((prev) => ({ ...prev, isReviewed: true, review: data.review }));
        setShowReviewModal(false);
        showToast('Thank you! Your review has been published.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  /* ── Negotiation: Set Final Price (Seller) ──────────── */
  const handleSetPrice = async () => {
    if (!negotiationPrice || Number(negotiationPrice) < 50) {
      showToast('Price must be at least ₹50.', 'error');
      return;
    }
    setUpdatingPrice(true);
    try {
      const { data } = await api.put(`/orders/${id}/set-price`, { price: negotiationPrice });
      if (data.success) {
        setOrder(data.order);
        setNegotiationPrice('');
        setPriceSuccessMsg('Price locked! Waiting for buyer payment.');
        setTimeout(() => setPriceSuccessMsg(''), 4000);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update price.', 'error');
    } finally {
      setUpdatingPrice(false);
    }
  };

  /* ── Pay Pending Order (Buyer via Razorpay) ─────────── */
  const handlePayPendingOrder = async () => {
    setPayLoading(true);
    try {
      const { data } = await api.post('/payments/create-order-for-pending', { orderId: id });
      if (!data.success) {
        showToast(data.message || 'Could not initiate payment.', 'error');
        setPayLoading(false);
        return;
      }

      setPayLoading(false);
      openCheckout({
        options: {
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          order_id: data.razorpayOrderId,
          name: 'Cosen Marketplace',
          description: `Payment for Order #${String(id).slice(-8)}`,
          prefill: { name: user.name, email: user.email },
          notes: { orderId: id },
        },
        onSuccess: async (response) => {
          setPayLoading(true);
          try {
            const verifyRes = await api.post('/payments/verify-pending', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: id,
            });
            if (verifyRes.data.success) {
              navigate('/payment-success', {
                state: { order: verifyRes.data.order, paymentId: response.razorpay_payment_id },
              });
            }
          } catch {
            showToast('Payment verification failed. Please contact support.', 'error');
          } finally {
            setPayLoading(false);
          }
        },
        onDismiss: () => {
          setPayLoading(false);
        },
      });
    } catch (err) {
      setPayLoading(false);
      showToast(err.response?.data?.message || 'Payment initiation failed.', 'error');
    }
  };

  /* ── Seller Entry Fee Escrow Payment (Playground) ──── */
  const handleSellerPayEscrow = async () => {
    setSellerPayLoading(true);
    try {
      const { data } = await api.post('/payments/create-order-seller', { orderId: id });
      if (!data.success) {
        showToast(data.message || 'Could not initiate host payment.', 'error');
        setSellerPayLoading(false);
        return;
      }

      setSellerPayLoading(false);
      openCheckout({
        options: {
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          order_id: data.razorpayOrderId,
          name: 'Cosen Playground Escrow',
          description: `Entry Fee Escrow Match #${String(id).slice(-8)}`,
          prefill: { name: user.name, email: user.email },
          notes: { orderId: id },
        },
        onSuccess: async (response) => {
          setSellerPayLoading(true);
          try {
            const verifyRes = await api.post('/payments/verify-seller', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: id,
            });
            if (verifyRes.data.success) {
              const orderRes = await api.get(`/orders/${id}`);
              setOrder(orderRes.data.order);
              showToast('Entry fee verified! Match is now live!', 'success');
            }
          } catch {
            showToast('Host payment verification failed. Please contact support.', 'error');
          } finally {
            setSellerPayLoading(false);
          }
        },
        onDismiss: () => {
          setSellerPayLoading(false);
        },
      });
    } catch (err) {
      setSellerPayLoading(false);
      showToast(err.response?.data?.message || 'Host payment initiation failed.', 'error');
    }
  };

  /* ── Match Outcome Voting (Playground) ─────────────── */
  const voteMatchResult = async (choice) => {
    setVotingOutcome(true);
    setVoteConflictError('');
    try {
      const { data } = await api.put(`/orders/${id}/vote-result`, { choice });
      if (data.success) {
        setOrder(data.order);
        if (data.conflict) {
          setVoteConflictError('Both players selected the same outcome — votes were reset. Please select accurately.');
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit match result.', 'error');
    } finally {
      setVotingOutcome(false);
    }
  };

  /* ── SendiYou Reveal Toggle ────────────────────────── */
  const handleRevealToggle = async () => {
    setRevealLoading(true);
    try {
      const { data } = await api.put(`/sendiyou/order/${id}/reveal`);
      if (data.success) {
        setOrder(data.order);
        showToast('Profile visibility updated!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to toggle profile reveal.', 'error');
    } finally {
      setRevealLoading(false);
    }
  };

  /* ── Loading / Error States ────────────────────────── */
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#FAFAFA', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '64px' }}>
        <LottieLoader size={110} text="Loading order workspace..." />
      </div>
    );
  }

  if (error || !order) {
    if (errorStatus === 403) {
      return (
        <ErrorState
          variant="403"
          badge="403 · Private order room"
          title="This order room is private."
          description="Only the buyer, seller, or verified Cosen administrators involved in this order can view it."
          primaryAction={{ label: 'Go to Dashboard', to: '/dashboard' }}
        />
      );
    }
    if (errorStatus === 404 || errorStatus === 400) {
      return (
        <ErrorState
          variant="not-found-resource"
          badge="404 · Order not found"
          title="Order not found."
          description={error || "We couldn't find an order matching this link."}
          primaryAction={{ label: 'View My Orders', to: '/dashboard' }}
        />
      );
    }
    return (
      <ErrorState
        variant="network"
        title="Couldn't load order details."
        description={error || 'Please check your campus Wi-Fi connection and try again.'}
        onRetry={loadOrder}
        secondaryAction={{ label: 'Go to Dashboard', to: '/dashboard' }}
      />
    );
  }

  /* ── Derived Order Context ─────────────────────────── */
  const isGroupMember = (order.buyerIds || []).includes(user._id);
  const isBuyer = order.buyer?._id === user._id || isGroupMember;
  const otherParty = isBuyer ? order.seller : order.buyer;
  const isPlayground = order.service?.category === 'Playground';
  const isSendiYou = order.service?.category === 'SendiYou';

  const myVote = isBuyer ? order.buyerResult : order.sellerResult;
  const hasVoted = Boolean(myVote);
  const otherVote = isBuyer ? order.sellerResult : order.buyerResult;
  const hasOtherVoted = Boolean(otherVote);

  const revealedIds = order.revealedIds || [];
  const myRevealed = revealedIds.includes(user._id);
  const revealedOthers = revealedIds.filter((rid) => rid !== user._id);
  const sendiExpiresAt = order.service?.expiresAt;
  const isExpired = sendiExpiresAt && new Date(sendiExpiresAt) < new Date();

  const isOtherRevealedInSendiYou = !isSendiYou || revealedIds.includes(otherParty?._id) || (isBuyer && order.sellerRevealed);
  const canLinkPeerProfile = Boolean(otherParty?._id && isOtherRevealedInSendiYou);

  const buildWhatsApp = () => {
    if (!order || isSendiYou) return null;
    const targetPhone = otherParty?.phone;
    if (!targetPhone) return null;
    const serviceTitle = order.service?.title || 'Service';
    const text = encodeURIComponent(`Hi! I'm messaging regarding "${serviceTitle}" on Cosen 👋`);
    const phone = targetPhone.replace(/\D/g, '');
    return phone ? `https://wa.me/${phone}?text=${text}` : null;
  };
  const waLink = buildWhatsApp();

  const shortOrderId = String(order._id || id).slice(-8).toUpperCase();
  const serviceId = order.service?._id || order.service?.id;

  const statusStyles = {
    pending: {
      label: 'Pending',
      fg: '#4B5563',
      bg: '#F3F4F6',
      border: '#E5E7EB',
      icon: Clock,
    },
    pending_negotiation: {
      label: 'Negotiating Price',
      fg: '#B45309',
      bg: '#FFFBEB',
      border: '#FDE68A',
      icon: Clock,
    },
    inProgress: {
      label: 'In Progress',
      fg: '#4F46E5',
      bg: '#EEF2FF',
      border: '#E0E7FF',
      icon: Loader,
    },
    delivered: {
      label: 'Delivered',
      fg: '#0369A1',
      bg: '#F0F9FF',
      border: '#BAE6FD',
      icon: PackageCheck,
    },
    completed: {
      label: 'Completed',
      fg: '#059669',
      bg: '#ECFDF5',
      border: '#A7F3D0',
      icon: CheckCircle,
    },
    disputed: {
      label: 'Disputed',
      fg: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
      icon: AlertTriangle,
    },
  };
  const st = statusStyles[order.status] || statusStyles.pending;
  const StIcon = st.icon;

  // Highlight dot on mobile "Order & Payment" tab if user has a pending action in the sidebar
  const hasSidebarAction =
    order.status === 'pending_negotiation' ||
    (order.paymentMethod === 'manual' &&
      ((isBuyer && order.manualPaymentStatus === 'awaiting_payment') ||
        (!isBuyer && order.manualPaymentStatus === 'buyer_claimed_paid'))) ||
    (isPlayground &&
      ((!isBuyer && order.status === 'pending' && order.buyerPaid && !order.sellerPaid) ||
        (order.status === 'inProgress' && !hasVoted)));

  const handleCopyOrderId = () => {
    navigator.clipboard?.writeText(shortOrderId);
    setCopiedOrderId(true);
    setTimeout(() => setCopiedOrderId(false), 2000);
  };

  const handleCopyUpi = () => {
    if (!order.sellerUpiId) return;
    navigator.clipboard?.writeText(order.sellerUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const peerInitials =
    otherParty?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  const netAmount = isBuyer
    ? order.price
    : order.paymentMethod === 'manual' || order.status === 'pending_negotiation'
    ? order.price
    : order.sellerEarnings ?? order.price;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        paddingTop: '84px',
        paddingBottom: '48px',
      }}
    >
      {/* ── Non-Blocking Floating Toast ── */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '80px',
            right: '20px',
            zIndex: 9990,
            maxWidth: '380px',
            backgroundColor:
              toast.type === 'error' ? '#FEF2F2' : toast.type === 'success' ? '#ECFDF5' : '#111827',
            color:
              toast.type === 'error' ? '#991B1B' : toast.type === 'success' ? '#065F46' : '#FFFFFF',
            border:
              toast.type === 'error'
                ? '1px solid #FECACA'
                : toast.type === 'success'
                ? '1px solid #A7F3D0'
                : '1px solid #1F2937',
            borderRadius: '12px',
            padding: '12px 14px',
            fontSize: '13.5px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 12px 32px -8px rgba(0, 0, 0, 0.16)',
          }}
        >
          {toast.type === 'error' ? (
            <AlertTriangle style={{ width: 16, height: 16, color: '#DC2626', flexShrink: 0 }} />
          ) : (
            <CheckCircle
              style={{
                width: 16,
                height: 16,
                color: toast.type === 'success' ? '#059669' : '#34D399',
                flexShrink: 0,
              }}
            />
          )}
          <span style={{ flex: 1, lineHeight: 1.4 }}>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', opacity: 0.7, padding: 2 }}
          >
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
      )}

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 16px' }}>
        {/* ── Top Breadcrumb Row ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: 600,
              color: '#4B5563',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft style={{ width: 15, height: 15 }} />
            Back to Dashboard
          </Link>

          {serviceId && (
            <Link
              to={`/services/${serviceId}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '12.5px',
                fontWeight: 500,
                color: '#6B7280',
                textDecoration: 'none',
              }}
            >
              View service listing <ExternalLink style={{ width: 13, height: 13 }} />
            </Link>
          )}
        </div>

        {/* ── Order Workspace Header Card ── */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '16px',
            padding: '20px 24px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              {order.service?.category && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '2px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#F3F4F6',
                    color: '#374151',
                  }}
                >
                  {order.service.category}
                </span>
              )}
              <button
                type="button"
                onClick={handleCopyOrderId}
                title="Copy Order ID"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: '#FAFAFA',
                  fontFamily: MONO_STACK,
                  fontSize: '11.5px',
                  color: '#4B5563',
                  cursor: 'pointer',
                }}
              >
                #{shortOrderId}
                {copiedOrderId ? (
                  <Check style={{ width: 11, height: 11, color: '#059669' }} />
                ) : (
                  <Copy style={{ width: 11, height: 11, opacity: 0.65 }} />
                )}
              </button>
              {order.createdAt && (
                <span style={{ fontSize: '12.5px', color: '#9CA3AF' }}>
                  · Placed {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>

            <h1
              style={{
                fontFamily: FONT_STACK,
                fontSize: 'clamp(1.15rem, 2vw, 1.4rem)',
                fontWeight: 700,
                letterSpacing: '-0.025em',
                color: '#111827',
                margin: 0,
                lineHeight: 1.25,
              }}
            >
              {order.service?.title || 'Custom Campus Service'}
            </h1>
          </div>

          {/* Right Status + Amount Cluster */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'right', marginRight: '4px' }}>
              <div style={{ fontSize: '11px', fontWeight: 500, color: '#6B7280' }}>
                {isBuyer ? 'Order total' : 'Order value'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
                ₹{order.price?.toLocaleString('en-IN')}
              </div>
            </div>

            <div
              className="order-status-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 13px',
                borderRadius: '999px',
                backgroundColor: st.bg,
                border: `1px solid ${st.border}`,
                color: st.fg,
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              <StIcon style={{ width: 14, height: 14 }} className={order.status === 'inProgress' ? 'animate-spin' : ''} />
              {st.label}
            </div>
          </div>
        </div>

        {/* ── Lifecycle Stepper ── */}
        {!isSendiYou && !isPlayground && (
          <OrderLifecycle
            order={order}
            isBuyer={isBuyer}
            onUpdateStatus={updateStatus}
            onReview={() => setShowReviewModal(true)}
          />
        )}
        {isPlayground && <PlaygroundLifecycle order={order} isBuyer={isBuyer} />}

        {/* ── Mobile Section Switcher (< 1024px) ── */}
        <div className="flex lg:hidden mb-4 p-1 rounded-xl bg-white border border-gray-200">
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            style={{
              fontFamily: FONT_STACK,
              flex: 1,
              height: '38px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: mobileTab === 'chat' ? '#111827' : 'transparent',
              color: mobileTab === 'chat' ? '#FFFFFF' : '#4B5563',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <MessageCircle style={{ width: 15, height: 15 }} />
            Order Chat ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('details')}
            style={{
              fontFamily: FONT_STACK,
              flex: 1,
              height: '38px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: mobileTab === 'details' ? '#111827' : 'transparent',
              color: mobileTab === 'details' ? '#FFFFFF' : '#4B5563',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <FileText style={{ width: 15, height: 15 }} />
            Summary &amp; Payment
            {hasSidebarAction && (
              <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
            )}
          </button>
        </div>

        {/* ── Main Split-Pane Workspace ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
          {/* ══════════════════════════════════════════════════
              LEFT COLUMN: Real-Time Order Chat Room
             ══════════════════════════════════════════════════ */}
          <div
            className={`${mobileTab === 'details' ? 'hidden lg:flex' : 'flex'} flex-col w-full`}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '16px',
              overflow: 'hidden',
              height: 'clamp(500px, calc(100vh - 250px), 740px)',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
            }}
          >
            {/* Chat Header */}
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', minWidth: 0 }}>
                {/* Peer Avatar + Presence Dot */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  {isOtherRevealedInSendiYou && otherParty?.avatar?.url ? (
                    <img
                      src={otherParty.avatar.url}
                      alt={otherParty.name}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '1px solid #E5E7EB',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: isSendiYou ? '#EC4899' : '#111827',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13.5px',
                        fontWeight: 700,
                      }}
                    >
                      {peerInitials}
                    </div>
                  )}
                  <span
                    title={isOtherPartyOnline ? 'Online' : 'Offline'}
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      border: '2px solid #FFFFFF',
                      backgroundColor: isOtherPartyOnline ? '#10B981' : '#9CA3AF',
                    }}
                  />
                </div>

                {/* Name + Role / Status */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {canLinkPeerProfile ? (
                      <Link
                        to={`/profile/${otherParty._id}`}
                        style={{
                          fontSize: '14.5px',
                          fontWeight: 600,
                          color: '#111827',
                          textDecoration: 'none',
                        }}
                      >
                        {otherParty.name}
                      </Link>
                    ) : (
                      <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827' }}>
                        {otherParty?.name || 'Campus Peer'}
                      </span>
                    )}

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        backgroundColor: '#F3F4F6',
                        color: '#4B5563',
                      }}
                    >
                      {isSendiYou ? 'Incognito room' : isBuyer ? 'Seller' : 'Buyer'}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: '#6B7280', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '1px' }}>
                    <span>{isOtherPartyOnline ? 'Online now' : 'Offline'}</span>
                    {connected && (
                      <>
                        <span>·</span>
                        <span style={{ color: '#059669', fontWeight: 500 }}>Live chat</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Group Members Pill (when groupSize > 1) */}
                {order.service?.groupSize > 1 && order.buyerIds?.length > 0 && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #E5E7EB',
                      fontSize: '12px',
                      color: '#4B5563',
                      fontWeight: 500,
                    }}
                  >
                    <span>
                      👥 {order.buyerIds.length}/{order.service.groupSize} joined
                    </span>
                  </div>
                )}
              </div>

              {/* Direct WhatsApp Button */}
              {!isSendiYou && (
                waLink ? (
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Chat with ${otherParty?.name || 'peer'} on WhatsApp`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      height: '36px',
                      padding: '0 14px',
                      borderRadius: '10px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      color: '#047857',
                      fontSize: '13px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <WhatsAppIcon className="h-4 w-4" fill={WA_GREEN} />
                    WhatsApp
                  </a>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      color: '#9CA3AF',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #F3F4F6',
                      padding: '5px 10px',
                      borderRadius: '8px',
                    }}
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" fill="#9CA3AF" />
                    No phone linked
                  </span>
                )
              )}
            </div>

            {/* Messages Stream */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '20px',
                backgroundColor: '#FAFAFA',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {messages.length === 0 && (
                <div
                  style={{
                    margin: 'auto',
                    textAlign: 'center',
                    maxWidth: '300px',
                    padding: '32px 16px',
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '14px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                      color: '#6B7280',
                    }}
                  >
                    <MessageCircle style={{ width: 22, height: 22 }} />
                  </div>
                  <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                    Start the conversation
                  </div>
                  <p style={{ fontSize: '13px', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
                    {isSendiYou
                      ? 'Say hello! Your identity stays hidden unless you choose to reveal your profile.'
                      : 'Share project requirements, timeline updates, or deliverable links right here.'}
                  </p>
                </div>
              )}

              {messages.map((m, idx) => {
                const isMine =
                  Boolean(m.isMine) ||
                  (m.sender?._id || m.senderId) === user._id ||
                  Boolean(myAlias && m.senderAlias === myAlias);

                const curDay = formatDayLabel(m.createdAt);
                const prevDay = idx > 0 ? formatDayLabel(messages[idx - 1].createdAt) : null;
                const showDaySeparator = curDay && curDay !== prevDay;

                return (
                  <div key={m._id || idx}>
                    {showDaySeparator && (
                      <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 14px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: '#6B7280',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E5E7EB',
                            padding: '3px 11px',
                            borderRadius: '999px',
                          }}
                        >
                          {curDay}
                        </span>
                      </div>
                    )}

                    <div
                      className={`order-message-item flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#9CA3AF',
                          marginBottom: '4px',
                          padding: '0 4px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <span style={{ fontWeight: 500, color: '#6B7280' }}>
                          {isMine ? 'You' : m.sender?.name || m.senderAlias || otherParty?.name}
                        </span>
                        <span>·</span>
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMine && <DeliveryStatusIcon read={m.read} />}
                      </div>

                      <div
                        style={{
                          maxWidth: '76%',
                          padding: '10px 15px',
                          borderRadius: '16px',
                          borderBottomRightRadius: isMine ? '4px' : '16px',
                          borderBottomLeftRadius: !isMine ? '4px' : '16px',
                          backgroundColor: isMine ? '#111827' : '#FFFFFF',
                          color: isMine ? '#FFFFFF' : '#111827',
                          border: isMine ? '1px solid #111827' : '1px solid #E5E7EB',
                          fontSize: '14px',
                          lineHeight: 1.55,
                          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                        }}
                      >
                        <ChatMessageContent content={m.content} isMine={isMine} />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            {/* Composer Input */}
            <form
              onSubmit={handleSend}
              style={{
                padding: '14px 16px',
                backgroundColor: '#FFFFFF',
                borderTop: '1px solid #E5E7EB',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#FAFAFA',
                  border: '1px solid #D1D5DB',
                  borderRadius: '12px',
                  padding: '5px 6px 5px 14px',
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message…"
                  autoComplete="off"
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontFamily: FONT_STACK,
                    fontSize: '14px',
                    color: '#111827',
                    height: '36px',
                    minWidth: 0,
                  }}
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={!newMessage.trim() || sending}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: newMessage.trim() ? '#111827' : '#E5E7EB',
                    color: newMessage.trim() ? '#FFFFFF' : '#9CA3AF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: !newMessage.trim() || sending ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  {sending ? (
                    <Loader style={{ width: 16, height: 16 }} className="animate-spin" />
                  ) : (
                    <Send style={{ width: 15, height: 15 }} />
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* ══════════════════════════════════════════════════
              RIGHT COLUMN: Summary, Escrow, UPI & Context Cards
             ══════════════════════════════════════════════════ */}
          <div className={`${mobileTab === 'chat' ? 'hidden lg:flex' : 'flex'} flex-col gap-4 w-full`}>
            {/* 1. Primary Order Summary & Financial Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '16px',
                padding: '22px',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
              }}
            >
              <h3
                style={{
                  fontFamily: FONT_STACK,
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#111827',
                  margin: '0 0 16px',
                  letterSpacing: '-0.01em',
                }}
              >
                Order summary
              </h3>

              {/* Price Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', color: '#6B7280' }}>
                  <span>Service price</span>
                  <span style={{ fontWeight: 500, color: '#111827' }}>
                    ₹{order.price?.toLocaleString('en-IN')}
                  </span>
                </div>

                {!isBuyer && order.paymentMethod === 'razorpay' && order.status !== 'pending_negotiation' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', color: '#6B7280' }}>
                    <span>Platform fee</span>
                    <span style={{ fontWeight: 500, color: '#6B7280' }}>
                      − ₹{order.platformFee?.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {order.paymentMethod && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', color: '#6B7280' }}>
                    <span>Payment mode</span>
                    <span style={{ fontWeight: 500, color: '#111827' }}>
                      {order.paymentMethod === 'manual' ? 'Direct UPI' : 'Razorpay Escrow'}
                    </span>
                  </div>
                )}

                <div
                  style={{
                    borderTop: '1px solid #F3F4F6',
                    paddingTop: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                    {isBuyer ? 'Total amount' : 'Net earnings'}
                  </span>
                  <span style={{ fontSize: '17px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
                    ₹{netAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* ── Pay Pending Razorpay Order (if pending without manual flow) ── */}
              {!isPlayground && isBuyer && order.status === 'pending' && order.paymentMethod !== 'manual' && (
                <button
                  type="button"
                  onClick={handlePayPendingOrder}
                  disabled={payLoading}
                  style={{
                    fontFamily: FONT_STACK,
                    width: '100%',
                    height: '42px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: payLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginBottom: '16px',
                  }}
                >
                  {payLoading ? (
                    <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                  ) : (
                    <>
                      <Shield style={{ width: 15, height: 15 }} />
                      Complete Payment (₹{order.price?.toLocaleString('en-IN')})
                    </>
                  )}
                </button>
              )}

              {/* ── Negotiation Phase Panel ── */}
              {order.status === 'pending_negotiation' && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: '#FFFBEB',
                    border: '1px solid #FDE68A',
                    marginBottom: '16px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#92400E',
                      marginBottom: '6px',
                    }}
                  >
                    <AlertTriangle style={{ width: 15, height: 15, color: '#D97706' }} />
                    Negotiation phase
                  </div>

                  {isBuyer ? (
                    <div>
                      <p style={{ fontSize: '12.5px', color: '#B45309', margin: '0 0 12px', lineHeight: 1.5 }}>
                        Confirm project scope in chat. Once the price is agreed, choose your payment method below:
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <button
                          type="button"
                          disabled
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: '1px solid #E5E7EB',
                            backgroundColor: 'rgba(255,255,255,0.65)',
                            opacity: 0.6,
                            cursor: 'not-allowed',
                          }}
                        >
                          <Shield style={{ width: 15, height: 15, color: '#9CA3AF' }} />
                          <span style={{ flex: 1, textAlign: 'left', fontSize: '12.5px', fontWeight: 600, color: '#6B7280' }}>
                            Razorpay Checkout
                          </span>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 600,
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: '#F3F4F6',
                              color: '#6B7280',
                            }}
                          >
                            Soon
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            setManualPayLoading(true);
                            try {
                              await api.put(`/orders/${id}/choose-manual-payment`);
                              const orderRes = await api.get(`/orders/${id}`);
                              setOrder(orderRes.data.order);
                            } catch (err) {
                              showToast(err.response?.data?.message || 'Failed to select manual payment.', 'error');
                            } finally {
                              setManualPayLoading(false);
                            }
                          }}
                          disabled={manualPayLoading}
                          style={{
                            fontFamily: FONT_STACK,
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '11px 12px',
                            borderRadius: '10px',
                            border: '1px solid #111827',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            cursor: manualPayLoading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <Smartphone style={{ width: 16, height: 16, flexShrink: 0 }} />
                          <span style={{ flex: 1, textAlign: 'left', fontSize: '13px', fontWeight: 600 }}>
                            Pay via UPI (₹{order.price?.toLocaleString('en-IN')})
                          </span>
                          {manualPayLoading ? (
                            <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                          ) : (
                            <ChevronRight style={{ width: 15, height: 15 }} />
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p style={{ fontSize: '12.5px', color: '#B45309', margin: '0 0 10px', lineHeight: 1.5 }}>
                        Set the agreed final price (min ₹50) for the buyer to pay:
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                          <span
                            style={{
                              position: 'absolute',
                              left: '11px',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              color: '#6B7280',
                              fontWeight: 600,
                              fontSize: '13.5px',
                            }}
                          >
                            ₹
                          </span>
                          <input
                            type="number"
                            min={50}
                            placeholder="Amount"
                            value={negotiationPrice}
                            onChange={(e) => setNegotiationPrice(e.target.value)}
                            style={{
                              fontFamily: FONT_STACK,
                              width: '100%',
                              height: '38px',
                              padding: '0 10px 0 26px',
                              borderRadius: '9px',
                              border: '1px solid #D1D5DB',
                              backgroundColor: '#FFFFFF',
                              fontSize: '13.5px',
                              color: '#111827',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleSetPrice}
                          disabled={updatingPrice || !negotiationPrice}
                          style={{
                            fontFamily: FONT_STACK,
                            height: '38px',
                            padding: '0 14px',
                            borderRadius: '9px',
                            border: 'none',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: updatingPrice || !negotiationPrice ? 'not-allowed' : 'pointer',
                            opacity: updatingPrice || !negotiationPrice ? 0.55 : 1,
                          }}
                        >
                          {updatingPrice ? <Loader style={{ width: 14, height: 14 }} className="animate-spin" /> : 'Lock Price'}
                        </button>
                      </div>

                      {priceSuccessMsg && (
                        <div
                          style={{
                            marginTop: '10px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            color: '#065F46',
                            fontSize: '12px',
                            fontWeight: 500,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <CheckCircle style={{ width: 14, height: 14, flexShrink: 0 }} />
                          {priceSuccessMsg}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Manual UPI Handshake Panel ── */}
              {order.paymentMethod === 'manual' &&
                order.manualPaymentStatus &&
                !['completed', 'disputed', 'cancelled'].includes(order.status) && (
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #E5E7EB',
                      marginBottom: '16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#111827',
                        marginBottom: '12px',
                      }}
                    >
                      <Smartphone style={{ width: 15, height: 15, color: '#4F46E5' }} />
                      Direct UPI verification
                    </div>

                    {/* Buyer: awaiting_payment */}
                    {order.manualPaymentStatus === 'awaiting_payment' && isBuyer && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E5E7EB',
                            borderRadius: '10px',
                            padding: '12px',
                          }}
                        >
                          <div style={{ fontSize: '11px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
                            Seller&apos;s UPI ID
                          </div>

                          {order.sellerUpiId ? (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                padding: '8px 10px',
                                borderRadius: '8px',
                                backgroundColor: '#FAFAFA',
                                border: '1px solid #E5E7EB',
                              }}
                            >
                              <span style={{ fontFamily: MONO_STACK, fontSize: '12.5px', fontWeight: 600, color: '#111827', wordBreak: 'break-all' }}>
                                {order.sellerUpiId}
                              </span>
                              <button
                                type="button"
                                onClick={handleCopyUpi}
                                style={{
                                  padding: '4px 9px',
                                  borderRadius: '6px',
                                  border: '1px solid #D1D5DB',
                                  backgroundColor: '#FFFFFF',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  color: copiedUpi ? '#059669' : '#111827',
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                }}
                              >
                                {copiedUpi ? 'Copied ✓' : 'Copy'}
                              </button>
                            </div>
                          ) : (
                            <div
                              style={{
                                padding: '8px 10px',
                                borderRadius: '8px',
                                backgroundColor: '#FFFBEB',
                                border: '1px solid #FDE68A',
                                color: '#B45309',
                                fontSize: '12px',
                              }}
                            >
                              Seller hasn&apos;t added a UPI ID yet — ask them in chat.
                            </div>
                          )}

                          <p style={{ fontSize: '11.5px', color: '#6B7280', margin: '10px 0 0', lineHeight: 1.45 }}>
                            Send <strong style={{ color: '#111827' }}>₹{order.price?.toLocaleString('en-IN')}</strong> via GPay, PhonePe, or Paytm, then tap <strong>I Have Paid</strong>.
                          </p>

                          {order.sellerUpiId && (
                            /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? (
                              <a
                                href={`upi://pay?pa=${order.sellerUpiId}&pn=${encodeURIComponent(order.seller?.name || 'Seller')}&am=${order.price}&cu=INR&tn=${encodeURIComponent(`Cosen Order ${shortOrderId}`)}`}
                                style={{
                                  marginTop: '10px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px',
                                  height: '38px',
                                  borderRadius: '9px',
                                  backgroundColor: '#111827',
                                  color: '#FFFFFF',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                }}
                              >
                                Open UPI App
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => showToast('Open GPay / PhonePe on your phone and pay using the copied UPI ID above.', 'info')}
                                style={{
                                  marginTop: '10px',
                                  width: '100%',
                                  height: '38px',
                                  borderRadius: '9px',
                                  border: '1px solid #E5E7EB',
                                  backgroundColor: '#FAFAFA',
                                  color: '#374151',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Pay via Mobile UPI App
                              </button>
                            )
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              setManualPayLoading(true);
                              try {
                                const { data } = await api.put(`/orders/${id}/cancel-manual-payment`);
                                if (data.success) setOrder(data.order);
                              } catch (err) {
                                showToast(err.response?.data?.message || 'Failed to cancel.', 'error');
                              } finally {
                                setManualPayLoading(false);
                              }
                            }}
                            disabled={manualPayLoading}
                            style={{
                              fontFamily: FONT_STACK,
                              flex: 1,
                              height: '38px',
                              borderRadius: '9px',
                              border: '1px solid #E5E7EB',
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
                            onClick={async () => {
                              setManualPayLoading(true);
                              try {
                                const { data } = await api.put(`/orders/${id}/buyer-claimed-paid`);
                                if (data.success) {
                                  setOrder(data.order);
                                  showToast('Seller notified! Waiting for UPI confirmation.', 'success');
                                }
                              } catch (err) {
                                showToast(err.response?.data?.message || 'Failed to mark paid.', 'error');
                              } finally {
                                setManualPayLoading(false);
                              }
                            }}
                            disabled={manualPayLoading}
                            style={{
                              fontFamily: FONT_STACK,
                              flex: 1,
                              height: '38px',
                              borderRadius: '9px',
                              border: 'none',
                              backgroundColor: '#059669',
                              color: '#FFFFFF',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '5px',
                            }}
                          >
                            {manualPayLoading ? (
                              <Loader style={{ width: 14, height: 14 }} className="animate-spin" />
                            ) : (
                              <Check style={{ width: 14, height: 14 }} />
                            )}
                            I Have Paid
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Seller: awaiting_payment */}
                    {order.manualPaymentStatus === 'awaiting_payment' && !isBuyer && (
                      <div style={{ fontSize: '12.5px', color: '#4B5563', lineHeight: 1.5 }}>
                        Waiting for the buyer to transfer <strong style={{ color: '#111827' }}>₹{order.price?.toLocaleString('en-IN')}</strong> to your UPI ID. You&apos;ll confirm receipt right here.
                      </div>
                    )}

                    {/* Seller: buyer_claimed_paid */}
                    {order.manualPaymentStatus === 'buyer_claimed_paid' && !isBuyer && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: '9px',
                            backgroundColor: '#FFFBEB',
                            border: '1px solid #FDE68A',
                            fontSize: '12.5px',
                            color: '#92400E',
                            lineHeight: 1.45,
                          }}
                        >
                          <strong>Buyer marked ₹{order.price?.toLocaleString('en-IN')} as paid.</strong> Check your UPI app before confirming.
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              setManualPayLoading(true);
                              try {
                                const { data } = await api.put(`/orders/${id}/seller-reject-payment`);
                                if (data.success) setOrder(data.order);
                              } catch (err) {
                                showToast(err.response?.data?.message || 'Failed to update.', 'error');
                              } finally {
                                setManualPayLoading(false);
                              }
                            }}
                            disabled={manualPayLoading}
                            style={{
                              fontFamily: FONT_STACK,
                              flex: 1,
                              height: '38px',
                              borderRadius: '9px',
                              border: '1px solid #FECACA',
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Not Received
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setManualPayLoading(true);
                              try {
                                const { data } = await api.put(`/orders/${id}/seller-confirm-payment`);
                                if (data.success) {
                                  setOrder(data.order);
                                  showToast('Payment confirmed! Order is now in progress.', 'success');
                                }
                              } catch (err) {
                                showToast(err.response?.data?.message || 'Failed to confirm.', 'error');
                              } finally {
                                setManualPayLoading(false);
                              }
                            }}
                            disabled={manualPayLoading}
                            style={{
                              fontFamily: FONT_STACK,
                              flex: 1,
                              height: '38px',
                              borderRadius: '9px',
                              border: 'none',
                              backgroundColor: '#059669',
                              color: '#FFFFFF',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '5px',
                            }}
                          >
                            {manualPayLoading ? (
                              <Loader style={{ width: 14, height: 14 }} className="animate-spin" />
                            ) : (
                              <Check style={{ width: 14, height: 14 }} />
                            )}
                            Confirm &amp; Start
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Buyer: buyer_claimed_paid */}
                    {order.manualPaymentStatus === 'buyer_claimed_paid' && isBuyer && (
                      <div style={{ fontSize: '12.5px', color: '#4B5563', lineHeight: 1.5 }}>
                        Payment of <strong style={{ color: '#111827' }}>₹{order.price?.toLocaleString('en-IN')}</strong> reported — waiting for the seller to verify in their UPI app.
                      </div>
                    )}

                    {/* Both: seller_confirmed */}
                    {order.manualPaymentStatus === 'seller_confirmed' && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px 12px',
                          borderRadius: '9px',
                          backgroundColor: '#ECFDF5',
                          border: '1px solid #A7F3D0',
                          color: '#065F46',
                          fontSize: '12.5px',
                          fontWeight: 600,
                        }}
                      >
                        <CheckCircle style={{ width: 15, height: 15, color: '#059669', flexShrink: 0 }} />
                        UPI payment verified · Order active
                      </div>
                    )}
                  </div>
                )}

              {/* ── Playground 1v1 Host Entry Fee & Match Voting ── */}
              {isPlayground && order.status === 'pending' && order.buyerPaid && !order.sellerPaid && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: '#FFFBEB',
                    border: '1px solid #FDE68A',
                    marginBottom: '16px',
                  }}
                >
                  {isBuyer ? (
                    <div style={{ fontSize: '12.5px', color: '#92400E', lineHeight: 1.5 }}>
                      <strong>Waiting for host.</strong> Your entry fee is locked — the match begins once the host matches ₹{order.price}.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#92400E' }}>
                        Match entry fee required
                      </div>
                      <p style={{ fontSize: '12.5px', color: '#B45309', margin: 0, lineHeight: 1.45 }}>
                        Match the challenger&apos;s ₹{order.price} entry fee to start. Winner takes 1.8× pool!
                      </p>
                      <button
                        type="button"
                        onClick={handleSellerPayEscrow}
                        disabled={sellerPayLoading}
                        style={{
                          fontFamily: FONT_STACK,
                          width: '100%',
                          height: '40px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {sellerPayLoading ? (
                          <Loader style={{ width: 15, height: 15 }} className="animate-spin mx-auto" />
                        ) : (
                          `Pay Entry Fee (₹${order.price})`
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {isPlayground && order.status === 'inProgress' && order.buyerPaid && order.sellerPaid && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #E5E7EB',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13px', fontWeight: 700, color: '#111827', marginBottom: '6px' }}>
                    <Trophy style={{ width: 15, height: 15, color: '#D97706' }} />
                    Declare match outcome
                  </div>
                  <p style={{ fontSize: '12px', color: '#6B7280', margin: '0 0 12px', lineHeight: 1.45 }}>
                    Both players must report the honest result. Conflicting claims reset the vote.
                  </p>

                  {voteConflictError && (
                    <div
                      style={{
                        padding: '9px 11px',
                        borderRadius: '8px',
                        backgroundColor: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#B91C1C',
                        fontSize: '12px',
                        fontWeight: 500,
                        marginBottom: '10px',
                      }}
                    >
                      {voteConflictError}
                    </div>
                  )}

                  {hasVoted ? (
                    <div
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                        You declared: {myVote === 'win' ? '🏆 I Won' : '🤝 Opponent Won'}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '3px' }}>
                        {hasOtherVoted ? 'Settling prize pool…' : 'Waiting for opponent to vote…'}
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => voteMatchResult('win')}
                        disabled={votingOutcome}
                        style={{
                          fontFamily: FONT_STACK,
                          flex: 1,
                          height: '38px',
                          borderRadius: '9px',
                          border: '1px solid #A7F3D0',
                          backgroundColor: '#ECFDF5',
                          color: '#065F46',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        🏆 I Won
                      </button>
                      <button
                        type="button"
                        onClick={() => voteMatchResult('lose')}
                        disabled={votingOutcome}
                        style={{
                          fontFamily: FONT_STACK,
                          flex: 1,
                          height: '38px',
                          borderRadius: '9px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FFFFFF',
                          color: '#374151',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        I Lost
                      </button>
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: '12px',
                      paddingTop: '10px',
                      borderTop: '1px solid #E5E7EB',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '11.5px',
                      color: '#6B7280',
                    }}
                  >
                    <span>Opponent: <strong>{hasOtherVoted ? 'Voted ✓' : 'Pending'}</strong></span>
                    <span>Prize pool: <strong style={{ color: '#111827' }}>₹{2 * order.price}</strong></span>
                  </div>
                </div>
              )}

              {/* ── Playground Completed Result ── */}
              {isPlayground && order.status === 'completed' && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: order.winnerId === user._id ? '#ECFDF5' : '#FAFAFA',
                    border: order.winnerId === user._id ? '1px solid #A7F3D0' : '1px solid #E5E7EB',
                    textAlign: 'center',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontSize: '22px', marginBottom: '4px' }}>
                    {order.winnerId === user._id ? '🏆' : '🤝'}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: order.winnerId === user._id ? '#065F46' : '#111827' }}>
                    {order.winnerId === user._id ? 'Victory! Prize pool credited' : 'Match concluded'}
                  </div>
                  <p style={{ fontSize: '12px', color: order.winnerId === user._id ? '#047857' : '#6B7280', margin: '4px 0 0', lineHeight: 1.45 }}>
                    {order.winnerId === user._id
                      ? `Net winnings of ₹${(order.winnerEarnings || order.price * 1.8).toLocaleString('en-IN')} credited.`
                      : `Prize pool awarded to ${order.winnerId === order.buyer?._id ? 'Buyer' : 'Seller'}.`}
                  </p>
                </div>
              )}

              {/* ── Consolidated Completed Payout & Review Status (Standard Orders) ── */}
              {!isPlayground && order.status === 'completed' && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #E5E7EB',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#111827' }}>Payout status</span>
                    {order.payout?.status === 'paid' ? (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 9px',
                          borderRadius: '999px',
                          backgroundColor: '#ECFDF5',
                          color: '#059669',
                          border: '1px solid #A7F3D0',
                        }}
                      >
                        Paid ✓
                      </span>
                    ) : order.paymentMethod === 'manual' ? (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 9px',
                          borderRadius: '999px',
                          backgroundColor: '#ECFDF5',
                          color: '#059669',
                          border: '1px solid #A7F3D0',
                        }}
                      >
                        Direct UPI ✓
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 9px',
                          borderRadius: '999px',
                          backgroundColor: '#FFFBEB',
                          color: '#B45309',
                          border: '1px solid #FDE68A',
                        }}
                      >
                        Processing
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: '12px', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
                    {order.payout ? (
                      order.payout.status === 'paid' ? (
                        <>
                          ₹{order.payout.amount?.toLocaleString('en-IN')} settled to UPI{' '}
                          <strong style={{ fontFamily: MONO_STACK, color: '#111827' }}>{order.payout.upi_id}</strong>.
                        </>
                      ) : (
                        <>
                          ₹{order.payout.amount?.toLocaleString('en-IN')} payout queued for UPI{' '}
                          <strong style={{ fontFamily: MONO_STACK, color: '#111827' }}>{order.payout.upi_id || 'pending setup'}</strong>.
                        </>
                      )
                    ) : (
                      'Order completed and funds released.'
                    )}
                  </p>

                  {/* Published Review */}
                  {order.review && (
                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '12px',
                        borderTop: '1px solid #E5E7EB',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#111827' }}>
                          {isBuyer ? 'Your review' : 'Buyer review'}
                        </span>
                        <div style={{ display: 'flex', gap: '2px' }}>
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              style={{
                                width: 13,
                                height: 13,
                                color: i < order.review.rating ? '#F59E0B' : '#E5E7EB',
                                fill: i < order.review.rating ? '#F59E0B' : 'none',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                      {order.review.comment && (
                        <p style={{ fontSize: '12.5px', color: '#4B5563', margin: '4px 0 0', fontStyle: 'italic', lineHeight: 1.45 }}>
                          &ldquo;{order.review.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {isBuyer && !order.isReviewed && (
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(true)}
                      style={{
                        fontFamily: FONT_STACK,
                        marginTop: '12px',
                        width: '100%',
                        height: '36px',
                        borderRadius: '9px',
                        border: '1px solid #E5E7EB',
                        backgroundColor: '#FFFFFF',
                        color: '#111827',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Star style={{ width: 14, height: 14, color: '#F59E0B', fill: '#F59E0B' }} />
                      Rate this experience
                    </button>
                  )}
                </div>
              )}

              {/* ── Buyer Requirements Box ── */}
              {order.requirements && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
                    Buyer requirements
                  </div>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #E5E7EB',
                      fontSize: '13px',
                      color: '#374151',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.5,
                    }}
                  >
                    {order.requirements}
                  </div>
                </div>
              )}

              {/* ── Seller Delivery Note Box ── */}
              {order.deliveryNote && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#059669', marginBottom: '6px' }}>
                    Seller delivery note
                  </div>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      fontSize: '13px',
                      color: '#065F46',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.5,
                    }}
                  >
                    {order.deliveryNote}
                  </div>
                </div>
              )}

              {/* ── Escrow Trust Guarantee Strip ── */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: '11px',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #D1FAE5',
                  color: '#065F46',
                  fontSize: '12px',
                  lineHeight: 1.5,
                }}
              >
                <Shield style={{ width: 15, height: 15, color: '#059669', flexShrink: 0, marginTop: 1 }} />
                <span>
                  {order.paymentMethod === 'manual'
                    ? 'Direct campus UPI order. Keep payment screenshots in chat for moderator protection.'
                    : 'Protected by Cosen Escrow. Funds are released only when delivery is approved.'}
                </span>
              </div>
            </div>

            {/* 2. SendiYou Anonymous Reveal Panel */}
            {isSendiYou && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #FBCFE8',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Heart style={{ width: 17, height: 17, color: '#EC4899', fill: '#FCE7F3' }} />
                    <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#111827' }}>SendiYou privacy</span>
                  </div>
                  {sendiExpiresAt && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        backgroundColor: isExpired ? '#FEF2F2' : '#FDF2F8',
                        color: isExpired ? '#DC2626' : '#BE185D',
                      }}
                    >
                      <Timer style={{ width: 12, height: 12 }} />
                      {isExpired ? 'Expired' : timeLeft}
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '0 0 12px', lineHeight: 1.5 }}>
                  {myRevealed
                    ? revealedOthers.length > 0
                      ? `${revealedOthers.length} member(s) revealed their profile too.`
                      : 'Your profile is visible to this room. You can hide it anytime.'
                    : revealedOthers.length > 0
                    ? `${revealedOthers.length} member(s) revealed their identity — reveal yours to connect!`
                    : 'You are chatting anonymously. Reveal your real campus profile whenever you feel comfortable.'}
                </p>

                <button
                  type="button"
                  onClick={handleRevealToggle}
                  disabled={revealLoading}
                  style={{
                    fontFamily: FONT_STACK,
                    width: '100%',
                    height: '40px',
                    borderRadius: '10px',
                    border: myRevealed ? '1px solid #F9A8D4' : '1px solid #111827',
                    backgroundColor: myRevealed ? '#FDF2F8' : '#111827',
                    color: myRevealed ? '#BE185D' : '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                  }}
                >
                  {revealLoading ? (
                    <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                  ) : myRevealed ? (
                    <>
                      <Eye style={{ width: 15, height: 15 }} /> Profile Visible ✓
                    </>
                  ) : (
                    <>
                      <EyeOff style={{ width: 15, height: 15 }} /> Reveal My Profile
                    </>
                  )}
                </button>

                {revealedOthers.length > 0 && (
                  <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #FCE7F3', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {[
                      order.sellerRevealed || revealedIds.includes(order.seller?._id)
                        ? { label: 'Host', person: order.seller }
                        : null,
                      revealedIds.includes(order.buyer?._id) && order.buyer?._id !== user._id
                        ? { label: 'Peer', person: order.buyer }
                        : null,
                    ]
                      .filter(Boolean)
                      .map(({ label, person }) =>
                        person ? (
                          <div
                            key={person._id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '10px',
                              borderRadius: '11px',
                              backgroundColor: '#FAFAFA',
                              border: '1px solid #F3F4F6',
                            }}
                          >
                            <img
                              src={
                                person.avatar?.url ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(person.name)}&background=111827&color=fff&bold=true`
                              }
                              alt={person.name}
                              style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <Link
                                to={`/profile/${person._id}`}
                                style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827', textDecoration: 'none', display: 'block' }}
                              >
                                {person.name}
                              </Link>
                              <div style={{ fontSize: '11.5px', color: '#6B7280' }}>
                                {label} · {person.department || 'Campus Student'}
                              </div>
                            </div>
                            {person.isPhoneVerified && person.phone && (
                              <a
                                href={`https://wa.me/${person.phone.replace(/\D/g, '')}?text=${encodeURIComponent("Hey! We matched on Cosen's SendiYou 💌")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  padding: '5px 9px',
                                  borderRadius: '8px',
                                  backgroundColor: '#ECFDF5',
                                  color: '#047857',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                }}
                              >
                                WhatsApp
                              </a>
                            )}
                          </div>
                        ) : null
                      )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Review Modal ── */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowReviewModal(false)}
          />
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '20px',
              padding: '28px',
              width: '100%',
              maxWidth: '420px',
              fontFamily: FONT_STACK,
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.18)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <h2 style={{ fontFamily: FONT_STACK, fontSize: '20px', fontWeight: 700, color: '#111827', margin: 0 }}>
                Rate your experience
              </h2>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', padding: 4 }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 20px' }}>
              How was working with <strong style={{ color: '#111827' }}>{otherParty?.name}</strong>?
            </p>

            <form onSubmit={handleReviewSubmit}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '4px',
                        cursor: 'pointer',
                        transform: reviewRating === star ? 'scale(1.1)' : 'scale(1)',
                        transition: 'transform 0.15s ease',
                      }}
                    >
                      <Star
                        style={{
                          width: 34,
                          height: 34,
                          color: reviewRating >= star ? '#F59E0B' : '#E5E7EB',
                          fill: reviewRating >= star ? '#F59E0B' : '#F9FAFB',
                        }}
                      />
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#D97706' }}>
                  {RATING_LABELS[reviewRating]}
                </span>
              </div>

              {/* 1-Click Quick Feedback Chips */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '7px' }}>
                  Quick highlights (tap to add)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {[
                    'Fast delivery',
                    'Clear explanation',
                    'Great quality',
                    'Friendly peer',
                    'Worth the price',
                  ].map((chip) => {
                    const alreadyAdded = reviewComment.toLowerCase().includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          if (alreadyAdded) return;
                          setReviewComment((prev) => {
                            const trimmed = prev.trim();
                            return trimmed ? `${trimmed} · ${chip}` : `${chip}! `;
                          });
                        }}
                        style={{
                          fontFamily: FONT_STACK,
                          fontSize: '12px',
                          fontWeight: 500,
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: alreadyAdded ? '1px solid #111827' : '1px solid #E5E7EB',
                          backgroundColor: alreadyAdded ? '#111827' : '#FAFAFA',
                          color: alreadyAdded ? '#FFFFFF' : '#374151',
                          cursor: 'pointer',
                        }}
                      >
                        {alreadyAdded ? `✓ ${chip}` : `+ ${chip}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
                    Written feedback <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                  </label>
                  <span style={{ fontSize: '11.5px', color: '#9CA3AF' }}>{reviewComment.length}/500</span>
                </div>
                <textarea
                  placeholder="Share what went well or how fast they delivered…"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  maxLength={500}
                  style={{
                    fontFamily: FONT_STACK,
                    width: '100%',
                    minHeight: '96px',
                    padding: '11px 13px',
                    borderRadius: '12px',
                    border: '1px solid #D1D5DB',
                    fontSize: '14px',
                    color: '#111827',
                    resize: 'none',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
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
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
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
                  {submittingReview ? <Loader style={{ width: 16, height: 16 }} className="animate-spin" /> : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
