import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera, Edit3, Save, X, Star, BookOpen,
  CheckCircle, AlertCircle, Phone, Shield, Loader,
  ChevronRight, LogIn, Plus, ExternalLink, User,
  Grid3X3, MessageCircle, Settings, Calendar, Mail,
  Briefcase, GraduationCap, Sparkles, Check, Share2, BadgeCheck, Copy, Award,
  Trash2, PauseCircle, PlayCircle, AlertTriangle,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import LottieUrlRenderer from '../components/LottieUrlRenderer';
import ReviewSection from '../components/reviews/ReviewSection';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const SKILL_SUGGESTIONS = [
  'React', 'Python', 'Node.js', 'Graphic Design', 'UI/UX',
  'Figma', 'Data Analysis', 'Machine Learning', 'Copywriting',
  'Video Editing', 'Photography', 'Mathematics', 'Physics',
  'JavaScript', 'Java', 'C++', 'Content Writing', 'SEO',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

const initials = (name = '') =>
  name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

function AvatarPlaceholder({ name, size = 104 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: '#111827',
        color: '#FFFFFF',
        fontFamily: FONT_STACK,
        fontSize: Math.round(size * 0.34),
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {initials(name)}
    </div>
  );
}

function SkillChip({ label, onRemove }) {
  return (
    <span
      style={{
        fontFamily: FONT_STACK,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '7px 13px',
        borderRadius: '999px',
        fontSize: '13px',
        fontWeight: 500,
        backgroundColor: '#FFFFFF',
        color: '#111827',
        border: '1px solid #D1D5DB',
      }}
    >
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            marginLeft: '2px',
            color: '#6B7280',
            cursor: 'pointer',
            fontSize: '15px',
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </span>
  );
}

const SOCIAL_PLATFORMS = [
  {
    key: 'instagramUrl',
    label: 'Instagram',
    placeholder: 'https://instagram.com/username',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16, flexShrink: 0 }}>
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    ),
  },
  {
    key: 'facebookUrl',
    label: 'Facebook',
    placeholder: 'https://facebook.com/username',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16, flexShrink: 0 }}>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    key: 'youtubeUrl',
    label: 'YouTube',
    placeholder: 'https://youtube.com/@username',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16, flexShrink: 0 }}>
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    key: 'xUrl',
    label: 'X (Twitter)',
    placeholder: 'https://x.com/username',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16, flexShrink: 0 }}>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.736-8.843L1.255 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
];

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════ */
export default function Profile() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  const [profile,      setProfile]      = useState(null);
  const [services,     setServices]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [editing,      setEditing]      = useState(false);
  const [upgrading,    setUpgrading]    = useState(false);
  const [copiedLink,   setCopiedLink]   = useState(false);
  const [toast,        setToast]        = useState(null);
  const [skillInput,   setSkillInput]   = useState('');
  const [avatarPrev,   setAvatarPrev]   = useState(null);
  const [avatarFile,   setAvatarFile]   = useState(null);
  const [bannerPrev,   setBannerPrev]   = useState(null);
  const [bannerFile,   setBannerFile]   = useState(null);
  const [activeTab,    setActiveTab]    = useState('services');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDeleteSvc, setConfirmDeleteSvc] = useState(null);
  const [deletingSvcId, setDeletingSvcId] = useState(null);
  const [togglingSvcId, setTogglingSvcId] = useState(null);

  const [form, setForm] = useState({
    name: '', department: '', yearOfStudy: '', bio: '', phone: '', skills: [],
    instagramUrl: '', facebookUrl: '', youtubeUrl: '', xUrl: '', upiId: '',
  });

  const baseInputStyle = {
    fontFamily: FONT_STACK,
    width: '100%',
    height: '44px',
    padding: '0 14px',
    fontSize: '14.5px',
    fontWeight: 400,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    border: '1px solid #D1D5DB',
    borderRadius: '10px',
    outline: 'none',
  };

  /* ── Load data ─────────────────────────────────────────── */
  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        const [profRes, svcRes] = await Promise.all([
          api.get('/users/me'),
          api.get('/services/me'),
        ]);
        const p = profRes.data.user;
        setProfile(p);
        setUser(p);
        setServices(svcRes.data.services || []);
        setForm({
          name:         p.name         || '',
          department:   p.department   || '',
          yearOfStudy:  p.yearOfStudy  || '',
          bio:          p.bio          || '',
          phone:        p.phone        || '',
          skills:       Array.isArray(p.skills) ? p.skills : [],
          instagramUrl: p.instagramUrl || '',
          facebookUrl:  p.facebookUrl  || '',
          youtubeUrl:   p.youtubeUrl   || '',
          xUrl:         p.xUrl         || '',
          upiId:        p.upiId        || '',
        });
      } catch {
        showToast('error', 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, [user?._id]);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const handleToggleServiceActive = async (svc) => {
    const id = svc._id || svc.id;
    setTogglingSvcId(id);
    try {
      const { data } = await api.patch(`/services/${id}/toggle-active`);
      if (data?.service) {
        setServices(prev => prev.map(s => ((s._id || s.id) === id ? data.service : s)));
        showToast('success', data.message || 'Service status updated.');
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update service status.');
    } finally {
      setTogglingSvcId(null);
    }
  };

  const handleRemoveService = async () => {
    if (!confirmDeleteSvc) return;
    const id = confirmDeleteSvc._id || confirmDeleteSvc.id;
    setDeletingSvcId(id);
    try {
      const { data } = await api.delete(`/services/${id}`);
      setServices(prev => prev.filter(s => (s._id || s.id) !== id));
      setConfirmDeleteSvc(null);
      showToast('success', data?.message || 'Service removed from Cosen.');
    } catch (err) {
      setConfirmDeleteSvc(null);
      showToast('error', err.response?.data?.message || 'Could not remove service while active orders exist.');
    } finally {
      setDeletingSvcId(null);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPrev(URL.createObjectURL(file));
    setEditing(true);
  };

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBannerFile(file);
    setBannerPrev(URL.createObjectURL(file));
    setEditing(true);
  };

  const addSkill = (skill) => {
    const s = skill.trim();
    if (!s || form.skills.includes(s)) return;
    setForm(f => ({ ...f, skills: [...f.skills, s] }));
    setSkillInput('');
  };

  const removeSkill = (skill) =>
    setForm(f => ({ ...f, skills: f.skills.filter(s => s !== skill) }));

  const handleShareProfile = () => {
    const url = `${window.location.origin}/profile/${profile?._id || user?._id}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    showToast('success', 'Public profile link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleUpgradeSeller = async () => {
    setUpgrading(true);
    try {
      const { data } = await api.patch('/users/me/role', { role: 'both' });
      setProfile(data.user);
      setUser(data.user);
      showToast('success', 'Upgraded to Student + Seller! You can now post services.');
    } catch {
      showToast('error', 'Could not upgrade account right now.');
    } finally {
      setUpgrading(false);
    }
  };

  /* ── Save ─────────────────────────────────────────────── */
  const handleSave = async () => {
    setSaving(true);
    try {
      let avatarUrl = profile?.avatar?.url;
      let bannerUrl = profile?.bannerUrl;

      if (avatarFile) {
        const formData = new FormData();
        formData.append('file', avatarFile);
        try {
          const uploadRes = await api.post('/upload/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          avatarUrl = uploadRes.data.url;
        } catch {
          showToast('error', 'Avatar upload failed. Other changes still saved.');
        }
      }

      if (bannerFile) {
        const formData = new FormData();
        formData.append('file', bannerFile);
        try {
          const uploadRes = await api.post('/upload/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          bannerUrl = uploadRes.data.url;
        } catch {
          showToast('error', 'Banner upload failed.');
        }
      }

      const { data } = await api.put('/users/me', {
        name:         form.name,
        department:   form.department,
        yearOfStudy:  form.yearOfStudy,
        bio:          form.bio,
        phone:        form.phone,
        skills:       form.skills,
        avatarUrl,
        bannerUrl,
        upiId:        form.upiId,
        instagramUrl: form.instagramUrl,
        facebookUrl:  form.facebookUrl,
        youtubeUrl:   form.youtubeUrl,
        xUrl:         form.xUrl,
      });

      setProfile(data.user);
      setUser(data.user);
      setEditing(false);
      setAvatarFile(null);
      setBannerFile(null);
      showToast('success', 'Profile updated!');
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setAvatarFile(null);
    setAvatarPrev(null);
    setBannerFile(null);
    setBannerPrev(null);
    setForm({
      name:         profile?.name         || '',
      department:   profile?.department   || '',
      yearOfStudy:  profile?.yearOfStudy  || '',
      bio:          profile?.bio          || '',
      phone:        profile?.phone        || '',
      skills:       Array.isArray(profile?.skills) ? profile.skills : [],
      instagramUrl: profile?.instagramUrl || '',
      facebookUrl:  profile?.facebookUrl  || '',
      youtubeUrl:   profile?.youtubeUrl   || '',
      xUrl:         profile?.xUrl         || '',
      upiId:        profile?.upiId        || '',
    });
  };

  /* ── Guard: not logged in ─────────────────────────────── */
  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FAFAFA',
          fontFamily: FONT_STACK,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 16px 32px',
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '16px',
            padding: '36px 28px',
            maxWidth: '380px',
            width: '100%',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              backgroundColor: '#F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#111827',
            }}
          >
            <LogIn style={{ width: 22, height: 22 }} />
          </div>
          <h2 style={{ fontFamily: FONT_STACK, fontSize: '20px', fontWeight: 700, color: '#111827', margin: '0 0 6px' }}>
            Sign in to view your profile
          </h2>
          <p style={{ fontFamily: FONT_STACK, fontSize: '14px', color: '#6B7280', margin: '0 0 22px' }}>
            Manage your campus identity, skills, and listed services.
          </p>
          <Link
            to="/login"
            style={{
              fontFamily: FONT_STACK,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              height: '44px',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              borderRadius: '10px',
              fontSize: '14.5px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Sign in <ChevronRight style={{ width: 16, height: 16 }} />
          </Link>
        </div>
      </div>
    );
  }

  /* ── Skeleton Loading ─────────────────────────────────── */
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#FAFAFA', paddingTop: '64px', paddingBottom: '64px' }}>
        <div className="w-full h-44 sm:h-52 skeleton-pulse rounded-none" />
        <div style={{ maxWidth: '880px', margin: '0 auto', padding: '0 16px' }}>
          <div style={{ marginTop: '-56px', marginBottom: '20px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', padding: '28px' }}>
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full skeleton-pulse shrink-0" />
              <div className="flex-1 w-full">
                <div className="skeleton-pulse h-7 w-48 mb-3 mx-auto sm:mx-0" />
                <div className="skeleton-pulse h-4 w-64 mb-5 mx-auto sm:mx-0" />
                <div className="flex justify-center sm:justify-start gap-6">
                  <div className="skeleton-pulse h-10 w-20" />
                  <div className="skeleton-pulse h-10 w-20" />
                  <div className="skeleton-pulse h-10 w-20" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayAvatar = avatarPrev || profile?.avatar?.url;
  const displayBanner = bannerPrev || profile?.bannerUrl;
  const totalReviews  = services.reduce((s, sv) => s + (sv.reviewCount || 0), 0);
  const avgRating     = profile?.rating ? Number(profile.rating).toFixed(1) : 'New';
  const memberSince   = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '—';
  const isSeller = profile?.role === 'seller' || profile?.role === 'both' || profile?.role === 'admin';
  const isSellerVerified =
    profile?.role === 'admin' ||
    ((profile?.role === 'seller' || profile?.role === 'both') && profile?.idCardStatus === 'approved');
  const isVerificationPending = profile?.idCardStatus === 'pending' && Boolean(profile?.idCardImageUrl);

  /* ── Campus Trust Score Calculation (Endowed Progress Psychology) ── */
  const trustChecks = [
    { done: Boolean(profile?.isEmailVerified), label: 'College email verified', action: null },
    { done: Boolean(displayAvatar), label: 'Add profile photo', action: () => avatarInputRef.current?.click() },
    { done: Boolean(profile?.bio?.trim()), label: 'Write a short bio', action: () => { setEditing(true); setActiveTab('about'); } },
    { done: (profile?.skills?.length || 0) > 0, label: 'Add campus skills', action: () => { setEditing(true); setActiveTab('skills'); } },
    { done: !isSeller || Boolean(profile?.upiId), label: 'Set UPI ID for payouts', action: () => { setEditing(true); setActiveTab('about'); } },
  ];
  const completedChecks = trustChecks.filter(c => c.done).length;
  const trustPercent    = Math.round((completedChecks / trustChecks.length) * 100);
  const missingChecks   = trustChecks.filter(c => !c.done);

  return (
    <div
      style={{
        minHeight: '100vh',
        paddingTop: '64px',
        paddingBottom: '72px',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        color: '#111827',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '80px',
            right: '16px',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '13.5px',
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)',
            backgroundColor: toast.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: toast.type === 'success' ? '#065F46' : '#991B1B',
            border: toast.type === 'success' ? '1px solid #A7F3D0' : '1px solid #FECACA',
          }}
        >
          {toast.type === 'success'
            ? <CheckCircle style={{ width: 17, height: 17, color: '#059669', flexShrink: 0 }} />
            : <AlertCircle style={{ width: 17, height: 17, color: '#DC2626', flexShrink: 0 }} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══ CLEAN EDITORIAL COVER BANNER (No neon animated rainbow) ══ */}
      <div
        className="group"
        style={{
          position: 'relative',
          width: '100%',
          height: '180px',
          background: displayBanner
            ? `url(${displayBanner}) center/cover no-repeat`
            : '#090D16',
          borderBottom: '1px solid #1F2937',
        }}
      >
        {!displayBanner && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              opacity: 0.6,
            }}
          />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(9,13,22,0.55), transparent)' }} />

        <div style={{ maxWidth: '880px', margin: '0 auto', height: '100%', position: 'relative', padding: '16px' }}>
          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            style={{
              fontFamily: FONT_STACK,
              position: 'absolute',
              top: '16px',
              right: '16px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255,255,255,0.14)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
            title="Change cover image"
          >
            <Camera style={{ width: 14, height: 14 }} />
            <span>{displayBanner ? 'Change cover' : 'Add cover'}</span>
          </button>
          <input ref={bannerInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBannerChange} />
        </div>
      </div>

      {/* ══ MAIN CONTAINER ══ */}
      <div style={{ maxWidth: '880px', margin: '0 auto', padding: '0 16px' }}>

        {/* ══ INSTAGRAM / THREADS PEER HEADER CARD ══ */}
        <div
          style={{
            position: 'relative',
            marginTop: '-56px',
            marginBottom: '16px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
            padding: '24px 28px 28px',
          }}
        >
          {/* Top Row: Avatar + Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            {/* Avatar */}
            <div style={{ position: 'relative', marginTop: '-64px', alignSelf: 'flex-start' }}>
              <div
                style={{
                  padding: '4px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                }}
              >
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={profile?.name}
                    style={{ width: 104, height: 104, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <AvatarPlaceholder name={profile?.name} size={104} />
                )}
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                style={{
                  position: 'absolute',
                  bottom: 4,
                  right: 4,
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  backgroundColor: '#111827',
                  color: '#FFFFFF',
                  border: '2px solid #FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                title="Change profile photo"
              >
                <Camera style={{ width: 14, height: 14 }} />
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              {editing ? (
                <>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    style={{
                      fontFamily: FONT_STACK,
                      height: '38px',
                      padding: '0 15px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <X style={{ width: 15, height: 15 }} /> Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                      fontFamily: FONT_STACK,
                      height: '38px',
                      padding: '0 18px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.65 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {saving ? <Loader style={{ width: 15, height: 15 }} className="animate-spin" /> : <Save style={{ width: 15, height: 15 }} />}
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    style={{
                      fontFamily: FONT_STACK,
                      height: '38px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Edit3 style={{ width: 14, height: 14 }} /> Edit profile
                  </button>

                  <button
                    type="button"
                    onClick={handleShareProfile}
                    style={{
                      fontFamily: FONT_STACK,
                      height: '38px',
                      padding: '0 14px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {copiedLink ? <Check style={{ width: 14, height: 14, color: '#059669' }} /> : <Share2 style={{ width: 14, height: 14 }} />}
                    <span>{copiedLink ? 'Copied' : 'Share'}</span>
                  </button>

                  <Link
                    to="/messages"
                    style={{
                      fontFamily: FONT_STACK,
                      height: '38px',
                      padding: '0 14px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <MessageCircle style={{ width: 14, height: 14 }} /> Inbox
                  </Link>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="Seller Rank & Fee Settings"
                    style={{
                      height: '38px',
                      width: '38px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Settings style={{ width: 15, height: 15 }} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Identity Block: Name + Verified Tick + Role Pill */}
          <div style={{ marginTop: '16px' }}>
            {editing ? (
              <div style={{ maxWidth: '360px', marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 500, color: '#4B5563', marginBottom: '4px' }}>
                  Full name
                </label>
                <input
                  style={{ ...baseInputStyle, fontWeight: 600 }}
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Your full name"
                />
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1
                  style={{
                    fontFamily: FONT_STACK,
                    fontSize: '24px',
                    fontWeight: 700,
                    color: '#111827',
                    letterSpacing: '-0.025em',
                    margin: 0,
                    lineHeight: 1.2,
                  }}
                >
                  {profile?.name}
                </h1>
                {profile?.isEmailVerified && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#059669',
                      backgroundColor: '#ECFDF5',
                      padding: '3px 10px',
                      borderRadius: '999px',
                    }}
                  >
                    <BadgeCheck style={{ width: 14, height: 14 }} /> Verified Student
                  </span>
                )}
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    color: '#4B5563',
                    backgroundColor: '#F3F4F6',
                    padding: '3px 10px',
                    borderRadius: '999px',
                  }}
                >
                  {isSeller ? 'Student + Seller' : 'Student Account'}
                </span>
              </div>
            )}

            {/* Subtitle: Department · Year · Joined · Email */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px 16px',
                fontSize: '13.5px',
                color: '#6B7280',
                marginTop: '8px',
              }}
            >
              {profile?.department && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#374151', fontWeight: 500 }}>
                  <GraduationCap style={{ width: 15, height: 15, color: '#6B7280' }} />
                  {profile.department}{profile?.yearOfStudy ? ` · ${profile.yearOfStudy}` : ''}
                </span>
              )}
              {!profile?.department && profile?.yearOfStudy && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <BookOpen style={{ width: 14, height: 14 }} /> {profile.yearOfStudy}
                </span>
              )}
              {profile?.email && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Mail style={{ width: 14, height: 14 }} /> {profile.email}
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Calendar style={{ width: 14, height: 14 }} /> Joined {memberSince}
              </span>
            </div>

            {/* Bio */}
            <div style={{ marginTop: '14px', maxWidth: '640px' }}>
              {editing ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <label style={{ fontSize: '12.5px', fontWeight: 500, color: '#4B5563' }}>Short bio</label>
                    <span style={{ fontSize: '12px', color: '#9CA3AF' }}>{form.bio.length}/250</span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={250}
                    placeholder="Write a one-line intro for your classmates…"
                    value={form.bio}
                    onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                    style={{
                      ...baseInputStyle,
                      height: 'auto',
                      padding: '10px 14px',
                      resize: 'none',
                      lineHeight: 1.5,
                    }}
                  />
                </div>
              ) : profile?.bio ? (
                <p style={{ fontFamily: FONT_STACK, fontSize: '14.5px', color: '#374151', lineHeight: 1.55, margin: 0 }}>
                  {profile.bio}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  style={{
                    fontFamily: FONT_STACK,
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '13.5px',
                    color: '#6B7280',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                >
                  + Add a short bio so classmates know what you do
                </button>
              )}
            </div>

            {/* Crisp Instagram-style Stats Strip */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '24px',
                marginTop: '20px',
                paddingTop: '18px',
                borderTop: '1px solid #F3F4F6',
              }}
            >
              <div>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>{services.length}</span>{' '}
                <span style={{ fontSize: '13.5px', color: '#6B7280' }}>services</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Star style={{ width: 14, height: 14, color: '#F59E0B', fill: '#F59E0B' }} />
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>{avgRating}</span>{' '}
                <span style={{ fontSize: '13.5px', color: '#6B7280' }}>rating</span>
              </div>
              <div>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>{totalReviews}</span>{' '}
                <span style={{ fontSize: '13.5px', color: '#6B7280' }}>reviews</span>
              </div>

              {/* Seller Verification Status / CTA Pill */}
              {isSellerVerified ? (
                <span
                  style={{
                    fontFamily: FONT_STACK,
                    marginLeft: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#047857',
                    fontSize: '12.5px',
                    fontWeight: 600,
                  }}
                >
                  <BadgeCheck style={{ width: 14, height: 14 }} /> Seller Verified
                </span>
              ) : (
                <Link
                  to="/seller-verification"
                  style={{
                    fontFamily: FONT_STACK,
                    marginLeft: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    backgroundColor: isVerificationPending ? '#FFFBEB' : '#EEF2FF',
                    color: isVerificationPending ? '#B45309' : '#4F46E5',
                    border: `1px solid ${isVerificationPending ? '#FDE68A' : '#C7D2FE'}`,
                    fontSize: '12.5px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  <Shield style={{ width: 13, height: 13 }} />
                  {isVerificationPending
                    ? 'Verification Pending'
                    : profile?.idCardStatus === 'rejected'
                      ? 'Re-submit Seller ID'
                      : 'Verify as Seller'}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* ══ PSYCHOLOGICAL CAMPUS TRUST METER (Shown only until 100% complete) ══ */}
        {trustPercent < 100 && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '14px',
              padding: '18px 22px',
              marginBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                  Campus Trust Strength: {trustPercent}%
                </span>
                <span style={{ fontSize: '12.5px', color: '#6B7280', marginLeft: '8px' }}>
                  Complete profiles get 3× more responses from classmates
                </span>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#059669', flexShrink: 0 }}>
                {completedChecks}/{trustChecks.length} done
              </span>
            </div>

            <div style={{ height: '5px', width: '100%', backgroundColor: '#F3F4F6', borderRadius: '999px', overflow: 'hidden', marginBottom: '12px' }}>
              <div
                style={{
                  height: '100%',
                  width: `${trustPercent}%`,
                  backgroundColor: '#111827',
                  borderRadius: '999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {missingChecks.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  style={{
                    fontFamily: FONT_STACK,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 500,
                    backgroundColor: '#F9FAFB',
                    color: '#374151',
                    border: '1px solid #E5E7EB',
                    cursor: 'pointer',
                  }}
                >
                  <Plus style={{ width: 12, height: 12 }} /> {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ══ TABS CONTAINER ══ */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E5E7EB',
            overflow: 'hidden',
            marginBottom: '24px',
          }}
        >
          {/* Clean Monochrome Tab Bar */}
          <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', padding: '0 12px' }}>
            {[
              { id: 'services', label: 'Services', count: services.length, icon: Grid3X3 },
              { id: 'reviews',  label: 'Reviews',  count: profile?.reviewCount || 0, icon: Star },
              { id: 'skills',   label: 'Skills & Topics', count: form.skills.length, icon: Sparkles },
              { id: 'about',    label: 'Details & Payouts', count: null, icon: User },
            ].map(tab => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    padding: '15px 10px',
                    fontSize: '13.5px',
                    fontWeight: active ? 600 : 500,
                    color: active ? '#111827' : '#6B7280',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: active ? '2px solid #111827' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'color 0.15s ease',
                  }}
                >
                  <Icon style={{ width: 15, height: 15 }} />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        backgroundColor: active ? '#111827' : '#F3F4F6',
                        color: active ? '#FFFFFF' : '#4B5563',
                      }}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ padding: '24px' }}>

            {/* ── TAB 1: SERVICES ── */}
            {activeTab === 'services' && (
              services.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 16px' }}>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: '14px',
                      backgroundColor: '#F3F4F6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 14px',
                      color: '#4B5563',
                    }}
                  >
                    <Briefcase style={{ width: 22, height: 22 }} />
                  </div>
                  <h3 style={{ fontFamily: FONT_STACK, fontSize: '17px', fontWeight: 700, color: '#111827', margin: '0 0 6px' }}>
                    {isSellerVerified ? 'No services listed yet' : 'Seller verification required'}
                  </h3>
                  <p style={{ fontFamily: FONT_STACK, fontSize: '14px', color: '#6B7280', maxWidth: '340px', margin: '0 auto 20px', lineHeight: 1.5 }}>
                    {isSellerVerified
                      ? 'Turn your coding, notes, design, cooking, or photography skills into campus income.'
                      : isVerificationPending
                        ? 'Your student details and College ID card are under Admin review. Service posting unlocks once approved.'
                        : 'Verify your student details and College ID card with Admin to unlock service posting on Cosen.'}
                  </p>
                  <Link
                    to={isSellerVerified ? '/services/new' : '/seller-verification'}
                    style={{
                      fontFamily: FONT_STACK,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      height: '42px',
                      padding: '0 20px',
                      borderRadius: '10px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    {isSellerVerified ? (
                      <>
                        <Plus style={{ width: 16, height: 16 }} /> Post your first service
                      </>
                    ) : (
                      <>
                        <Shield style={{ width: 16, height: 16 }} />
                        {isVerificationPending ? 'View Verification Status' : 'Verify as Seller'}
                      </>
                    )}
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {services.map(s => {
                    const imgSrc = s.coverImageUrl || s.images?.[0]?.url || s.images?.[0];
                    const svcId = s._id || s.id;
                    const isSendiYouSvc = s.category === 'SendiYou';
                    const isToggling = togglingSvcId === svcId;
                    return (
                      <div
                        key={svcId}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E5E7EB',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          opacity: s.isActive !== false ? 1 : 0.85,
                          transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.borderColor = '#111827';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 8px 20px -8px rgba(0,0,0,0.08)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.borderColor = '#E5E7EB';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <Link
                          to={`/services/${svcId}`}
                          style={{
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            flex: 1,
                          }}
                        >
                          <div style={{ aspectRatio: '4/3', backgroundColor: '#F3F4F6', position: 'relative', overflow: 'hidden' }}>
                            {imgSrc ? (
                              typeof imgSrc === 'string' && imgSrc.endsWith('.json') ? (
                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                                  <LottieUrlRenderer url={imgSrc} className="w-full h-full" />
                                </div>
                              ) : (
                                <img src={imgSrc} alt={s.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                              )
                            ) : (
                              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF' }}>
                                <BookOpen style={{ width: 28, height: 28 }} />
                              </div>
                            )}

                            <span
                              style={{
                                position: 'absolute',
                                top: 10,
                                left: 10,
                                fontSize: '11px',
                                fontWeight: 600,
                                color: '#111827',
                                backgroundColor: 'rgba(255,255,255,0.92)',
                                padding: '3px 9px',
                                borderRadius: '999px',
                              }}
                            >
                              {s.category}
                            </span>

                            <span
                              style={{
                                position: 'absolute',
                                top: 10,
                                right: 10,
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '3px 9px',
                                borderRadius: '999px',
                                backgroundColor: s.isActive !== false ? '#ECFDF5' : '#FFFBEB',
                                color: s.isActive !== false ? '#059669' : '#B45309',
                              }}
                            >
                              {s.isActive !== false ? 'Active' : 'Paused'}
                            </span>
                          </div>

                          <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <h4
                              style={{
                                fontFamily: FONT_STACK,
                                fontSize: '14.5px',
                                fontWeight: 600,
                                color: '#111827',
                                margin: '0 0 10px',
                                lineHeight: 1.4,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {s.title}
                            </h4>
                            <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12.5px', color: '#4B5563' }}>
                                <Star style={{ width: 13, height: 13, color: '#F59E0B', fill: '#F59E0B' }} />
                                <strong style={{ color: '#111827' }}>{s.rating?.toFixed(1) || 'New'}</strong>
                                {s.reviewCount > 0 && <span>({s.reviewCount})</span>}
                              </span>
                              <span style={{ fontSize: '14px', fontWeight: 700, color: '#111827' }}>
                                {isSendiYouSvc ? 'Free' : `₹${Number(s.price || 0).toLocaleString('en-IN')}`}
                              </span>
                            </div>
                          </div>
                        </Link>

                        {/* Seller Quick Management Footer */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 12px',
                            borderTop: '1px solid #F3F4F6',
                            backgroundColor: '#FAFAFA',
                          }}
                        >
                          {!isSendiYouSvc && (
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => handleToggleServiceActive(s)}
                              style={{
                                flex: 1,
                                height: '30px',
                                borderRadius: '7px',
                                border: '1px solid #D1D5DB',
                                backgroundColor: '#FFFFFF',
                                color: '#374151',
                                fontFamily: FONT_STACK,
                                fontSize: '11.5px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                cursor: isToggling ? 'wait' : 'pointer',
                              }}
                            >
                              {isToggling ? (
                                <Loader style={{ width: 12, height: 12 }} className="animate-spin" />
                              ) : s.isActive !== false ? (
                                <>
                                  <PauseCircle style={{ width: 12, height: 12, color: '#D97706' }} /> Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle style={{ width: 12, height: 12, color: '#059669' }} /> Resume
                                </>
                              )}
                            </button>
                          )}

                          {!isSendiYouSvc && (
                            <Link
                              to={`/services/new?edit=${svcId}`}
                              style={{
                                flex: 1,
                                height: '30px',
                                borderRadius: '7px',
                                border: '1px solid #D1D5DB',
                                backgroundColor: '#FFFFFF',
                                color: '#111827',
                                fontFamily: FONT_STACK,
                                fontSize: '11.5px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                textDecoration: 'none',
                              }}
                            >
                              <Edit3 style={{ width: 12, height: 12 }} /> Edit
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSvc(s)}
                            style={{
                              flex: isSendiYouSvc ? 1 : '0 0 auto',
                              height: '30px',
                              padding: '0 10px',
                              borderRadius: '7px',
                              border: '1px solid #FECACA',
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              fontFamily: FONT_STACK,
                              fontSize: '11.5px',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                              cursor: 'pointer',
                            }}
                            title="Remove service from platform"
                          >
                            <Trash2 style={{ width: 12, height: 12 }} /> Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add New Service Card — Shown ONLY to Admin-Approved Verified Sellers */}
                  {isSellerVerified && (
                    <Link
                      to="/services/new"
                      style={{
                        borderRadius: '12px',
                        border: '1.5px dashed #D1D5DB',
                        backgroundColor: '#FAFAFA',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '32px 20px',
                        minHeight: '210px',
                        textDecoration: 'none',
                        color: '#4B5563',
                        transition: 'border-color 0.15s ease, color 0.15s ease',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#111827'; e.currentTarget.style.color = '#111827'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = '#D1D5DB'; e.currentTarget.style.color = '#4B5563'; }}
                    >
                      <div style={{ width: 40, height: 40, borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                        <Plus style={{ width: 18, height: 18 }} />
                      </div>
                      <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Post a new service</span>
                    </Link>
                  )}
                </div>
              )
            )}

            {/* ── TAB 1B: REVIEWS RECEIVED ── */}
            {activeTab === 'reviews' && (
              <ReviewSection
                mode="seller"
                targetId={profile?._id || user?._id}
                sellerId={profile?._id || user?._id}
                title="Student Reviews Received"
              />
            )}

            {/* ── TAB 2: SKILLS & TOPICS ── */}
            {activeTab === 'skills' && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ fontFamily: FONT_STACK, fontSize: '15px', fontWeight: 600, color: '#111827', margin: 0 }}>
                      Skills &amp; expertise
                    </h3>
                    <p style={{ fontSize: '13px', color: '#6B7280', margin: '2px 0 0' }}>
                      Shown on your public profile so classmates can find you for projects.
                    </p>
                  </div>
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      style={{
                        fontFamily: FONT_STACK,
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #D1D5DB',
                        backgroundColor: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        color: '#374151',
                        cursor: 'pointer',
                      }}
                    >
                      + Manage skills
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: editing ? '20px' : '0' }}>
                  {form.skills.length === 0 && !editing && (
                    <div style={{ width: '100%', textAlign: 'center', padding: '32px 16px', backgroundColor: '#FAFAFA', borderRadius: '12px', border: '1px dashed #E5E7EB' }}>
                      <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 12px' }}>
                        You haven&apos;t added any skills yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        style={{
                          fontFamily: FONT_STACK,
                          padding: '8px 16px',
                          borderRadius: '8px',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Add skills
                      </button>
                    </div>
                  )}
                  {form.skills.map(s => (
                    <SkillChip key={s} label={s} onRemove={editing ? () => removeSkill(s) : null} />
                  ))}
                </div>

                {editing && (
                  <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                      <input
                        style={{ ...baseInputStyle, flex: 1 }}
                        placeholder="Type a skill (e.g. React, Video Editing) and press Enter…"
                        value={skillInput}
                        onChange={e => setSkillInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput); } }}
                      />
                      <button
                        type="button"
                        onClick={() => addSkill(skillInput)}
                        style={{
                          fontFamily: FONT_STACK,
                          height: '44px',
                          padding: '0 16px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Add
                      </button>
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280', marginBottom: '8px' }}>
                      Quick suggestions:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {SKILL_SUGGESTIONS.filter(s => !form.skills.includes(s)).slice(0, 12).map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => addSkill(s)}
                          style={{
                            fontFamily: FONT_STACK,
                            fontSize: '12.5px',
                            fontWeight: 500,
                            padding: '5px 11px',
                            borderRadius: '999px',
                            border: '1px solid #D1D5DB',
                            backgroundColor: '#FFFFFF',
                            color: '#374151',
                            cursor: 'pointer',
                          }}
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 3: DETAILS, PAYOUTS & SOCIALS ── */}
            {activeTab === 'about' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Academic Info */}
                <div style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '18px' }}>
                  <h3 style={{ fontFamily: FONT_STACK, fontSize: '14.5px', fontWeight: 600, color: '#111827', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <GraduationCap style={{ width: 16, height: 16, color: '#4B5563' }} /> Academic Details
                  </h3>
                  {editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 500, color: '#4B5563', marginBottom: '5px' }}>
                          Department / Major
                        </label>
                        <input
                          style={baseInputStyle}
                          value={form.department}
                          onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                          placeholder="e.g. Computer Science"
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 500, color: '#4B5563', marginBottom: '5px' }}>
                          Year of study
                        </label>
                        <select
                          style={{ ...baseInputStyle, cursor: 'pointer' }}
                          value={form.yearOfStudy}
                          onChange={e => setForm(f => ({ ...f, yearOfStudy: e.target.value }))}
                        >
                          <option value="">Select year…</option>
                          {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
                      {[
                        { lbl: 'Department', val: profile?.department },
                        { lbl: 'Year of study', val: profile?.yearOfStudy },
                        { lbl: 'College email', val: profile?.email },
                      ].map(r => (
                        <div key={r.lbl} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                          <span style={{ color: '#6B7280' }}>{r.lbl}</span>
                          <span style={{ fontWeight: 500, color: '#111827', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.val || '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payouts / UPI Details */}
                <div style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h3 style={{ fontFamily: FONT_STACK, fontSize: '14.5px', fontWeight: 600, color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <Briefcase style={{ width: 16, height: 16, color: '#4B5563' }} /> UPI Payout ID
                    </h3>
                    {profile?.upiId && (
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#059669', backgroundColor: '#ECFDF5', padding: '2px 8px', borderRadius: '999px' }}>
                        Active
                      </span>
                    )}
                  </div>
                  {editing ? (
                    <div>
                      <input
                        type="text"
                        style={baseInputStyle}
                        placeholder="e.g. name@okaxis or 9876543210@ybl"
                        value={form.upiId}
                        onChange={e => setForm(f => ({ ...f, upiId: e.target.value.trim() }))}
                      />
                      <p style={{ fontSize: '12px', color: '#6B7280', margin: '6px 0 0' }}>
                        Earnings from completed escrow orders are transferred directly to this UPI ID.
                      </p>
                    </div>
                  ) : profile?.upiId ? (
                    <div>
                      <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                        {profile.upiId}
                      </div>
                      <p style={{ fontSize: '12px', color: '#6B7280', margin: '4px 0 0' }}>
                        Ready to receive payouts for completed orders.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 10px', lineHeight: 1.5 }}>
                        Add your UPI ID so you can get paid immediately when buyers complete your orders.
                      </p>
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        style={{
                          fontFamily: FONT_STACK,
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#111827',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        + Add UPI ID
                      </button>
                    </div>
                  )}
                </div>

                {/* WhatsApp Coordination */}
                <div style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <h3 style={{ fontFamily: FONT_STACK, fontSize: '14.5px', fontWeight: 600, color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <Phone style={{ width: 16, height: 16, color: '#4B5563' }} /> WhatsApp Number
                    </h3>
                    {profile?.isPhoneVerified && (
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#059669', backgroundColor: '#ECFDF5', padding: '2px 8px', borderRadius: '999px' }}>
                        Verified
                      </span>
                    )}
                  </div>
                  {editing ? (
                    <div>
                      <input
                        type="tel"
                        style={baseInputStyle}
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                      />
                      <p style={{ fontSize: '12px', color: '#6B7280', margin: '6px 0 0' }}>
                        Only shared inside active orders for quick coordination.
                      </p>
                    </div>
                  ) : profile?.phone ? (
                    <div style={{ fontSize: '14px', fontWeight: 500, color: '#111827' }}>
                      {profile.phone}
                    </div>
                  ) : (
                    <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>
                      No number added yet.
                    </p>
                  )}
                </div>

                {/* Social Links */}
                <div style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '18px' }}>
                  <h3 style={{ fontFamily: FONT_STACK, fontSize: '14.5px', fontWeight: 600, color: '#111827', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <ExternalLink style={{ width: 16, height: 16, color: '#4B5563' }} /> Social Profiles
                  </h3>
                  {editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {SOCIAL_PLATFORMS.map(({ key, label, placeholder, icon }) => (
                        <div key={key}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500, color: '#4B5563', marginBottom: '4px' }}>
                            {icon} {label}
                          </label>
                          <input
                            type="url"
                            style={baseInputStyle}
                            placeholder={placeholder}
                            value={form[key]}
                            onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (() => {
                    const activeLinks = SOCIAL_PLATFORMS.filter(p => profile?.[p.key]);
                    if (activeLinks.length === 0) {
                      return (
                        <div>
                          <p style={{ fontSize: '13.5px', color: '#6B7280', margin: '0 0 8px' }}>
                            No social links connected yet.
                          </p>
                          <button
                            type="button"
                            onClick={() => setEditing(true)}
                            style={{
                              fontFamily: FONT_STACK,
                              fontSize: '13px',
                              fontWeight: 600,
                              color: '#111827',
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              textDecoration: 'underline',
                              cursor: 'pointer',
                            }}
                          >
                            + Connect socials
                          </button>
                        </div>
                      );
                    }
                    return (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {activeLinks.map(({ key, label, icon }) => (
                          <a
                            key={key}
                            href={profile[key]}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '7px 12px',
                              borderRadius: '999px',
                              border: '1px solid #D1D5DB',
                              backgroundColor: '#FFFFFF',
                              color: '#111827',
                              fontSize: '12.5px',
                              fontWeight: 500,
                              textDecoration: 'none',
                            }}
                          >
                            {icon} {label}
                          </a>
                        ))}
                      </div>
                    );
                  })()}
                </div>

              </div>
            )}

          </div>
        </div>

        {/* Clean Footer Links */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '16px', fontSize: '13.5px', color: '#6B7280' }}>
          <Link to="/dashboard" style={{ color: '#4B5563', textDecoration: 'none', fontWeight: 500 }}>Dashboard</Link>
          <span>·</span>
          <Link to="/browse" style={{ color: '#4B5563', textDecoration: 'none', fontWeight: 500 }}>Browse Services</Link>
          <span>·</span>
          <button
            type="button"
            onClick={() => { useAuthStore.getState().logout(); navigate('/'); }}
            style={{ fontFamily: FONT_STACK, background: 'none', border: 'none', padding: 0, fontSize: '13.5px', fontWeight: 500, color: '#DC2626', cursor: 'pointer' }}
          >
            Log out
          </button>
        </div>

      </div>

      {confirmDeleteSvc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 55,
            backgroundColor: 'rgba(17,24,39,0.48)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: FONT_STACK,
          }}
          onClick={() => !deletingSvcId && setConfirmDeleteSvc(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              padding: '26px',
              width: '100%',
              maxWidth: '400px',
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.2)',
            }}
            onClick={e => e.stopPropagation()}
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
              <strong style={{ color: '#111827', fontWeight: 600 }}>{confirmDeleteSvc.title}</strong>. If you only want to hide it temporarily, use <strong>Pause</strong> instead.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={Boolean(deletingSvcId)}
                onClick={() => setConfirmDeleteSvc(null)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontFamily: FONT_STACK,
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingSvcId)}
                onClick={handleRemoveService}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontFamily: FONT_STACK,
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: deletingSvcId ? 'wait' : 'pointer',
                  opacity: deletingSvcId ? 0.65 : 1,
                }}
              >
                {deletingSvcId ? 'Removing…' : 'Remove Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} user={profile} />
    </div>
  );
}

/* ── Seller Ranking & Fee Modal ─────────────────────────── */
function SettingsModal({ open, onClose, user }) {
  if (!open) return null;
  const rank = (user?.rank || 'bronze').toLowerCase();

  const tiers = [
    { id: 'bronze', name: 'Bronze', req: '0+ orders',   fee: '10% platform fee', desc: 'Default campus seller tier for all verified students.' },
    { id: 'silver', name: 'Silver', req: '100+ orders', fee: '6% platform fee',  desc: 'Unlocked after 100 completed orders with strong ratings.' },
    { id: 'gold',   name: 'Gold',   req: '200+ orders', fee: '3% platform fee',  desc: 'Top campus earner status — keep 97% of every order.' },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        backgroundColor: 'rgba(9,13,22,0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        fontFamily: FONT_STACK,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E5E7EB',
          width: '100%',
          maxWidth: '460px',
          overflow: 'hidden',
          boxShadow: '0 20px 50px -12px rgba(0,0,0,0.2)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px', borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award style={{ width: 18, height: 18, color: '#111827' }} />
            <h2 style={{ fontFamily: FONT_STACK, fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
              Seller Rank &amp; Commission
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: '#6B7280' }}
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div style={{ padding: '22px' }}>
          <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px', textAlign: 'center', marginBottom: '18px' }}>
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280', marginBottom: '2px' }}>Your current seller tier</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#111827', textTransform: 'capitalize' }}>{rank}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {tiers.map(t => {
              const active = rank === t.id;
              return (
                <div
                  key={t.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: active ? '1.5px solid #111827' : '1px solid #E5E7EB',
                    backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827' }}>{t.name}</span>
                      {active && (
                        <span style={{ fontSize: '11px', fontWeight: 600, backgroundColor: '#111827', color: '#FFFFFF', padding: '1px 8px', borderRadius: '999px' }}>
                          Current
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#059669' }}>{t.fee}</span>
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#6B7280', lineHeight: 1.45 }}>
                    {t.desc} <span style={{ color: '#374151', fontWeight: 500 }}>({t.req})</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
