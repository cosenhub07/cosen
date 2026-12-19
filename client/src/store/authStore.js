import { create } from 'zustand';
import { Capacitor } from '@capacitor/core';
import api from '../lib/api';

// Helper: persist Bearer token ONLY on native Capacitor builds (web stays HttpOnly cookie-only)
const saveNativeToken = (token) => {
  if (Capacitor.isNativePlatform() && token) {
    localStorage.setItem('cosen_native_token', token);
  }
};

// Purge any legacy JWT from localStorage (auth now uses an HttpOnly cookie)
localStorage.removeItem('cosen_token');

// Load persisted non-sensitive user profile from localStorage
let storedUser = null;
try {
  const userStr = localStorage.getItem('cosen_user');
  if (userStr && userStr !== 'undefined') {
    storedUser = JSON.parse(userStr);
  }
} catch (e) {
  console.error("Failed to parse stored user from localStorage", e);
  localStorage.removeItem('cosen_user');
}

// Load any pending verification email from sessionStorage
let storedPendingEmail = null;
try {
  storedPendingEmail = sessionStorage.getItem('cosen_pending_email') || null;
} catch {
  storedPendingEmail = null;
}

const useAuthStore = create((set, get) => ({
  user:         storedUser,
  pendingEmail: storedPendingEmail,
  loading:      false,
  error:        null,

  // ── Check User ─────────────────────────────────────────
  checkUser: async (email, phone) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/check-user', { email, phone });
      set({ loading: false });
      return { success: true, emailTaken: data.emailTaken, phoneTaken: data.phoneTaken };
    } catch (err) {
      set({ loading: false });
      // If it fails, we still allow proceeding so the actual register catches it, or return error
      return { success: false };
    }
  },

  // ── Register (Approach 1: Verify Email Before Creating User) ──
  register: async (formData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/register', formData);
      if (data.pendingVerification) {
        const email = data.email || formData.email?.toLowerCase()?.trim();
        sessionStorage.setItem('cosen_pending_email', email);
        localStorage.removeItem('cosen_user');
        set({ user: null, pendingEmail: email, loading: false });
        return { success: true, pendingVerification: true, email, message: data.message };
      }
      saveNativeToken(data.token);
      localStorage.setItem('cosen_user', JSON.stringify(data.user));
      sessionStorage.removeItem('cosen_pending_email');
      set({ user: data.user, pendingEmail: null, loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  // ── Login ──────────────────────────────────────────────
  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      saveNativeToken(data.token);
      localStorage.setItem('cosen_user', JSON.stringify(data.user));
      sessionStorage.removeItem('cosen_pending_email');
      set({ user: data.user, pendingEmail: null, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  // ── Logout ─────────────────────────────────────────────
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors while clearing session cookie
    }
    localStorage.removeItem('cosen_token');
    localStorage.removeItem('cosen_native_token');
    localStorage.removeItem('cosen_user');
    sessionStorage.removeItem('cosen_pending_email');
    set({ user: null, pendingEmail: null, error: null });
  },

  // ── Update profile in store after PUT /me ──────────────
  setUser: (user) => {
    if (user) {
      localStorage.setItem('cosen_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('cosen_user');
    }
    set({ user });
  },

  // ── Google Login ───────────────────────────────────────
  loginWithGoogle: async (credential) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/google', { token: credential });
      saveNativeToken(data.token);
      localStorage.setItem('cosen_user', JSON.stringify(data.user));
      sessionStorage.removeItem('cosen_pending_email');
      set({ user: data.user, pendingEmail: null, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Google Login failed';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  // ── OTP Email Verification ─────────────────────────────
  verifyOtp: async (otp) => {
    set({ loading: true, error: null });
    try {
      const email = get().pendingEmail || get().user?.email;
      const { data } = await api.post('/auth/verify-otp', { otp, email });
      saveNativeToken(data.token);
      localStorage.setItem('cosen_user', JSON.stringify(data.user));
      sessionStorage.removeItem('cosen_pending_email');
      set({ user: data.user, pendingEmail: null, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  resendOtp: async () => {
    set({ loading: true, error: null });
    try {
      const email = get().pendingEmail || get().user?.email;
      const { data } = await api.post('/auth/resend-otp', { email });
      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend OTP';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  // ── Complete Onboarding ────────────────────────────────
  completeOnboarding: async (onboardingData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.put('/auth/onboarding', onboardingData);
      localStorage.setItem('cosen_user', JSON.stringify(data.user));
      set({ user: data.user, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Onboarding failed';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  // ── Phone Verification (Fast2SMS) ────────────────────────
  sendPhoneOtp: async (phone) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/send-phone-otp', { phone });
      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send OTP';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  verifyPhoneOtp: async (otp) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/verify-phone-otp', { otp });
      
      const currentUser = get().user;
      if (currentUser) {
        set({ user: { ...currentUser, isPhoneVerified: true } });
      }

      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid OTP';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  clearError: () => set({ error: null }),


  // ── Password Reset ─────────────────────────────────────
  forgotPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      set({ loading: false });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send reset link';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },

  resetPassword: async (token, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      // The backend sets the HttpOnly auth cookie upon successful reset
      if (data.user) {
        saveNativeToken(data.token);
        localStorage.setItem('cosen_user', JSON.stringify(data.user));
        set({ user: data.user, loading: false });
      } else {
        set({ loading: false });
      }
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reset password';
      set({ error: msg, loading: false });
      return { success: false, message: msg };
    }
  },
}));

export default useAuthStore;
