import { useState, useEffect, useRef, useCallback, useMemo, Fragment } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Send, Loader, MessageCircle, Search, ArrowLeft,
  Unlock, Lock, AlertCircle, Users, X, ChevronRight,
  ImagePlus, ShieldCheck, BadgeCheck, ExternalLink, RotateCcw,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import { ensureSharedSocket, subscribeOnlineUsers } from '../lib/socket';
import ChatMessageContent, {
  CHAT_FONT,
  formatDayDivider,
  DeliveryStatusIcon,
  TypingDotsPill,
} from '../components/chat/ChatMessageContent';

function shortTimeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getInitials(name = '') {
  return (
    String(name || '')
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
}

export default function Messages() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserId = user?._id || user?.id;

  const [activeId, setActiveId] = useState(location.state?.conversationId || null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [attachedImgUrl, setAttachedImgUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  const [listLoading, setListLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('direct'); // 'direct' | 'order' | 'sendiyou'
  const [mobileView, setMobileView] = useState(location.state?.conversationId ? 'chat' : 'list');

  const [showMembers, setShowMembers] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [myAlias, setMyAlias] = useState(null);
  const [iHaveRevealed, setIHaveRevealed] = useState(false);
  const [isMutuallyRevealed, setIsMutuallyRevealed] = useState(false);
  const [revealBusy, setRevealBusy] = useState(false);

  const [peerTypingLabel, setPeerTypingLabel] = useState('');
  const [safetyWarning, setSafetyWarning] = useState('');
  const [sendError, setSendError] = useState('');

  const socketRef = useRef(null);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const clearPeerTypingRef = useRef(null);

  const activeConvo = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  // Sync activeTab if navigated with state.conversationId
  useEffect(() => {
    if (!activeConvo) return;
    if (activeConvo.type === 'order' && activeTab !== 'order') setActiveTab('order');
    if (activeConvo.type === 'sendiyou' && activeTab !== 'sendiyou') setActiveTab('sendiyou');
    if (activeConvo.type === 'direct' && activeTab !== 'direct') setActiveTab('direct');
  }, [activeConvo?.id]);

  /* ── Load Inbox Threads ─────────────────────────────────────── */
  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/conversations');
      setConversations(data.conversations || []);
    } catch {
      /* ignore */
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  /* ── Load Active Thread Messages ────────────────────────────── */
  const loadActiveMessages = useCallback(async (threadId, threadType, silent = false) => {
    if (!threadId) {
      setMessages([]);
      return;
    }
    if (!silent) setMsgLoading(true);
    try {
      const isOrderBacked = threadType === 'order' || threadType === 'sendiyou';
      const url = isOrderBacked
        ? `/messages/order/${threadId}`
        : `/conversations/${threadId}/messages`;

      const { data } = await api.get(url);
      setMessages(data.messages || []);
      if (data.members) setGroupMembers(data.members);
      setMyAlias(data.myAlias || null);
      setIHaveRevealed(Boolean(data.iHaveRevealed));
      setIsMutuallyRevealed(Boolean(data.isMutuallyRevealed));

      // Clear local unread count for opened thread
      setConversations((prev) =>
        prev.map((c) => (c.id === threadId ? { ...c, unreadCount: 0 } : c))
      );
    } catch {
      if (!silent) setMessages([]);
    } finally {
      if (!silent) setMsgLoading(false);
    }
  }, []);

  useEffect(() => {
    setPeerTypingLabel('');
    setSendError('');
    setSafetyWarning('');
    setAttachedImgUrl('');
    if (!activeId || !activeConvo) return;
    loadActiveMessages(activeId, activeConvo.type, false);
  }, [activeId, activeConvo?.type, loadActiveMessages]);

  const activeIdRef = useRef(activeId);
  const activeTypeRef = useRef(activeConvo?.type);
  const myAliasRef = useRef(myAlias);
  useEffect(() => {
    activeIdRef.current = activeId;
    activeTypeRef.current = activeConvo?.type;
    myAliasRef.current = myAlias;
  }, [activeId, activeConvo?.type, myAlias]);

  /* ── Shared Singleton Socket Subscription ───────────────────── */
  useEffect(() => {
    if (!currentUserId) return undefined;

    const unsubPresence = subscribeOnlineUsers((setSnapshot) => {
      setOnlineUsers(setSnapshot);
    });

    let cancelled = false;
    let sock = null;

    const onReceiveDM = (msg) => {
      if (msg.conversationId === activeIdRef.current) {
        setMessages((prev) => {
          // Replace matching optimistic message or append if new
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        if (msg.senderId !== currentUserId && sock) {
          sock.emit('mark_dm_seen', { conversationId: msg.conversationId });
        }
      }
      loadConversations();
    };

    const onReceiveOrderMsg = (msg) => {
      if (msg.orderId === activeIdRef.current) {
        const isSelfByAlias = Boolean(myAliasRef.current && msg.senderAlias === myAliasRef.current);
        const isSelfById = (msg.sender?._id || msg.senderId) === currentUserId;
        if (!isSelfByAlias && !isSelfById) {
          setMessages((prev) => {
            if (prev.some((m) => m._id === msg._id)) return prev;
            return [...prev, msg];
          });
          if (sock) sock.emit('mark_order_seen', { orderId: msg.orderId });
        }
      }
      loadConversations();
    };

    const onInboxUpdate = () => {
      loadConversations();
    };

    const onDmSeen = ({ conversationId }) => {
      if (conversationId === activeIdRef.current) {
        setMessages((prev) => prev.map((m) => ({ ...m, read: true })));
      }
    };

    const onOrderSeen = ({ orderId }) => {
      if (orderId === activeIdRef.current) {
        setMessages((prev) => prev.map((m) => ({ ...m, read: true })));
      }
    };

    const onTypingDm = ({ conversationId, userId: typerId, isTyping }) => {
      if (conversationId !== activeIdRef.current || typerId === currentUserId) return;
      clearTimeout(clearPeerTypingRef.current);
      if (isTyping) {
        setPeerTypingLabel('Typing');
        clearPeerTypingRef.current = setTimeout(() => setPeerTypingLabel(''), 3500);
      } else {
        setPeerTypingLabel('');
      }
    };

    const onTypingOrder = ({ orderId, isTyping, label }) => {
      if (orderId !== activeIdRef.current) return;
      clearTimeout(clearPeerTypingRef.current);
      if (isTyping) {
        setPeerTypingLabel(`${label || 'Peer'} is typing`);
        clearPeerTypingRef.current = setTimeout(() => setPeerTypingLabel(''), 3500);
      } else {
        setPeerTypingLabel('');
      }
    };

    const onRevealUpdated = ({ orderId }) => {
      loadConversations();
      if (orderId === activeIdRef.current) {
        loadActiveMessages(orderId, 'sendiyou', true);
      }
    };

    ensureSharedSocket(currentUserId).then((s) => {
      if (!s || cancelled) return;
      sock = s;
      socketRef.current = s;

      s.on('receive_dm', onReceiveDM);
      s.on('receive_message', onReceiveOrderMsg);
      s.on('inbox_update', onInboxUpdate);
      s.on('dm_seen', onDmSeen);
      s.on('order_seen', onOrderSeen);
      s.on('user_typing_dm', onTypingDm);
      s.on('user_typing_order', onTypingOrder);
      s.on('sendiyou_reveal_updated', onRevealUpdated);

      if (activeIdRef.current) {
        if (activeTypeRef.current === 'direct') {
          s.emit('join_dm', activeIdRef.current);
        } else {
          s.emit('join_order', activeIdRef.current);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubPresence();
      clearTimeout(clearPeerTypingRef.current);
      if (sock) {
        sock.off('receive_dm', onReceiveDM);
        sock.off('receive_message', onReceiveOrderMsg);
        sock.off('inbox_update', onInboxUpdate);
        sock.off('dm_seen', onDmSeen);
        sock.off('order_seen', onOrderSeen);
        sock.off('user_typing_dm', onTypingDm);
        sock.off('user_typing_order', onTypingOrder);
        sock.off('sendiyou_reveal_updated', onRevealUpdated);
      }
    };
  }, [currentUserId, loadConversations, loadActiveMessages]);

  /* ── Join & Leave Authorized Socket Room on Thread Switch ───── */
  useEffect(() => {
    const sock = socketRef.current;
    if (!activeId || !activeConvo || !sock) return undefined;

    const roomType = activeConvo.type;
    if (roomType === 'direct') {
      sock.emit('join_dm', activeId);
    } else {
      sock.emit('join_order', activeId);
    }

    return () => {
      if (roomType === 'direct') {
        sock.emit('leave_dm', activeId);
      } else {
        sock.emit('leave_order', activeId);
      }
    };
  }, [activeId, activeConvo?.type]);

  /* ── Smooth Scroll to Bottom ────────────────────────────────── */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, peerTypingLabel]);

  /* ── Emit Typing Signal ─────────────────────────────────────── */
  const emitTyping = (typingState) => {
    const sock = socketRef.current;
    if (!sock || !activeId || !activeConvo) return;
    if (activeConvo.type === 'direct') {
      sock.emit('typing_dm', { conversationId: activeId, isTyping: typingState });
    } else {
      const label =
        activeConvo.type === 'sendiyou'
          ? myAlias
            ? `Member ${myAlias}`
            : 'Match'
          : user?.name?.split(' ')[0] || 'Peer';
      sock.emit('typing_order', { orderId: activeId, isTyping: typingState, label });
    }
  };

  const handleInputChange = (e) => {
    setNewMsg(e.target.value);
    emitTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => emitTyping(false), 1800);
  };

  /* ── Image Attachment Upload (Direct & Order Chats) ─────────── */
  const canAttachImage =
    activeConvo &&
    (activeConvo.type !== 'sendiyou' ||
      ((activeConvo.sendiyou?.groupSize || 1) === 1 && isMutuallyRevealed));

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSendError('Only image files (JPG, PNG, WebP) can be attached.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setSendError('Image must be smaller than 8 MB.');
      return;
    }
    setUploadingImg(true);
    setSendError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/upload/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data?.url) setAttachedImgUrl(data.url);
    } catch {
      setSendError('Could not upload image. Please try again.');
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  /* ── Optimistic Instant Send ────────────────────────────────── */
  const dispatchMessage = async (payloadContent, retryTempId = null) => {
    if (!activeId || !activeConvo) return;
    const tempId = retryTempId || `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (!retryTempId) {
      const optimisticMsg = {
        _id: tempId,
        senderId: currentUserId,
        isMine: true,
        senderAlias: myAlias,
        content: payloadContent,
        read: false,
        optimistic: true,
        failed: false,
        createdAt: new Date().toISOString(),
        sender: {
          _id: currentUserId,
          name: user?.name || 'You',
          avatarUrl: user?.avatar?.url || '',
        },
      };
      setMessages((prev) => [...prev, optimisticMsg]);
    } else {
      setMessages((prev) =>
        prev.map((m) => (m._id === tempId ? { ...m, optimistic: true, failed: false } : m))
      );
    }

    try {
      const isOrderBacked = activeConvo.type === 'order' || activeConvo.type === 'sendiyou';
      const url = isOrderBacked
        ? `/messages/order/${activeId}`
        : `/conversations/${activeId}/messages`;

      const { data } = await api.post(url, { content: payloadContent });

      if (data?.safetyHint) {
        setSafetyWarning(
          'Campus Safety Reminder: Never pay directly via personal UPI or outside Cosen unless using an official Cosen order — Razorpay Escrow protects your money until delivery.'
        );
      }

      if (data?.success && data.message) {
        setMessages((prev) => {
          // Avoid duplicates if socket arrived simultaneously
          const alreadyHasReal = prev.some((m) => m._id === data.message._id);
          if (alreadyHasReal) {
            return prev.filter((m) => m._id !== tempId);
          }
          return prev.map((m) => (m._id === tempId ? data.message : m));
        });
        loadConversations();
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Message failed to send.';
      setSendError(errMsg);
      setMessages((prev) =>
        prev.map((m) => (m._id === tempId ? { ...m, optimistic: false, failed: true } : m))
      );
    }
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    const trimmed = newMsg.trim();
    if ((!trimmed && !attachedImgUrl) || uploadingImg || !activeId) return;

    const combined = attachedImgUrl
      ? trimmed
        ? `[img:${attachedImgUrl}]\n${trimmed}`
        : `[img:${attachedImgUrl}]`
      : trimmed;

    setNewMsg('');
    setAttachedImgUrl('');
    setSendError('');
    emitTyping(false);
    inputRef.current?.focus();

    dispatchMessage(combined);
  };

  /* ── Toggle SendiYou Identity Reveal ────────────────────────── */
  const handleRevealToggle = async () => {
    if (!activeId || revealBusy) return;
    setRevealBusy(true);
    try {
      const { data } = await api.put(`/sendiyou/order/${activeId}/reveal`);
      if (data?.success) {
        await Promise.all([
          loadConversations(),
          loadActiveMessages(activeId, 'sendiyou', true),
        ]);
      }
    } catch {
      /* ignore */
    } finally {
      setRevealBusy(false);
    }
  };

  /* ── Tab Filtering & Unread Counts ──────────────────────────── */
  const countsByTab = useMemo(() => {
    const res = { direct: 0, order: 0, sendiyou: 0 };
    conversations.forEach((c) => {
      const t = c.type || 'direct';
      if (res[t] !== undefined) res[t] += c.unreadCount || 0;
    });
    return res;
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      const tabMatch = (c.type || 'direct') === activeTab;
      if (!tabMatch) return false;
      if (!q) return true;
      const nameMatch = c.other?.name?.toLowerCase().includes(q);
      const titleMatch = c.orderMeta?.serviceTitle?.toLowerCase().includes(q);
      const msgMatch = c.lastMessage?.toLowerCase().includes(q);
      return Boolean(nameMatch || titleMatch || msgMatch);
    });
  }, [conversations, activeTab, search]);

  const isPeerOnline = Boolean(
    activeConvo?.other?._id && onlineUsers.has(String(activeConvo.other._id))
  );
  const canVisitPeerProfile = Boolean(activeConvo?.other?._id);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: CHAT_FONT,
        paddingTop: '64px',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <div className="max-w-7xl mx-auto px-0 sm:px-4 lg:px-8 sm:py-5 h-[calc(100vh-4rem)]">
        <div
          className="flex h-full overflow-hidden bg-white sm:rounded-2xl"
          style={{
            border: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 32px -12px rgba(0,0,0,0.05)',
          }}
        >
          {/* ══════════════════════════════════════════════════════
              LEFT SIDEBAR: Unified 3-Tab Campus Inbox
          ══════════════════════════════════════════════════════ */}
          <aside
            className={`w-full lg:w-[350px] shrink-0 flex flex-col bg-white ${
              mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
            }`}
            style={{ borderRight: '1px solid #E5E7EB' }}
          >
            {/* Header + Search + 3 Tabs */}
            <div style={{ padding: '18px 16px 12px', borderBottom: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#111827', letterSpacing: '-0.025em', margin: 0 }}>
                  Messages
                </h1>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#059669',
                    backgroundColor: '#ECFDF5',
                    padding: '3px 9px',
                    borderRadius: '999px',
                  }}
                >
                  <ShieldCheck style={{ width: 12.5, height: 12.5 }} /> Protected
                </span>
              </div>

              {/* Search Input */}
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <Search
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 15,
                    height: 15,
                    color: '#9CA3AF',
                  }}
                />
                <input
                  type="text"
                  placeholder="Search people, orders, or chats…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    paddingLeft: '36px',
                    paddingRight: search ? '30px' : '12px',
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FAFAFA',
                    color: '#111827',
                    fontFamily: CHAT_FONT,
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#6B7280',
                      cursor: 'pointer',
                      padding: 2,
                    }}
                  >
                    <X style={{ width: 14, height: 14 }} />
                  </button>
                )}
              </div>

              {/* 3 Segmented Tabs: Direct | Orders | SendiYou */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '4px',
                  padding: '3px',
                  borderRadius: '10px',
                  backgroundColor: '#F3F4F6',
                }}
              >
                {[
                  { id: 'direct', label: 'Direct', unread: countsByTab.direct },
                  { id: 'order', label: 'Orders', unread: countsByTab.order },
                  { id: 'sendiyou', label: 'SendiYou', unread: countsByTab.sendiyou },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      style={{
                        fontFamily: CHAT_FONT,
                        height: '32px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        backgroundColor: active ? '#FFFFFF' : 'transparent',
                        color: active ? '#111827' : '#6B7280',
                        fontSize: '12.5px',
                        fontWeight: active ? 600 : 500,
                        boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span>{tab.label}</span>
                      {tab.unread > 0 && (
                        <span
                          style={{
                            minWidth: '17px',
                            height: '17px',
                            padding: '0 5px',
                            borderRadius: '999px',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {tab.unread > 9 ? '9+' : tab.unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thread List */}
            <div className="flex-1 overflow-y-auto">
              {listLoading ? (
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className="skeleton-pulse w-11 h-11 rounded-full shrink-0" />
                      <div style={{ flex: 1 }}>
                        <div className="skeleton-pulse h-3.5 w-32 mb-2 rounded" />
                        <div className="skeleton-pulse h-3 w-44 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      backgroundColor: '#F3F4F6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                      color: '#6B7280',
                    }}
                  >
                    <MessageCircle style={{ width: 20, height: 20 }} />
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                    {search ? 'No matching chats' : `No ${activeTab === 'order' ? 'order' : activeTab === 'sendiyou' ? 'SendiYou' : 'direct'} chats yet`}
                  </div>
                  <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '0 0 16px', lineHeight: 1.5 }}>
                    {activeTab === 'sendiyou'
                      ? 'Join or post an anonymous campus connection on SendiYou.'
                      : activeTab === 'order'
                        ? 'Active service & Playground order chats appear here automatically.'
                        : 'Message any verified classmate from their service page.'}
                  </p>
                  {!search && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(activeTab === 'sendiyou' ? '/browse?category=SendiYou' : '/browse')
                      }
                      style={{
                        height: '36px',
                        padding: '0 16px',
                        borderRadius: '999px',
                        border: 'none',
                        backgroundColor: '#111827',
                        color: '#FFFFFF',
                        fontFamily: CHAT_FONT,
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {activeTab === 'sendiyou' ? 'Explore SendiYou' : 'Explore Services'}
                    </button>
                  )}
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const isSelected = c.id === activeId;
                  const peerId = c.other?._id;
                  const online = Boolean(peerId && onlineUsers.has(String(peerId)));

                  return (
                    <button
                      key={`${c.type}_${c.id}`}
                      type="button"
                      onClick={() => {
                        setActiveId(c.id);
                        setMobileView('chat');
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '13px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        border: 'none',
                        borderBottom: '1px solid #F3F4F6',
                        borderLeft: isSelected ? '3px solid #111827' : '3px solid transparent',
                        backgroundColor: isSelected ? '#FAFAFA' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'background-color 0.12s ease',
                      }}
                    >
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        {c.other?.avatarUrl ? (
                          <img
                            src={c.other.avatarUrl}
                            alt={c.other.name}
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '1px solid #E5E7EB',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: '50%',
                              backgroundColor: c.type === 'sendiyou' ? '#374151' : '#111827',
                              color: '#FFFFFF',
                              fontSize: '13.5px',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {c.type === 'sendiyou' ? <Lock style={{ width: 15, height: 15 }} /> : getInitials(c.other?.name)}
                          </div>
                        )}
                        {peerId && (
                          <span
                            style={{
                              position: 'absolute',
                              right: 0,
                              bottom: 0,
                              width: 11,
                              height: 11,
                              borderRadius: '50%',
                              border: '2px solid #FFFFFF',
                              backgroundColor: online ? '#10B981' : '#D1D5DB',
                            }}
                          />
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: '14px',
                              fontWeight: c.unreadCount > 0 ? 700 : 600,
                              color: '#111827',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {c.other?.name || 'Campus Peer'}
                          </span>
                          <span style={{ fontSize: '11.5px', color: '#9CA3AF', flexShrink: 0 }}>
                            {shortTimeAgo(c.lastMessageAt)}
                          </span>
                        </div>

                        {c.type === 'order' && c.orderMeta && (
                          <div
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 500,
                              color: '#4F46E5',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginTop: '1px',
                            }}
                          >
                            {c.orderMeta.serviceTitle}
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '2px' }}>
                          <span
                            style={{
                              fontSize: '12.5px',
                              fontWeight: c.unreadCount > 0 ? 600 : 400,
                              color: c.sendiyou?.isExpired ? '#DC2626' : c.unreadCount > 0 ? '#111827' : '#6B7280',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {c.sendiyou?.isExpired ? 'Expired connection' : c.lastMessage || 'Start chatting…'}
                          </span>

                          {c.unreadCount > 0 && (
                            <span
                              style={{
                                minWidth: '19px',
                                height: '19px',
                                padding: '0 6px',
                                borderRadius: '999px',
                                backgroundColor: '#111827',
                                color: '#FFFFFF',
                                fontSize: '11px',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* ══════════════════════════════════════════════════════
              RIGHT WORKSPACE: Active Secure Chat Thread
          ══════════════════════════════════════════════════════ */}
          <section
            className={`flex-1 flex flex-col min-w-0 bg-white ${
              mobileView === 'list' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {!activeId || !activeConvo ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', textAlign: 'center', backgroundColor: '#FAFAFA' }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '16px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px',
                    color: '#111827',
                  }}
                >
                  <MessageCircle style={{ width: 24, height: 24 }} />
                </div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
                  Your campus inbox
                </h2>
                <p style={{ fontSize: '13.5px', color: '#6B7280', maxWidth: '320px', lineHeight: 1.55, margin: 0 }}>
                  Select a direct inquiry, active order, or anonymous SendiYou chat from the sidebar to message in real time.
                </p>
              </div>
            ) : (
              <>
                {/* ── Thread Header ──────────────────────────────── */}
                <header
                  style={{
                    padding: '13px 18px',
                    borderBottom: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <button
                    type="button"
                    className="lg:hidden"
                    onClick={() => setMobileView('list')}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '9px',
                      border: '1px solid #E5E7EB',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#111827',
                      cursor: 'pointer',
                    }}
                  >
                    <ArrowLeft style={{ width: 17, height: 17 }} />
                  </button>

                  {/* Avatar — ONLY clickable if real profile ID is unmasked! */}
                  {canVisitPeerProfile ? (
                    <Link to={`/profile/${activeConvo.other._id}`} style={{ position: 'relative', flexShrink: 0 }}>
                      {activeConvo.other?.avatarUrl ? (
                        <img
                          src={activeConvo.other.avatarUrl}
                          alt={activeConvo.other.name}
                          style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '1px solid #E5E7EB' }}
                        />
                      ) : (
                        <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '13.5px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {getInitials(activeConvo.other?.name)}
                        </div>
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          right: 0,
                          bottom: 0,
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          border: '2px solid #FFFFFF',
                          backgroundColor: isPeerOnline ? '#10B981' : '#D1D5DB',
                        }}
                      />
                    </Link>
                  ) : (
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: '#374151',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Lock style={{ width: 16, height: 16 }} />
                    </div>
                  )}

                  {/* Peer / Thread Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {canVisitPeerProfile ? (
                        <Link
                          to={`/profile/${activeConvo.other._id}`}
                          style={{
                            fontSize: '15px',
                            fontWeight: 700,
                            color: '#111827',
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {activeConvo.other?.name}
                        </Link>
                      ) : (
                        <span style={{ fontSize: '15px', fontWeight: 700, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {activeConvo.other?.name}
                        </span>
                      )}

                      {activeConvo.other?.isSellerVerified && (
                        <BadgeCheck style={{ width: 15, height: 15, color: '#059669', flexShrink: 0 }} title="Verified Campus Seller" />
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#6B7280', marginTop: '1px' }}>
                      {activeConvo.type === 'sendiyou' ? (
                        <>
                          {(activeConvo.sendiyou?.groupSize || 1) > 1 ? (
                            <button
                              type="button"
                              onClick={() => setShowMembers((p) => !p)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '1px 8px',
                                borderRadius: '999px',
                                border: '1px solid #E5E7EB',
                                backgroundColor: '#FAFAFA',
                                color: '#374151',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <Users style={{ width: 12, height: 12 }} />
                              {activeConvo.sendiyou.joinedCount}/{activeConvo.sendiyou.groupSize} members
                            </button>
                          ) : (
                            <span>
                              {isMutuallyRevealed
                                ? '✓ Mutually revealed'
                                : iHaveRevealed
                                  ? 'You revealed · Waiting for peer'
                                  : '100% Anonymous until mutual reveal'}
                            </span>
                          )}
                        </>
                      ) : activeConvo.type === 'order' && activeConvo.orderMeta ? (
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {activeConvo.orderMeta.serviceTitle} · ₹{Number(activeConvo.orderMeta.price || 0).toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span>
                          {peerTypingLabel ? (
                            <strong style={{ color: '#059669', fontWeight: 600 }}>Typing…</strong>
                          ) : isPeerOnline ? (
                            <span style={{ color: '#059669', fontWeight: 500 }}>Online now</span>
                          ) : (
                            activeConvo.other?.department || 'Campus peer'
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Header Right Actions: Order Workspace Link OR SendiYou Reveal */}
                  {activeConvo.type === 'order' && (
                    <Link
                      to={`/orders/${activeConvo.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '7px 13px',
                        borderRadius: '999px',
                        backgroundColor: '#111827',
                        color: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      Order Workspace <ExternalLink style={{ width: 13, height: 13 }} />
                    </Link>
                  )}

                  {activeConvo.type === 'sendiyou' && !activeConvo.sendiyou?.isExpired && (
                    <button
                      type="button"
                      disabled={revealBusy}
                      onClick={handleRevealToggle}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 13px',
                        borderRadius: '999px',
                        border: iHaveRevealed ? '1px solid #A7F3D0' : '1px solid #D1D5DB',
                        backgroundColor: iHaveRevealed ? '#ECFDF5' : '#FFFFFF',
                        color: iHaveRevealed ? '#047857' : '#111827',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      {iHaveRevealed ? (
                        <>
                          <Unlock style={{ width: 13.5, height: 13.5 }} /> Revealed
                        </>
                      ) : (
                        <>
                          <Lock style={{ width: 13.5, height: 13.5 }} /> Reveal Identity
                        </>
                      )}
                    </button>
                  )}
                </header>

                {/* Subtle Escrow Safety Strip for Pre-Order Direct Inquiries */}
                {activeConvo.type === 'direct' && (
                  <div
                    style={{
                      padding: '8px 18px',
                      backgroundColor: safetyWarning ? '#FFFBEB' : '#FAFAFA',
                      borderBottom: `1px solid ${safetyWarning ? '#FDE68A' : '#F3F4F6'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      fontSize: '12px',
                      color: safetyWarning ? '#92400E' : '#6B7280',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <ShieldCheck style={{ width: 14, height: 14, color: safetyWarning ? '#D97706' : '#059669', flexShrink: 0 }} />
                      <span>
                        {safetyWarning ||
                          'Keep payments inside Cosen Escrow so your money stays safe until work is delivered.'}
                      </span>
                    </div>
                    {safetyWarning && (
                      <button
                        type="button"
                        onClick={() => setSafetyWarning('')}
                        style={{ background: 'none', border: 'none', color: '#92400E', cursor: 'pointer', padding: 2 }}
                      >
                        <X style={{ width: 13, height: 13 }} />
                      </button>
                    )}
                  </div>
                )}

                {/* ── Message Stream + Optional SendiYou Group Members Drawer ── */}
                <div className="flex-1 overflow-hidden relative flex" style={{ backgroundColor: '#FAFAFA' }}>
                  <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {msgLoading ? (
                      <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            style={{
                              alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end',
                              width: '210px',
                              height: '44px',
                              borderRadius: '14px',
                            }}
                            className="skeleton-pulse"
                          />
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <div style={{ margin: 'auto', textAlign: 'center', padding: '32px 16px' }}>
                        <MessageCircle style={{ width: 28, height: 28, color: '#9CA3AF', margin: '0 auto 8px' }} />
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827', marginBottom: '3px' }}>
                          Start the conversation
                        </div>
                        <p style={{ fontSize: '12.5px', color: '#6B7280', margin: 0 }}>
                          {activeConvo.type === 'sendiyou'
                            ? 'Say hi! Your real identity stays private unless revealed.'
                            : 'Share project details, timelines, or questions clearly here.'}
                        </p>
                      </div>
                    ) : (
                      messages.map((m, idx) => {
                        const isMine =
                          Boolean(m.isMine) ||
                          (m.sender?._id || m.senderId) === currentUserId ||
                          Boolean(myAlias && m.senderAlias === myAlias);

                        const prevMsg = idx > 0 ? messages[idx - 1] : null;
                        const dayLabel = formatDayDivider(m.createdAt);
                        const prevDayLabel = prevMsg ? formatDayDivider(prevMsg.createdAt) : '';
                        const showDayDivider = dayLabel && dayLabel !== prevDayLabel;

                        const isGroupSendi =
                          activeConvo.type === 'sendiyou' && (activeConvo.sendiyou?.groupSize || 1) > 1;
                        const bubbleSenderName = isMine
                          ? myAlias && isGroupSendi
                            ? `You (${myAlias})`
                            : 'You'
                          : m.sender?.name || activeConvo.other?.name || 'Peer';

                        const timeStr = new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        });

                        return (
                          <Fragment key={m._id || idx}>
                            {showDayDivider && (
                              <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
                                <span
                                  style={{
                                    padding: '3px 11px',
                                    borderRadius: '999px',
                                    backgroundColor: '#FFFFFF',
                                    border: '1px solid #E5E7EB',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    color: '#6B7280',
                                  }}
                                >
                                  {dayLabel}
                                </span>
                              </div>
                            )}

                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: isMine ? 'flex-end' : 'flex-start',
                              }}
                            >
                              {(!isMine && isGroupSendi) && (
                                <span style={{ fontSize: '11px', fontWeight: 600, color: '#6B7280', marginBottom: '3px', paddingLeft: '4px' }}>
                                  {bubbleSenderName}
                                </span>
                              )}

                              <div
                                style={{
                                  maxWidth: 'min(76%, 480px)',
                                  padding: '10px 14px',
                                  borderRadius: '16px',
                                  borderBottomRightRadius: isMine ? '4px' : '16px',
                                  borderBottomLeftRadius: !isMine ? '4px' : '16px',
                                  backgroundColor: isMine ? '#111827' : '#FFFFFF',
                                  color: isMine ? '#FFFFFF' : '#111827',
                                  border: isMine ? 'none' : '1px solid #E5E7EB',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                  opacity: m.optimistic ? 0.78 : 1,
                                }}
                              >
                                <ChatMessageContent content={m.content} isMine={isMine} />
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  marginTop: '3px',
                                  padding: '0 3px',
                                  fontSize: '11px',
                                  color: '#9CA3AF',
                                }}
                              >
                                <span>{timeStr}</span>
                                {isMine && (
                                  <>
                                    <DeliveryStatusIcon
                                      optimistic={m.optimistic}
                                      failed={m.failed}
                                      read={m.read}
                                    />
                                    {m.failed && (
                                      <button
                                        type="button"
                                        onClick={() => dispatchMessage(m.content, m._id)}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          border: 'none',
                                          background: 'none',
                                          color: '#DC2626',
                                          fontSize: '11px',
                                          fontWeight: 600,
                                          cursor: 'pointer',
                                          padding: 0,
                                        }}
                                      >
                                        <RotateCcw style={{ width: 11, height: 11 }} /> Retry
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </Fragment>
                        );
                      })
                    )}

                    {peerTypingLabel && (
                      <div style={{ alignSelf: 'flex-start', marginTop: '4px' }}>
                        <TypingDotsPill label={peerTypingLabel} />
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* SendiYou Group Members Slide-Over Drawer */}
                  {activeConvo.type === 'sendiyou' && showMembers && (
                    <div
                      style={{
                        width: '260px',
                        flexShrink: 0,
                        borderLeft: '1px solid #E5E7EB',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          padding: '12px 16px',
                          borderBottom: '1px solid #E5E7EB',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827' }}>
                          Group Members
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowMembers(false)}
                          style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', padding: 2 }}
                        >
                          <X style={{ width: 16, height: 16 }} />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto">
                        {groupMembers.map((member) => {
                          const canClickMember = Boolean(member.isRevealed && !member.isSelf && !String(member.id).startsWith('anon_'));
                          return (
                            <div
                              key={member.alias + member.id}
                              style={{
                                padding: '12px 16px',
                                borderBottom: '1px solid #F3F4F6',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                              }}
                            >
                              <div
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: '50%',
                                  backgroundColor: member.isSelf ? '#111827' : '#F3F4F6',
                                  color: member.isSelf ? '#FFFFFF' : '#374151',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  overflow: 'hidden',
                                  flexShrink: 0,
                                }}
                              >
                                {member.avatarUrl ? (
                                  <img src={member.avatarUrl} alt={member.name || member.alias} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  member.alias
                                )}
                              </div>

                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                                  <span>Member {member.alias}{member.isSelf ? ' (You)' : ''}</span>
                                  {member.isRevealed ? (
                                    <Unlock style={{ width: 12, height: 12, color: '#059669' }} />
                                  ) : (
                                    <Lock style={{ width: 12, height: 12, color: '#9CA3AF' }} />
                                  )}
                                </div>
                                {member.name && (
                                  <div style={{ fontSize: '11.5px', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {member.name}
                                  </div>
                                )}
                              </div>

                              {canClickMember && (
                                <Link to={`/profile/${member.id}`} style={{ color: '#6B7280' }} title="View revealed profile">
                                  <ChevronRight style={{ width: 15, height: 15 }} />
                                </Link>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* ── Message Composer ───────────────────────────── */}
                {activeConvo.type === 'sendiyou' && activeConvo.sendiyou?.isExpired ? (
                  <div
                    style={{
                      padding: '16px',
                      backgroundColor: '#FAFAFA',
                      borderTop: '1px solid #E5E7EB',
                      textAlign: 'center',
                      fontSize: '13px',
                      color: '#6B7280',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    <AlertCircle style={{ width: 15, height: 15, color: '#DC2626' }} />
                    <span>This 7-day SendiYou connection has ended.</span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSend}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#FFFFFF',
                      borderTop: '1px solid #E5E7EB',
                    }}
                  >
                    {sendError && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#FEF2F2',
                          border: '1px solid #FECACA',
                          color: '#991B1B',
                          fontSize: '12px',
                          marginBottom: '8px',
                        }}
                      >
                        <span>{sendError}</span>
                        <button
                          type="button"
                          onClick={() => setSendError('')}
                          style={{ background: 'none', border: 'none', color: '#991B1B', cursor: 'pointer' }}
                        >
                          <X style={{ width: 13, height: 13 }} />
                        </button>
                      </div>
                    )}

                    {/* Attached Image Preview Pill */}
                    {attachedImgUrl && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '6px 10px 6px 6px',
                          borderRadius: '10px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FAFAFA',
                          marginBottom: '8px',
                        }}
                      >
                        <img
                          src={attachedImgUrl}
                          alt="Attachment preview"
                          style={{ width: 40, height: 40, borderRadius: '7px', objectFit: 'cover' }}
                        />
                        <span style={{ fontSize: '12px', fontWeight: 500, color: '#374151' }}>
                          Photo ready to send
                        </span>
                        <button
                          type="button"
                          onClick={() => setAttachedImgUrl('')}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: '#E5E7EB',
                            color: '#111827',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <X style={{ width: 12, height: 12 }} />
                        </button>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                      {canAttachImage && (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={handleImagePick}
                          />
                          <button
                            type="button"
                            disabled={uploadingImg}
                            onClick={() => fileInputRef.current?.click()}
                            title="Attach screenshot or image"
                            style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '11px',
                              border: '1px solid #E5E7EB',
                              backgroundColor: '#FAFAFA',
                              color: '#374151',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: uploadingImg ? 'wait' : 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            {uploadingImg ? (
                              <Loader style={{ width: 17, height: 17 }} className="animate-spin" />
                            ) : (
                              <ImagePlus style={{ width: 18, height: 18 }} />
                            )}
                          </button>
                        </>
                      )}

                      <textarea
                        ref={inputRef}
                        rows={1}
                        value={newMsg}
                        onChange={handleInputChange}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                        maxLength={1900}
                        placeholder="Write a message… (Enter to send, Shift+Enter for new line)"
                        style={{
                          flex: 1,
                          minHeight: '42px',
                          maxHeight: '112px',
                          padding: '10px 14px',
                          borderRadius: '11px',
                          border: '1px solid #D1D5DB',
                          backgroundColor: '#FAFAFA',
                          color: '#111827',
                          fontFamily: CHAT_FONT,
                          fontSize: '14px',
                          lineHeight: 1.45,
                          resize: 'none',
                          outline: 'none',
                        }}
                      />

                      <button
                        type="submit"
                        disabled={(!newMsg.trim() && !attachedImgUrl) || uploadingImg}
                        style={{
                          height: '42px',
                          padding: '0 16px',
                          borderRadius: '11px',
                          border: 'none',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          fontFamily: CHAT_FONT,
                          fontSize: '13.5px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: !newMsg.trim() && !attachedImgUrl ? 'not-allowed' : 'pointer',
                          opacity: !newMsg.trim() && !attachedImgUrl ? 0.4 : 1,
                          flexShrink: 0,
                        }}
                      >
                        <Send style={{ width: 15, height: 15 }} />
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
