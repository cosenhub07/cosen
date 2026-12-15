const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { supabase } = require('../config/db');
const {
  checkChatRateLimit,
  validateAndSanitizeMessage,
  buildSendiYouContext,
  maskOrderMessage,
} = require('../utils/chatSecurity');

// Verify user is buyer, seller, OR group member of the order (with service metadata)
const verifyOrderAccess = async (orderId, userId) => {
  const { data: order } = await supabase
    .from('orders')
    .select(`
      id, status, buyer_id, seller_id, buyer_ids, member_aliases,
      revealed_ids, buyer_revealed, seller_revealed,
      service:services!service_id(id, title, category, display_name, group_size, expires_at)
    `)
    .eq('id', orderId)
    .maybeSingle();

  if (!order) return null;
  const isParty =
    order.buyer_id === userId ||
    order.seller_id === userId ||
    (order.buyer_ids || []).includes(userId);
  return isParty ? order : false;
};

// ─────────────────────────────────────────────────────────────
// GET /api/messages/order/:orderId — get all messages for an order (masked if SendiYou)
// ─────────────────────────────────────────────────────────────
router.get('/order/:orderId', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const access = await verifyOrderAccess(req.params.orderId, userId);
    if (!access) return res.status(403).json({ success: false, message: 'Access denied' });

    const { data: messages, error } = await supabase
      .from('messages')
      .select('*, sender:users!sender_id(id, name, avatar_url, avatar_public_id)')
      .eq('order_id', req.params.orderId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // Mark unread messages (not sent by current user) as read
    const { data: updatedUnread } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('order_id', req.params.orderId)
      .neq('sender_id', userId)
      .eq('read', false)
      .select('id');

    const io = req.app.get('io');
    if (io && updatedUnread?.length) {
      io.to(req.params.orderId).emit('order_seen', {
        orderId: req.params.orderId,
        seenAt: new Date().toISOString(),
      });
      io.to(`user:${userId}`).emit('unread_refresh');
    }

    const ctx = buildSendiYouContext(access);
    let membersMap = {};
    if (ctx.allMemberIds.length > 0) {
      const { data: memberProfiles } = await supabase
        .from('users')
        .select('id, name, avatar_url, department, year_of_study')
        .in('id', ctx.allMemberIds);

      (memberProfiles || []).forEach((p) => {
        membersMap[p.id] = p;
      });
    }

    const members = ctx.allMemberIds.map((id) => {
      const profile = membersMap[id] || {};
      const alias = ctx.memberAliases[id] || '?';
      const isSelf = id === userId;
      const isRevealed = ctx.revealedIds.includes(id);
      const canSeeRealProfile = !ctx.isSendiYou || isSelf || (ctx.isGroup ? isRevealed : ctx.isMutuallyRevealed1on1);

      return {
        id: canSeeRealProfile ? id : `anon_${alias}`,
        isSelf,
        alias,
        isRevealed,
        name: canSeeRealProfile ? (profile.name || null) : null,
        avatarUrl: canSeeRealProfile ? (profile.avatar_url || null) : null,
        department: canSeeRealProfile ? (profile.department || null) : null,
        yearOfStudy: canSeeRealProfile ? (profile.year_of_study || null) : null,
      };
    });

    const myAlias = ctx.memberAliases[userId] || null;

    res.status(200).json({
      success: true,
      messages: (messages || []).map((m) => maskOrderMessage(m, access, userId)),
      myAlias,
      isMutuallyRevealed: ctx.isMutuallyRevealed1on1,
      revealedCount: ctx.revealedIds.length,
      iHaveRevealed: ctx.revealedIds.includes(userId),
      members,
    });
  } catch (error) {
    console.error('GET /messages/order error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/messages/order/:orderId — send a message (rate-limited & SendiYou-masked)
// ─────────────────────────────────────────────────────────────
router.post('/order/:orderId', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const access = await verifyOrderAccess(req.params.orderId, userId);
    if (!access) return res.status(403).json({ success: false, message: 'Access denied' });

    const ctx = buildSendiYouContext(access);
    if (ctx.isSendiYou && access.service?.expires_at) {
      if (new Date(access.service.expires_at) <= new Date()) {
        return res.status(400).json({
          success: false,
          message: 'This 7-day SendiYou connection has expired.',
        });
      }
    }

    const rate = checkChatRateLimit(userId);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        message: `Sending too fast. Please wait ${rate.retryAfterSec}s before sending another message.`,
      });
    }

    // Disallow image attachments in unrevealed SendiYou chats for campus safety
    const allowImage = !ctx.isSendiYou || (ctx.isGroup ? false : ctx.isMutuallyRevealed1on1);
    const check = validateAndSanitizeMessage(req.body?.content, { allowImage });
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        order_id: req.params.orderId,
        sender_id: userId,
        content: check.content,
      })
      .select('*, sender:users!sender_id(id, name, avatar_url, avatar_public_id)')
      .single();

    if (error) throw error;

    const senderView = maskOrderMessage(message, access, userId);

    // Broadcast per-member safely via personal rooms + order room (masked when anonymous)
    const io = req.app.get('io');
    if (io) {
      const broadcastPayload = ctx.isSendiYou
        ? maskOrderMessage(message, access, null)
        : senderView;

      io.to(req.params.orderId).emit('receive_message', broadcastPayload);

      ctx.allMemberIds.forEach((memberId) => {
        io.to(`user:${memberId}`).emit('inbox_update', {
          threadId: req.params.orderId,
          type: ctx.isSendiYou ? 'sendiyou' : 'order',
        });
      });
    }

    res.status(201).json({
      success: true,
      message: senderView,
      safetyHint: check.hasBypassSignal,
    });
  } catch (error) {
    console.error('POST /messages/order error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
