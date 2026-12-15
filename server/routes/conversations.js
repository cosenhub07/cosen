const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { supabase } = require('../config/db');
const {
  checkChatRateLimit,
  validateAndSanitizeMessage,
  formatPreviewText,
  buildSendiYouContext,
} = require('../utils/chatSecurity');

/**
 * Ensures participant_a < participant_b so the UNIQUE constraint
 * never cares about who initiated the conversation.
 */
const ordered = (idA, idB) => (idA < idB ? [idA, idB] : [idB, idA]);

const mapConvo = (row, myId) => {
  if (!row) return null;
  const isA = row.participant_a === myId;
  const other = isA ? row.user_b : row.user_a;
  return {
    id: row.id,
    type: 'direct',
    lastMessage: formatPreviewText(row.last_message),
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    other: other
      ? {
          _id: other.id,
          name: other.name,
          avatarUrl: other.avatar_url || '',
          department: other.department || '',
          isSellerVerified: other.id_card_status === 'approved',
        }
      : null,
    unreadCount: row.unread_count ?? 0,
  };
};

const mapDM = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    read: Boolean(row.read),
    createdAt: row.created_at,
    sender: row.sender
      ? { _id: row.sender.id, name: row.sender.name, avatarUrl: row.sender.avatar_url || '' }
      : undefined,
  };
};

// ─────────────────────────────────────────────────────────────
// GET /api/conversations — Unified 3-Tab Campus Inbox: Direct + Orders + SendiYou
// ─────────────────────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Direct Inquiry Conversations
    const { data: dmRows, error: dmErr } = await supabase
      .from('conversations')
      .select(`
        *,
        user_a:users!participant_a(id, name, avatar_url, department, id_card_status),
        user_b:users!participant_b(id, name, avatar_url, department, id_card_status)
      `)
      .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (dmErr) throw dmErr;

    const dmIds = (dmRows || []).map((r) => r.id);
    const dmUnreadMap = {};
    if (dmIds.length > 0) {
      const { data: unreadRows } = await supabase
        .from('direct_messages')
        .select('conversation_id')
        .in('conversation_id', dmIds)
        .neq('sender_id', userId)
        .eq('read', false);

      (unreadRows || []).forEach((r) => {
        dmUnreadMap[r.conversation_id] = (dmUnreadMap[r.conversation_id] || 0) + 1;
      });
    }

    const directConversations = (dmRows || []).map((r) =>
      mapConvo({ ...r, unread_count: dmUnreadMap[r.id] || 0 }, userId)
    );

    // 2. All User Orders (Both Standard/Playground Orders AND SendiYou Connections)
    const orderSelect = `
      id, created_at, updated_at, status, price, revealed_ids, buyer_revealed, seller_revealed,
      buyer_ids, buyer_id, seller_id, service_id, member_aliases,
      service:services!service_id(id, title, category, display_name, expires_at, group_size),
      buyer:users!buyer_id(id, name, avatar_url, department, id_card_status),
      seller:users!seller_id(id, name, avatar_url, department, id_card_status)
    `;

    const [directOrdersRes, groupOrdersRes] = await Promise.all([
      supabase
        .from('orders')
        .select(orderSelect)
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false })
        .limit(80),
      supabase
        .from('orders')
        .select(orderSelect)
        .contains('buyer_ids', [userId])
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    const seenOrderIds = new Set();
    const allOrders = [...(directOrdersRes.data || []), ...(groupOrdersRes.data || [])].filter(
      (o) => {
        if (!o?.id || seenOrderIds.has(o.id)) return false;
        seenOrderIds.add(o.id);
        return true;
      }
    );

    const allOrderIds = allOrders.map((o) => o.id);
    const orderUnreadMap = {};
    const latestOrderMsgMap = {};

    if (allOrderIds.length > 0) {
      const [unreadOrderMsgs, recentOrderMsgs] = await Promise.all([
        supabase
          .from('messages')
          .select('order_id')
          .in('order_id', allOrderIds)
          .neq('sender_id', userId)
          .eq('read', false),
        supabase
          .from('messages')
          .select('order_id, content, created_at')
          .in('order_id', allOrderIds)
          .order('created_at', { ascending: false })
          .limit(300),
      ]);

      (unreadOrderMsgs.data || []).forEach((r) => {
        orderUnreadMap[r.order_id] = (orderUnreadMap[r.order_id] || 0) + 1;
      });

      (recentOrderMsgs.data || []).forEach((m) => {
        if (!latestOrderMsgMap[m.order_id]) {
          latestOrderMsgMap[m.order_id] = m;
        }
      });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const orderThreads = [];
    const sendiThreads = [];

    allOrders.forEach((o) => {
      const lastMsg = latestOrderMsgMap[o.id];
      const isSendi = o.service?.category === 'SendiYou';

      if (isSendi) {
        const expDate = o.service?.expires_at ? new Date(o.service.expires_at) : null;
        const isExpired = Boolean(expDate && expDate <= now);
        // Keep recently expired SendiYou chats visible for 7 days with clear "Expired" state
        if (isExpired && expDate < sevenDaysAgo) return;

        const ctx = buildSendiYouContext(o);
        const isSeller = o.seller_id === userId;

        let otherId = null;
        let otherName = 'SendiYou Connection';
        let otherAvatar = '';

        if (ctx.isGroup) {
          const groupTitle = o.service?.title || 'SendiYou Group';
          otherName = isSeller
            ? `${groupTitle} (${o.buyer_ids?.length || 0}/${ctx.groupSize})`
            : groupTitle;
        } else if (isSeller) {
          if (o.buyer) {
            if (ctx.isMutuallyRevealed1on1) {
              otherId = o.buyer.id;
              otherName = o.buyer.name;
              otherAvatar = o.buyer.avatar_url || '';
            } else {
              otherId = null;
              otherName = 'SendiYou Match';
              otherAvatar = '';
            }
          } else {
            otherName = 'Waiting for match…';
          }
        } else if (o.seller) {
          if (ctx.isMutuallyRevealed1on1) {
            otherId = o.seller.id;
            otherName = o.seller.name;
            otherAvatar = o.seller.avatar_url || '';
          } else {
            otherId = null;
            otherName = ctx.displayName;
            otherAvatar = '';
          }
        }

        sendiThreads.push({
          id: o.id,
          type: 'sendiyou',
          lastMessage: lastMsg
            ? formatPreviewText(lastMsg.content)
            : isSeller && !o.buyer_id
              ? 'Waiting for a campus match…'
              : 'Anonymous connection started',
          lastMessageAt: lastMsg ? lastMsg.created_at : o.created_at,
          createdAt: o.created_at,
          other: { _id: otherId, name: otherName, avatarUrl: otherAvatar },
          unreadCount: isExpired ? 0 : (orderUnreadMap[o.id] || 0),
          sendiyou: {
            isExpired,
            expiresAt: o.service?.expires_at || null,
            groupSize: ctx.groupSize,
            joinedCount: o.buyer_ids?.length || 0,
            iHaveRevealed: ctx.revealedIds.includes(userId),
            isMutuallyRevealed: ctx.isMutuallyRevealed1on1,
            myAlias: ctx.memberAliases[userId] || null,
            isSeller,
          },
        });
      } else {
        // Standard Marketplace / Food Friendship / Playground Order Chat
        const isBuyer = o.buyer_id === userId;
        const peer = isBuyer ? o.seller : o.buyer;

        orderThreads.push({
          id: o.id,
          type: 'order',
          lastMessage: lastMsg
            ? formatPreviewText(lastMsg.content)
            : `Order · ${o.service?.title || 'Campus Service'}`,
          lastMessageAt: lastMsg ? lastMsg.created_at : (o.updated_at || o.created_at),
          createdAt: o.created_at,
          other: peer
            ? {
                _id: peer.id,
                name: peer.name,
                avatarUrl: peer.avatar_url || '',
                department: peer.department || '',
                isSellerVerified: peer.id_card_status === 'approved',
              }
            : { _id: null, name: 'Campus Peer', avatarUrl: '' },
          unreadCount: orderUnreadMap[o.id] || 0,
          orderMeta: {
            orderId: o.id,
            status: o.status,
            price: o.price,
            category: o.service?.category || 'Service',
            serviceTitle: o.service?.title || 'Campus Order',
            isBuyer,
          },
        });
      }
    });

    const merged = [...directConversations, ...orderThreads, ...sendiThreads].sort(
      (a, b) => new Date(b.lastMessageAt || b.createdAt) - new Date(a.lastMessageAt || a.createdAt)
    );

    res.json({ success: true, conversations: merged });
  } catch (err) {
    console.error('GET /conversations error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/conversations/start — create or fetch existing DM conversation
// ─────────────────────────────────────────────────────────────
router.post('/start', protect, async (req, res) => {
  try {
    const { recipientId } = req.body;
    const userId = req.user._id;

    if (!recipientId) return res.status(400).json({ success: false, message: 'recipientId required' });
    if (recipientId === userId) return res.status(400).json({ success: false, message: 'Cannot message yourself' });

    const { data: recipient } = await supabase
      .from('users')
      .select('id, name, avatar_url, is_suspended')
      .eq('id', recipientId)
      .maybeSingle();
    if (!recipient || recipient.is_suspended) {
      return res.status(404).json({ success: false, message: 'User not available' });
    }

    const [pA, pB] = ordered(userId, recipientId);

    let { data: convo } = await supabase
      .from('conversations')
      .select(`
        *,
        user_a:users!participant_a(id, name, avatar_url, department, id_card_status),
        user_b:users!participant_b(id, name, avatar_url, department, id_card_status)
      `)
      .eq('participant_a', pA)
      .eq('participant_b', pB)
      .maybeSingle();

    if (!convo) {
      const { data: created, error } = await supabase
        .from('conversations')
        .insert({ participant_a: pA, participant_b: pB })
        .select(`
          *,
          user_a:users!participant_a(id, name, avatar_url, department, id_card_status),
          user_b:users!participant_b(id, name, avatar_url, department, id_card_status)
        `)
        .single();
      if (error) throw error;
      convo = created;
    }

    res.json({ success: true, conversation: mapConvo(convo, userId) });
  } catch (err) {
    console.error('POST /conversations/start error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/conversations/:id/messages — fetch DM messages & mark read
// ─────────────────────────────────────────────────────────────
router.get('/:id/messages', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const { data: convo } = await supabase
      .from('conversations')
      .select('id, participant_a, participant_b')
      .eq('id', id)
      .maybeSingle();

    if (!convo) return res.status(404).json({ success: false, message: 'Conversation not found' });
    if (convo.participant_a !== userId && convo.participant_b !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { data: messages, error } = await supabase
      .from('direct_messages')
      .select('*, sender:users!sender_id(id, name, avatar_url)')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

    if (error) throw error;

    const { data: updatedUnread } = await supabase
      .from('direct_messages')
      .update({ read: true })
      .eq('conversation_id', id)
      .neq('sender_id', userId)
      .eq('read', false)
      .select('id');

    const io = req.app.get('io');
    if (io && updatedUnread?.length) {
      io.to(`dm_${id}`).emit('dm_seen', {
        conversationId: id,
        seenBy: userId,
        seenAt: new Date().toISOString(),
      });
      io.to(`user:${userId}`).emit('unread_refresh');
    }

    res.json({ success: true, messages: (messages || []).map(mapDM) });
  } catch (err) {
    console.error('GET /conversations/:id/messages error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/conversations/:id/messages — send a DM (rate-limited + personal push)
// ─────────────────────────────────────────────────────────────
router.post('/:id/messages', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const { data: convo } = await supabase
      .from('conversations')
      .select('id, participant_a, participant_b')
      .eq('id', id)
      .maybeSingle();

    if (!convo) return res.status(404).json({ success: false, message: 'Not found' });
    if (convo.participant_a !== userId && convo.participant_b !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const rate = checkChatRateLimit(userId);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        message: `Sending too fast. Please wait ${rate.retryAfterSec}s before sending another message.`,
      });
    }

    const check = validateAndSanitizeMessage(req.body?.content, { allowImage: true });
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { data: msg, error } = await supabase
      .from('direct_messages')
      .insert({
        conversation_id: id,
        sender_id: userId,
        content: check.content,
      })
      .select('*, sender:users!sender_id(id, name, avatar_url)')
      .single();

    if (error) throw error;

    await supabase
      .from('conversations')
      .update({
        last_message: check.previewText,
        last_message_at: new Date().toISOString(),
      })
      .eq('id', id);

    const mapped = mapDM(msg);

    const io = req.app.get('io');
    if (io) {
      io.to(`dm_${id}`).emit('receive_dm', mapped);
      // Push instant inbox & unread badge updates to BOTH participants even if viewing another chat
      io.to(`user:${convo.participant_a}`).emit('inbox_update', { threadId: id, type: 'direct' });
      io.to(`user:${convo.participant_b}`).emit('inbox_update', { threadId: id, type: 'direct' });
    }

    res.status(201).json({
      success: true,
      message: mapped,
      safetyHint: check.hasBypassSignal,
    });
  } catch (err) {
    console.error('POST /conversations/:id/messages error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/conversations/unread-count — accurate unread count across Direct + Orders + SendiYou
// ─────────────────────────────────────────────────────────────
router.get('/unread-count', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    let totalCount = 0;

    // 1. Direct Messages unread count
    const { data: convos } = await supabase
      .from('conversations')
      .select('id')
      .or(`participant_a.eq.${userId},participant_b.eq.${userId}`);

    if (convos?.length) {
      const dmIds = convos.map((c) => c.id);
      const { count: dmCount } = await supabase
        .from('direct_messages')
        .select('id', { count: 'exact', head: true })
        .in('conversation_id', dmIds)
        .neq('sender_id', userId)
        .eq('read', false);

      totalCount += dmCount || 0;
    }

    // 2. Order + Active SendiYou Messages unread count (NEVER skipped even if convos is empty!)
    const [directOrdersRes, groupOrdersRes] = await Promise.all([
      supabase
        .from('orders')
        .select('id, service:services!service_id(category, expires_at)')
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
        .neq('status', 'cancelled'),
      supabase
        .from('orders')
        .select('id, service:services!service_id(category, expires_at)')
        .contains('buyer_ids', [userId]),
    ]);

    const now = new Date();
    const validOrderIds = Array.from(
      new Set(
        [...(directOrdersRes.data || []), ...(groupOrdersRes.data || [])]
          .filter((o) => {
            if (o.service?.category === 'SendiYou' && o.service?.expires_at) {
              return new Date(o.service.expires_at) > now;
            }
            return true;
          })
          .map((o) => o.id)
      )
    );

    if (validOrderIds.length > 0) {
      const { count: orderMsgCount } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .in('order_id', validOrderIds)
        .neq('sender_id', userId)
        .eq('read', false);

      totalCount += orderMsgCount || 0;
    }

    res.json({ success: true, count: totalCount });
  } catch {
    res.status(500).json({ success: false, count: 0 });
  }
});

module.exports = router;
