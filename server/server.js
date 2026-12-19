require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { connectDB } = require('./config/db');


// ── Connect to Supabase ──────────────────────────────────────
connectDB();

const app = express();
app.set('trust proxy', 1);

// ── Allowed Origins ──────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5000',
  // Native mobile app origins (Capacitor Android / iOS)
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  // Production frontend
  'https://cosen.online',
  'https://www.cosen.online',
  'https://api.cosen.online',
  'https://cosen.vercel.app',
];

// Support a comma-separated CLIENT_URL env variable for extra origins
if (process.env.CLIENT_URL) {
  process.env.CLIENT_URL.split(',').forEach((raw) => {
    const url = raw.trim();
    if (!url) return;
    if (url.startsWith('http')) {
      allowedOrigins.push(url);
    } else {
      allowedOrigins.push(`https://${url}`);
      allowedOrigins.push(`http://${url}`);
    }
  });
}

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. Postman, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    console.warn(`CORS blocked origin: ${origin}`);
    callback(new Error(`CORS policy does not allow origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Cosen-Platform'],
}));

// Handle preflight requests explicitly
app.options('*', cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Health check ────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: '🟢 Cosen API is running', env: process.env.NODE_ENV });
});

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/services',      require('./routes/services'));
app.use('/api/orders',        require('./routes/orders'));
app.use('/api/reviews',       require('./routes/reviews'));
app.use('/api/messages',      require('./routes/messages'));
app.use('/api/conversations',  require('./routes/conversations'));
app.use('/api/payments',      require('./routes/payments'));
app.use('/api/upload',        require('./routes/upload'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/sendiyou',      require('./routes/sendiyou'));
app.use('/api/admin',         require('./routes/admin'));
app.use('/api/payouts',       require('./routes/payouts'));
app.use('/api/banners',       require('./routes/banners'));


// ── 404 handler ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);

// ── Zero-Trust Socket.io Authentication & Room Engine ────────
const jwt = require('jsonwebtoken');
const { supabase } = require('./config/db');

const extractSocketJwt = (socket) => {
  if (socket.handshake?.auth?.token) {
    return String(socket.handshake.auth.token);
  }
  const rawCookie = socket.handshake?.headers?.cookie || '';
  const match = rawCookie.match(/(?:^|;\s*)cosen_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// Track online users: userId → Set of socketIds
const onlineUsers = new Map();

io.use(async (socket, next) => {
  try {
    const token = extractSocketJwt(socket);
    if (!token) {
      return next(new Error('AUTH_REQUIRED'));
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) {
      return next(new Error('INVALID_TOKEN'));
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, is_suspended')
      .eq('id', decoded.id)
      .maybeSingle();

    if (error || !user) {
      return next(new Error('USER_NOT_FOUND'));
    }
    if (user.is_suspended) {
      return next(new Error('ACCOUNT_SUSPENDED'));
    }

    socket.userId = String(user.id);
    return next();
  } catch {
    return next(new Error('AUTH_FAILED'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.userId;

  // Join personal push room so inbox & unread counts update live across all tabs
  socket.join(`user:${userId}`);

  // Register presence using strictly verified server identity
  if (!onlineUsers.has(userId)) {
    onlineUsers.set(userId, new Set());
  }
  const wasOffline = onlineUsers.get(userId).size === 0;
  onlineUsers.get(userId).add(socket.id);
  if (wasOffline) {
    io.emit('user_online', userId);
  }

  // Backward-compatible presence hook (never trusts client-supplied userId)
  socket.on('register_user', () => {
    socket.emit('online_users_list', Array.from(onlineUsers.keys()));
  });

  socket.on('get_online_users', () => {
    socket.emit('online_users_list', Array.from(onlineUsers.keys()));
  });

  // ── Authorized Order / SendiYou Room Join ───────────────────
  socket.on('join_order', async (orderId) => {
    if (!orderId || typeof orderId !== 'string') return;
    try {
      const { data: order } = await supabase
        .from('orders')
        .select('id, buyer_id, seller_id, buyer_ids')
        .eq('id', orderId)
        .maybeSingle();

      if (!order) return;
      const isAuthorized =
        order.buyer_id === userId ||
        order.seller_id === userId ||
        (Array.isArray(order.buyer_ids) && order.buyer_ids.includes(userId));

      if (!isAuthorized) return;
      socket.join(orderId);
    } catch (err) {
      console.error('[Socket] join_order auth error:', err.message);
    }
  });

  socket.on('leave_order', (orderId) => {
    if (orderId && typeof orderId === 'string') {
      socket.leave(orderId);
    }
  });

  // ── Authorized Direct Message Room Join ─────────────────────
  socket.on('join_dm', async (conversationId) => {
    if (!conversationId || typeof conversationId !== 'string') return;
    try {
      const { data: convo } = await supabase
        .from('conversations')
        .select('id, participant_a, participant_b')
        .eq('id', conversationId)
        .maybeSingle();

      if (!convo) return;
      if (convo.participant_a !== userId && convo.participant_b !== userId) return;

      socket.join(`dm_${conversationId}`);
    } catch (err) {
      console.error('[Socket] join_dm auth error:', err.message);
    }
  });

  socket.on('leave_dm', (conversationId) => {
    if (conversationId && typeof conversationId === 'string') {
      socket.leave(`dm_${conversationId}`);
    }
  });

  // ── Scoped Typing Indicators (Only if socket is authorized in room) ──
  socket.on('typing_dm', ({ conversationId, isTyping } = {}) => {
    if (!conversationId || !socket.rooms.has(`dm_${conversationId}`)) return;
    socket.to(`dm_${conversationId}`).emit('user_typing_dm', {
      conversationId,
      userId,
      isTyping: Boolean(isTyping),
    });
  });

  socket.on('typing_order', ({ orderId, isTyping, label } = {}) => {
    if (!orderId || !socket.rooms.has(orderId)) return;
    socket.to(orderId).emit('user_typing_order', {
      orderId,
      isTyping: Boolean(isTyping),
      label: typeof label === 'string' ? label.slice(0, 32) : 'Peer',
    });
  });

  // ── Live Seen Receipts ──────────────────────────────────────
  socket.on('mark_dm_seen', async ({ conversationId } = {}) => {
    if (!conversationId || !socket.rooms.has(`dm_${conversationId}`)) return;
    try {
      await supabase
        .from('direct_messages')
        .update({ read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId)
        .eq('read', false);

      socket.to(`dm_${conversationId}`).emit('dm_seen', {
        conversationId,
        seenBy: userId,
        seenAt: new Date().toISOString(),
      });
      io.to(`user:${userId}`).emit('unread_refresh');
    } catch {
      /* ignore */
    }
  });

  socket.on('mark_order_seen', async ({ orderId } = {}) => {
    if (!orderId || !socket.rooms.has(orderId)) return;
    try {
      await supabase
        .from('messages')
        .update({ read: true })
        .eq('order_id', orderId)
        .neq('sender_id', userId)
        .eq('read', false);

      socket.to(orderId).emit('order_seen', {
        orderId,
        seenAt: new Date().toISOString(),
      });
      io.to(`user:${userId}`).emit('unread_refresh');
    } catch {
      /* ignore */
    }
  });

  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        onlineUsers.delete(userId);
        io.emit('user_offline', userId);
      }
    }
  });
});

// ── Start server ────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV}`);
});
