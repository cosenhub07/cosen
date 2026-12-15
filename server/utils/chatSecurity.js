/**
 * Shared Chat Security, Rate-Limiting, Attachment Sanitization & SendiYou Masking
 */

const RATE_WINDOW_MS = 15 * 1000;
const MAX_MESSAGES_PER_WINDOW = 25;
const MAX_CONTENT_LENGTH = 1950;

// Map<userId, number[]>
const userMessageTimestamps = new Map();

function generateAlias(index) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let alias = '';
  let n = index;
  do {
    alias = letters[n % 26] + alias;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return alias;
}

function checkChatRateLimit(userId) {
  const now = Date.now();
  const key = String(userId);
  const recent = (userMessageTimestamps.get(key) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );

  if (recent.length >= MAX_MESSAGES_PER_WINDOW) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  userMessageTimestamps.set(key, recent);
  return { allowed: true, retryAfterSec: 0 };
}

const IMG_TAG_REGEX = /^\[img:(https:\/\/[^\s[\]"'<>]+)\](?:\n([\s\S]*))?$/;
const BYPASS_PAYMENT_REGEX =
  /([a-zA-Z0-9.\-_]{2,}@(okaxis|oksbi|okhdfcbank|okicici|ybl|paytm|ibl|axl|upi|apl)\b)|(\b(?:gpay|phonepe|paytm\s*karo|pay\s*outside|direct\s*upi)\b)/i;

function validateAndSanitizeMessage(rawContent, { allowImage = true } = {}) {
  if (typeof rawContent !== 'string') {
    return { valid: false, error: 'Message content must be text.' };
  }

  // Strip null bytes and invisible control chars (preserve \n and \t)
  const cleaned = rawContent.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

  if (!cleaned) {
    return { valid: false, error: 'Message cannot be empty.' };
  }
  if (cleaned.length > MAX_CONTENT_LENGTH) {
    return {
      valid: false,
      error: `Message is too long (maximum ${MAX_CONTENT_LENGTH} characters).`,
    };
  }

  const imgMatch = cleaned.match(IMG_TAG_REGEX);
  if (imgMatch) {
    if (!allowImage) {
      return {
        valid: false,
        error: 'Image attachments are locked in anonymous SendiYou chats until identities are revealed.',
      };
    }
    const caption = (imgMatch[2] || '').trim();
    const previewText = caption ? `📷 ${caption.slice(0, 80)}` : '📷 Photo';
    return {
      valid: true,
      content: cleaned,
      previewText,
      hasBypassSignal: BYPASS_PAYMENT_REGEX.test(caption),
    };
  }

  // Reject malformed [img:...] tags pointing to non-HTTPS URLs
  if (cleaned.startsWith('[img:')) {
    return { valid: false, error: 'Invalid image attachment URL.' };
  }

  return {
    valid: true,
    content: cleaned,
    previewText: cleaned.replace(/\s+/g, ' ').slice(0, 120),
    hasBypassSignal: BYPASS_PAYMENT_REGEX.test(cleaned),
  };
}

function formatPreviewText(rawContent) {
  if (!rawContent) return '';
  const m = String(rawContent).match(IMG_TAG_REGEX);
  if (m) {
    const cap = (m[2] || '').trim();
    return cap ? `📷 ${cap.slice(0, 80)}` : '📷 Photo';
  }
  return String(rawContent).replace(/\s+/g, ' ').slice(0, 120);
}

/**
 * Computes alias map & whether SendiYou identities are revealed.
 * - 1-on-1 SendiYou: requires MUTUAL reveal (both buyer & seller revealed) before exposing real identity to the other party.
 * - Group SendiYou: individual opt-in reveal per member (`revealed_ids.includes(memberId)`).
 */
function buildSendiYouContext(order) {
  const isSendiYou = order?.service?.category === 'SendiYou';
  const groupSize = order?.service?.group_size || 1;
  const isGroup = groupSize > 1;
  const allMemberIds = Array.from(
    new Set([order.seller_id, order.buyer_id, ...(order.buyer_ids || [])].filter(Boolean))
  );

  const memberAliases = { ...(order.member_aliases || {}) };
  allMemberIds.forEach((id, idx) => {
    if (!memberAliases[id]) {
      memberAliases[id] = generateAlias(idx);
    }
  });

  const revealedIds = Array.isArray(order.revealed_ids) ? order.revealed_ids : [];
  const isMutuallyRevealed1on1 =
    !isGroup &&
    ((Boolean(order.buyer_revealed) && Boolean(order.seller_revealed)) ||
      (Boolean(order.buyer_id) &&
        Boolean(order.seller_id) &&
        revealedIds.includes(order.buyer_id) &&
        revealedIds.includes(order.seller_id)));

  return {
    isSendiYou,
    isGroup,
    groupSize,
    allMemberIds,
    memberAliases,
    revealedIds,
    isMutuallyRevealed1on1,
    displayName: order?.service?.display_name || 'Anonymous Poster',
  };
}

/**
 * Masks an order message row BEFORE sending it to `viewerId` (or to a shared Socket room when viewerId === null).
 * When `viewerId === null` (shared Socket broadcast), unrevealed SendiYou senders NEVER leak real UUID/name/avatar.
 */
function maskOrderMessage(row, order, viewerId = null) {
  if (!row) return null;
  const { sender, ...msg } = row;
  const ctx = buildSendiYouContext(order);

  if (!ctx.isSendiYou) {
    return {
      _id: msg.id,
      orderId: msg.order_id,
      senderId: msg.sender_id,
      content: msg.content,
      read: Boolean(msg.read),
      createdAt: msg.created_at,
      sender: sender
        ? {
            _id: sender.id,
            name: sender.name,
            avatarUrl: sender.avatar_url || '',
            avatar: { public_id: sender.avatar_public_id || '', url: sender.avatar_url || '' },
          }
        : undefined,
    };
  }

  const realSenderId = msg.sender_id;
  const alias = ctx.memberAliases[realSenderId] || '?';
  const isViewerSelf = Boolean(viewerId && realSenderId === viewerId);

  const canExposeIdentity = ctx.isGroup
    ? ctx.revealedIds.includes(realSenderId)
    : ctx.isMutuallyRevealed1on1;

  if (isViewerSelf || canExposeIdentity) {
    return {
      _id: msg.id,
      orderId: msg.order_id,
      senderId: realSenderId,
      senderAlias: alias,
      isMine: isViewerSelf,
      content: msg.content,
      read: Boolean(msg.read),
      createdAt: msg.created_at,
      sender: sender
        ? {
            _id: canExposeIdentity ? sender.id : (isViewerSelf ? sender.id : null),
            name: canExposeIdentity
              ? sender.name
              : 'You',
            alias,
            avatarUrl: canExposeIdentity ? (sender.avatar_url || '') : '',
            avatar: {
              public_id: '',
              url: canExposeIdentity ? (sender.avatar_url || '') : '',
            },
          }
        : { _id: isViewerSelf ? realSenderId : null, name: 'You', alias, avatar: { url: '' } },
    };
  }

  // Strictly masked anonymous payload — zero real user ID, name, or photo over the wire
  const maskedLabel = ctx.isGroup
    ? `Member ${alias}`
    : realSenderId === order.seller_id
      ? ctx.displayName
      : 'SendiYou Match';

  return {
    _id: msg.id,
    orderId: msg.order_id,
    senderId: `anon_${alias}`,
    senderAlias: alias,
    isMine: false,
    content: msg.content,
    read: Boolean(msg.read),
    createdAt: msg.created_at,
    sender: {
      _id: null,
      name: maskedLabel,
      alias,
      avatarUrl: '',
      avatar: { public_id: '', url: '' },
    },
  };
}

module.exports = {
  generateAlias,
  checkChatRateLimit,
  validateAndSanitizeMessage,
  formatPreviewText,
  buildSendiYouContext,
  maskOrderMessage,
};
