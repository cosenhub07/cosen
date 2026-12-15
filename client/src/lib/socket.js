import { io } from 'socket.io-client';
import api from './api';

const SOCKET_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') ||
  (import.meta.env.PROD ? 'https://cosen-api.onrender.com' : 'http://localhost:5000');

let sharedSocket = null;
let connectedUserId = null;
let connectingPromise = null;
let onlineSet = new Set();
const presenceListeners = new Set();

function notifyPresence() {
  const snapshot = new Set(onlineSet);
  presenceListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      /* ignore */
    }
  });
}

async function fetchSocketToken() {
  try {
    const { data } = await api.get('/auth/socket-token');
    return data?.token || null;
  } catch {
    return null;
  }
}

/**
 * Returns a single shared authenticated Socket.io client for the logged-in user.
 * Prevents duplicate connections across Navbar, Messages, and OrderDetail.
 */
export async function ensureSharedSocket(userId) {
  if (!userId) return null;
  const uid = String(userId);

  if (sharedSocket && connectedUserId === uid) {
    if (!sharedSocket.connected && !connectingPromise) {
      const freshToken = await fetchSocketToken();
      if (freshToken) sharedSocket.auth = { token: freshToken };
      sharedSocket.connect();
    }
    return sharedSocket;
  }

  if (connectingPromise && connectedUserId === uid) {
    return connectingPromise;
  }

  disconnectSharedSocket();
  connectedUserId = uid;

  connectingPromise = (async () => {
    const token = await fetchSocketToken();

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: token ? { token } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => {
      socket.emit('get_online_users');
    });

    socket.io.on('reconnect_attempt', async () => {
      const fresh = await fetchSocketToken();
      if (fresh) {
        socket.auth = { token: fresh };
      }
    });

    socket.on('online_users_list', (ids) => {
      onlineSet = new Set((ids || []).map(String));
      notifyPresence();
    });

    socket.on('user_online', (id) => {
      if (id) {
        onlineSet.add(String(id));
        notifyPresence();
      }
    });

    socket.on('user_offline', (id) => {
      if (id) {
        onlineSet.delete(String(id));
        notifyPresence();
      }
    });

    sharedSocket = socket;
    connectingPromise = null;
    return socket;
  })();

  return connectingPromise;
}

export function getActiveSocket() {
  return sharedSocket;
}

export function subscribeOnlineUsers(listener) {
  presenceListeners.add(listener);
  listener(new Set(onlineSet));
  return () => {
    presenceListeners.delete(listener);
  };
}

export function disconnectSharedSocket() {
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
  connectedUserId = null;
  connectingPromise = null;
  onlineSet = new Set();
  notifyPresence();
}
