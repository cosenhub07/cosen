import axios from 'axios';
import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

// In production, always use the real backend URL.
// In local dev, Vite's proxy handles /api → localhost:5000.
const isProd = import.meta.env.PROD; // true when built with `vite build`
let BASE_URL = import.meta.env.VITE_API_URL
  || (isProd ? 'https://api.cosen.online/api' : '/api');

// Ensure /api suffix
if (BASE_URL !== '/api' && !BASE_URL.endsWith('/api')) {
  BASE_URL = BASE_URL.replace(/\/+$/, '') + '/api';
}
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(isNative ? { 'X-Cosen-Platform': 'capacitor' } : {}),
  },
  withCredentials: true,
  timeout: 30000,
});

// On native Android/iOS, attach Bearer token as reliable fallback alongside cookies
api.interceptors.request.use((config) => {
  if (isNative) {
    const nativeToken = localStorage.getItem('cosen_native_token');
    if (nativeToken) {
      config.headers.Authorization = `Bearer ${nativeToken}`;
    }
  }
  return config;
});

// Handle 401 & 403 account suspension globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      localStorage.removeItem('cosen_token');
      localStorage.removeItem('cosen_native_token');
      localStorage.removeItem('cosen_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 403) {
      const msg = String(error.response?.data?.message || '').toLowerCase();
      if (msg.includes('suspended')) {
        const allowedPaths = ['/account-suspended', '/contact', '/login', '/terms', '/privacy', '/refund'];
        if (!allowedPaths.includes(window.location.pathname)) {
          window.location.href = '/account-suspended';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
