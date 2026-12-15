import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Upload, CheckCircle2, AlertCircle, Clock,
  ChevronRight, ChevronLeft, Camera, IdCard, Loader,
  BadgeCheck, Plus, Sparkles, X, RefreshCw,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];
const SUGGESTED_SKILLS = [
  'Python', 'React', 'Web Dev', 'UI/UX Design', 'Logo & Posters',
  'Math Tutoring', 'Assignment Help', 'Homemade Food', 'Photography', 'Video Editing',
];

export default function SellerVerification() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();

  const avatarRef = useRef(null);
  const idCardRef = useRef(null);

  const [step, setStep] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingIdCard, setUploadingIdCard] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [agreedTruthful, setAgreedTruthful] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    yearOfStudy: user?.yearOfStudy || '',
    dob: user?.dob ? String(user.dob).slice(0, 10) : '',
    phone: user?.phone || '',
    upiId: user?.upiId || '',
    bio: user?.bio || '',
    skills: Array.isArray(user?.skills) ? user.skills : [],
    avatarUrl: user?.avatar?.url || '',
    idCardImageUrl: user?.idCardImageUrl || '',
  });

  // Fetch latest profile so pending -> approved status updates immediately on visit
  const syncLatestProfile = async () => {
    try {
      setRefreshing(true);
      const { data } = await api.get('/users/me');
      if (data?.user) {
        setUser(data.user);
        setForm((prev) => ({
          ...prev,
          name: data.user.name || prev.name,
          department: data.user.department || prev.department,
          yearOfStudy: data.user.yearOfStudy || prev.yearOfStudy,
          dob: data.user.dob ? String(data.user.dob).slice(0, 10) : prev.dob,
          phone: data.user.phone || prev.phone,
          upiId: data.user.upiId || prev.upiId,
          bio: data.user.bio || prev.bio,
          skills: Array.isArray(data.user.skills) ? data.user.skills : prev.skills,
          avatarUrl: data.user.avatar?.url || prev.avatarUrl,
          idCardImageUrl: data.user.idCardImageUrl || prev.idCardImageUrl,
        }));
      }
    } catch {
      /* ignore */
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) syncLatestProfile();
  }, []);

  if (!user) {
    return null;
  }

  const idStatus = user.idCardStatus || 'unsubmitted';
  const isApproved =
    user.role === 'admin' ||
    ((user.role === 'both' || user.role === 'seller') && idStatus === 'approved');
  const isPending = idStatus === 'pending' && Boolean(user.idCardImageUrl || form.idCardImageUrl);
  const isRejected = idStatus === 'rejected';

  const uploadImageFile = async (file, type) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be under 10 MB.');
      return;
    }

    setError('');
    if (type === 'avatar') setUploadingAvatar(true);
    else setUploadingIdCard(true);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/upload/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (type === 'avatar') {
        setForm((f) => ({ ...f, avatarUrl: data.url }));
      } else {
        setForm((f) => ({ ...f, idCardImageUrl: data.url }));
      }
    } catch {
      setError('Image upload failed. Please check your connection and try again.');
    } finally {
      if (type === 'avatar') setUploadingAvatar(false);
      else setUploadingIdCard(false);
    }
  };

  const addSkill = (raw) => {
    const clean = (raw || '').trim();
    if (!clean || form.skills.includes(clean) || form.skills.length >= 10) return;
    setForm((f) => ({ ...f, skills: [...f.skills, clean] }));
    setSkillInput('');
  };

  const removeSkill = (sk) => {
    setForm((f) => ({ ...f, skills: f.skills.filter((s) => s !== sk) }));
  };

  const validateStep = (s) => {
    if (s === 1) {
      if (!form.name.trim()) return 'Enter your full name exactly as printed on your College ID card.';
      if (!form.department.trim()) return 'Enter your department or branch.';
      if (!form.yearOfStudy) return 'Select your current year of study.';
      if (!form.dob) return 'Enter your date of birth.';
      const cleanPhone = form.phone.replace(/\s+/g, '').replace(/^\+91/, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) return 'Enter a valid 10-digit Indian mobile number.';
    }
    if (s === 2) {
      if (!form.avatarUrl) return 'Upload a clear profile photo so classmates and Admin can verify you.';
      if (!form.bio.trim() || form.bio.trim().length < 20) {
        return 'Write a short seller bio (at least 20 characters) describing what you offer.';
      }
      if (!form.upiId.trim() || !form.upiId.includes('@')) {
        return 'Enter a valid UPI ID (e.g. yourname@okaxis) so Cosen can send your payouts.';
      }
    }
    if (s === 3) {
      if (!form.idCardImageUrl) return 'Upload a clear photo of your official College / University ID card.';
      if (!agreedTruthful) return 'Please confirm that your details and College ID card are authentic.';
    }
    return '';
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => Math.min(s + 1, 3));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateStep(1) || validateStep(2) || validateStep(3);
    if (err) {
      setError(err);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const cleanedPhone = form.phone.replace(/\s+/g, '').replace(/^\+91/, '');
      const { data } = await api.post('/users/me/seller-verification', {
        ...form,
        phone: `+91${cleanedPhone}`,
      });
      if (data?.user) {
        setUser(data.user);
      }
    } catch (errResp) {
      setError(errResp.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    fontFamily: FONT_STACK,
    width: '100%',
    height: '46px',
    padding: '0 14px',
    fontSize: '15px',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    border: '1px solid #D1D5DB',
    borderRadius: '10px',
    outline: 'none',
  };

  /* ── STATE A: Already Approved Verified Seller ──────────────── */
  if (isApproved) {
    return (
      <div
        style={{
          minHeight: '100vh',
          paddingTop: '88px',
          paddingBottom: '64px',
          backgroundColor: '#FAFAFA',
          fontFamily: FONT_STACK,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: '16px',
          paddingRight: '16px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '18px',
            padding: '36px 32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 32px -12px rgba(0,0,0,0.05)',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '16px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 18px',
            }}
          >
            <BadgeCheck style={{ width: 28, height: 28 }} />
          </div>

          <span
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              backgroundColor: '#ECFDF5',
              color: '#047857',
              fontSize: '12px',
              fontWeight: 600,
              marginBottom: '12px',
            }}
          >
            Seller Account Verified
          </span>

          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#111827', letterSpacing: '-0.025em', margin: '0 0 8px' }}>
            You&apos;re approved to sell on Cosen
          </h1>
          <p style={{ fontSize: '14.5px', color: '#6B7280', lineHeight: 1.55, margin: '0 0 26px' }}>
            Admin has verified your student identity and details. You have full access to post services and receive Escrow payouts.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link
              to="/services/new"
              style={{
                height: '46px',
                borderRadius: '10px',
                backgroundColor: '#111827',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                textDecoration: 'none',
              }}
            >
              <Plus style={{ width: 17, height: 17 }} /> Post a Service
            </Link>
            <Link
              to="/dashboard"
              style={{
                height: '44px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D1D5DB',
                color: '#374151',
                fontSize: '14px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              Go to Seller Studio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── STATE B: Submitted & Pending Admin Review ──────────────── */
  if (isPending) {
    return (
      <div
        style={{
          minHeight: '100vh',
          paddingTop: '88px',
          paddingBottom: '64px',
          backgroundColor: '#FAFAFA',
          fontFamily: FONT_STACK,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: '16px',
          paddingRight: '16px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '520px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '18px',
            padding: '36px 30px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 32px -12px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '999px',
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                color: '#B45309',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <Clock style={{ width: 13, height: 13 }} /> Pending Admin Approval
            </span>

            <button
              type="button"
              onClick={syncLatestProfile}
              disabled={refreshing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#4B5563',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RefreshCw style={{ width: 12, height: 12 }} className={refreshing ? 'animate-spin' : ''} />
              Refresh status
            </button>
          </div>

          <h1 style={{ fontSize: '23px', fontWeight: 700, color: '#111827', letterSpacing: '-0.025em', margin: '0 0 8px' }}>
            Your seller verification is under review
          </h1>
          <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: 1.55, margin: '0 0 22px' }}>
            Our campus team is verifying your details and College ID card. You&apos;ll get an instant notification and email as soon as your seller account is unlocked.
          </p>

          {/* 3-Stage Verification Progress */}
          <div
            style={{
              borderRadius: '14px',
              backgroundColor: '#FAFAFA',
              border: '1px solid #E5E7EB',
              padding: '18px',
              marginBottom: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {[
              { title: 'Details & College ID submitted', sub: `${user.name} · ${user.department || 'Campus Student'}`, state: 'done' },
              { title: 'Admin verifying College ID card', sub: 'Checking student authenticity & payout readiness', state: 'current' },
              { title: 'Post Services & Seller Studio unlocked', sub: 'Automatic unlock right after approval', state: 'upcoming' },
            ].map((item) => (
              <div key={item.title} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    marginTop: '1px',
                    backgroundColor:
                      item.state === 'done'
                        ? '#059669'
                        : item.state === 'current'
                          ? '#111827'
                          : '#E5E7EB',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {item.state === 'done' ? '✓' : item.state === 'current' ? '•' : ''}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 600,
                      color: item.state === 'upcoming' ? '#9CA3AF' : '#111827',
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>{item.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <Link
              to="/browse"
              style={{
                flex: 1,
                height: '44px',
                borderRadius: '10px',
                backgroundColor: '#111827',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              Browse Services
            </Link>
            <Link
              to="/dashboard"
              style={{
                flex: 1,
                height: '44px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D1D5DB',
                color: '#374151',
                fontSize: '14px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── STATE C: Application Form (Unsubmitted or Rejected) ────── */
  return (
    <div
      style={{
        minHeight: '100vh',
        paddingTop: '84px',
        paddingBottom: '72px',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        color: '#111827',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <div style={{ maxWidth: '520px', margin: '0 auto', padding: '0 16px' }}>
        {/* Instagram-Story 3-Segment Progress Bar */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
            {[1, 2, 3].map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={step <= idx}
                onClick={() => step > idx && setStep(idx)}
                style={{
                  flex: 1,
                  height: '4px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  cursor: step > idx ? 'pointer' : 'default',
                  backgroundColor: step >= idx ? '#111827' : '#E5E7EB',
                  transition: 'background-color 0.25s ease',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
            <span>Seller Verification · Step {step} of 3</span>
            <span>
              {step === 1 && 'Academic identity'}
              {step === 2 && 'Seller profile & UPI'}
              {step === 3 && 'College ID upload'}
            </span>
          </div>
        </div>

        {/* Rejection Alert Banner if Admin Previously Rejected */}
        {isRejected && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '14px 16px',
              borderRadius: '14px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              marginBottom: '16px',
            }}
          >
            <AlertCircle style={{ width: 18, height: 18, color: '#DC2626', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#991B1B' }}>
                Previous verification needs an update
              </div>
              <div style={{ fontSize: '13px', color: '#B91C1C', marginTop: '3px', lineHeight: 1.45 }}>
                Admin note: &ldquo;{user.idCardRejectionReason || 'Please upload a clearer photo of your valid Student ID card.'}&rdquo;
              </div>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '18px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 32px -12px rgba(0,0,0,0.05)',
            padding: '32px 28px',
          }}
        >
          <div style={{ marginBottom: '22px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: '#ECFDF5',
                color: '#047857',
                fontSize: '11.5px',
                fontWeight: 600,
                marginBottom: '10px',
              }}
            >
              <ShieldCheck style={{ width: 13, height: 13 }} /> Verified Campus Sellers Only
            </span>

            <h1 style={{ fontSize: '23px', fontWeight: 700, color: '#111827', letterSpacing: '-0.025em', margin: '0 0 6px' }}>
              {step === 1 && 'Verify your student details'}
              {step === 2 && 'Set up your seller profile & UPI'}
              {step === 3 && 'Upload your College ID card'}
            </h1>
            <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: 1.5, margin: 0 }}>
              {step === 1 && 'To keep Cosen safe and trusted, only Admin-verified students can post services.'}
              {step === 2 && 'Classmates see your photo and skills, and completed Escrow payouts go straight to your UPI.'}
              {step === 3 && 'Your ID card is reviewed privately by Cosen Admin and is never shown publicly.'}
            </p>
          </div>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                fontSize: '13.5px',
                fontWeight: 500,
                marginBottom: '18px',
              }}
            >
              <AlertCircle style={{ width: 17, height: 17, color: '#DC2626', flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* ── STEP 1: Personal & Academic Details ────────────── */}
            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Full Name (as on College ID) <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Ankit Rajput"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Department / Branch <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder="e.g. B.Tech Computer Science"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>
                    Year of Study <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {YEARS.map((yr) => {
                      const active = form.yearOfStudy === yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, yearOfStudy: yr }))}
                          style={{
                            fontFamily: FONT_STACK,
                            padding: '8px 14px',
                            borderRadius: '999px',
                            fontSize: '13px',
                            fontWeight: active ? 600 : 500,
                            border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                            backgroundColor: active ? '#111827' : '#FFFFFF',
                            color: active ? '#FFFFFF' : '#374151',
                            cursor: 'pointer',
                          }}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                      Date of Birth <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                      Mobile / WhatsApp <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="tel"
                      value={form.phone.replace(/^\+91/, '')}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="9876543210"
                      maxLength={10}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  style={{
                    marginTop: '8px',
                    height: '46px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontFamily: FONT_STACK,
                    fontSize: '15px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  Continue <ChevronRight style={{ width: 16, height: 16 }} />
                </button>
              </div>
            )}

            {/* ── STEP 2: Profile Photo, Bio, Skills & UPI ID ─────── */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Profile Photo Upload */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #E5E7EB',
                  }}
                >
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      border: '1px solid #E5E7EB',
                    }}
                  >
                    {form.avatarUrl ? (
                      <img src={form.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <Camera style={{ width: 22, height: 22 }} />
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827', marginBottom: '3px' }}>
                      Clear Profile Photo <span style={{ color: '#DC2626' }}>*</span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '8px' }}>
                      Admin matches your face with your College ID card
                    </div>
                    <input
                      ref={avatarRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => uploadImageFile(e.target.files?.[0], 'avatar')}
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarRef.current?.click()}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #D1D5DB',
                        backgroundColor: '#FFFFFF',
                        color: '#111827',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {uploadingAvatar ? 'Uploading…' : form.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    </button>
                  </div>
                </div>

                {/* Seller Bio */}
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    What services will you offer? (Bio) <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                    placeholder="e.g. 3rd year CS student offering Python tutoring, React projects, and exam study notes..."
                    style={{
                      ...inputStyle,
                      height: 'auto',
                      padding: '12px 14px',
                      resize: 'vertical',
                      lineHeight: 1.5,
                    }}
                  />
                </div>

                {/* Skills Chips */}
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Skills <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(tap to add)</span>
                  </label>
                  {form.skills.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                      {form.skills.map((sk) => (
                        <span
                          key={sk}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '5px 11px',
                            borderRadius: '999px',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 500,
                          }}
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() => removeSkill(sk)}
                            style={{ background: 'none', border: 'none', color: '#D1D5DB', cursor: 'pointer', padding: 0, display: 'flex' }}
                          >
                            <X style={{ width: 12, height: 12 }} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                    <input
                      type="text"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill(skillInput);
                        }
                      }}
                      placeholder="Add a custom skill…"
                      style={{ ...inputStyle, height: '40px', fontSize: '13.5px' }}
                    />
                    <button
                      type="button"
                      onClick={() => addSkill(skillInput)}
                      style={{
                        padding: '0 14px',
                        height: '40px',
                        borderRadius: '10px',
                        border: '1px solid #D1D5DB',
                        backgroundColor: '#FFFFFF',
                        color: '#111827',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Add
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {SUGGESTED_SKILLS.filter((s) => !form.skills.includes(s)).slice(0, 6).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => addSkill(s)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FAFAFA',
                          color: '#4B5563',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payout UPI ID */}
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    UPI ID for Payouts <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={form.upiId}
                    onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))}
                    placeholder="yourname@okaxis / 9876543210@ybl"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => { setError(''); setStep(1); }}
                    style={{
                      height: '46px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '14px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronLeft style={{ width: 16, height: 16 }} /> Back
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    style={{
                      flex: 1,
                      height: '46px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    Continue <ChevronRight style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: College ID Card Upload & Submit ─────────── */}
            {step === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <input
                  ref={idCardRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => uploadImageFile(e.target.files?.[0], 'idcard')}
                />

                <div
                  onClick={() => !uploadingIdCard && idCardRef.current?.click()}
                  style={{
                    borderRadius: '14px',
                    border: form.idCardImageUrl ? '1.5px solid #059669' : '1.5px dashed #D1D5DB',
                    backgroundColor: form.idCardImageUrl ? '#ECFDF5' : '#FAFAFA',
                    padding: '22px',
                    textAlign: 'center',
                    cursor: uploadingIdCard ? 'wait' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {uploadingIdCard ? (
                    <div style={{ padding: '24px 0' }}>
                      <Loader style={{ width: 26, height: 26, color: '#111827', margin: '0 auto 10px' }} className="animate-spin" />
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                        Uploading ID Card securely…
                      </div>
                    </div>
                  ) : form.idCardImageUrl ? (
                    <div>
                      <img
                        src={form.idCardImageUrl}
                        alt="College ID Preview"
                        style={{
                          maxHeight: '190px',
                          maxWidth: '100%',
                          objectFit: 'contain',
                          borderRadius: '10px',
                          margin: '0 auto 12px',
                          border: '1px solid #A7F3D0',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#047857' }}>
                        <CheckCircle2 style={{ width: 16, height: 16 }} /> College ID uploaded · Tap to replace
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding: '14px 0' }}>
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '12px',
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E5E7EB',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 12px',
                          color: '#111827',
                        }}
                      >
                        <Upload style={{ width: 20, height: 20 }} />
                      </div>
                      <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>
                        Click to upload your College ID Card
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#6B7280' }}>
                        Make sure your Name, Photo, and College Name are clearly readable (JPG/PNG, max 10 MB)
                      </div>
                    </div>
                  )}
                </div>

                {/* Authenticity Pledge */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: '#FAFAFA',
                    border: '1px solid #E5E7EB',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreedTruthful}
                    onChange={(e) => setAgreedTruthful(e.target.checked)}
                    style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#111827' }}
                  />
                  <span style={{ fontSize: '13px', color: '#374151', lineHeight: 1.5 }}>
                    I confirm that this is my genuine university ID card and that fake or impersonated IDs result in permanent account suspension.
                  </span>
                </label>

                <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => { setError(''); setStep(2); }}
                    style={{
                      height: '46px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '14px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronLeft style={{ width: 16, height: 16 }} /> Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingIdCard}
                    style={{
                      flex: 1,
                      height: '46px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: submitting ? 'wait' : 'pointer',
                      opacity: submitting ? 0.7 : 1,
                    }}
                  >
                    {submitting ? (
                      <>
                        <Loader style={{ width: 16, height: 16 }} className="animate-spin" /> Submitting for Approval…
                      </>
                    ) : (
                      <>
                        <ShieldCheck style={{ width: 17, height: 17 }} /> Submit for Admin Approval
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
