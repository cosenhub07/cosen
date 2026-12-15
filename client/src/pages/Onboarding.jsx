import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import {
  ChevronRight, ChevronLeft, CheckCircle, Loader,
  Camera, AlertCircle, Check,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import PrivacyModal from '../components/PrivacyModal';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

export default function Onboarding() {
  const navigate = useNavigate();
  const {
    user, completeOnboarding, sendPhoneOtp, verifyPhoneOtp,
    loading, error: authError, clearError,
  } = useAuthStore();

  const [step, setStep]             = useState(1);
  const [localError, setLocalError] = useState('');
  const [showPolicy, setShowPolicy] = useState(false);

  /* ── Image uploads ── */
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  /* ── Phone OTP state ── */
  const [phone, setPhone]                 = useState(user?.phone?.replace(/^\+91/, '') || '');
  const [phoneError, setPhoneError]       = useState('');
  const [otpSent, setOtpSent]             = useState(false);
  const [otp, setOtp]                     = useState('');
  const [otpError, setOtpError]           = useState('');
  const [phoneVerified, setPhoneVerified] = useState(Boolean(user?.isPhoneVerified));
  const [sendingOtp, setSendingOtp]       = useState(false);
  const [verifyingOtp, setVerifyingOtp]   = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  /* ── Main form ── */
  const [form, setForm] = useState({
    dob:                       user?.dob || '',
    department:                user?.department || '',
    yearOfStudy:               user?.yearOfStudy || '',
    avatarUrl:                 user?.avatar?.url || '',
    instagramUrl:              user?.instagramUrl || '',
    facebookUrl:               user?.facebookUrl || '',
    youtubeUrl:                user?.youtubeUrl || '',
    xUrl:                      user?.xUrl || '',
    platformAgreementAccepted: user?.platformAgreementAccepted || false,
  });

  const isSeller = user?.role === 'seller' || user?.role === 'both';
  const firstName = user?.name?.trim()?.split(' ')[0] || 'there';

  /* ── Resend countdown ── */
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const nextStep = () => {
    setLocalError('');
    clearError();
    if (step === 1 && !form.dob) return setLocalError('Please enter your date of birth.');
    if (step === 2) {
      if (isSeller && !form.avatarUrl) return setLocalError('A profile photo is required for seller accounts.');
    }
    if (step === 4 && !form.platformAgreementAccepted) return setLocalError('Please accept the platform agreement to continue.');
    setStep(s => Math.min(s + 1, 4));
  };

  const prevStep = () => { setLocalError(''); setStep(s => Math.max(s - 1, 1)); };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  /* ── Avatar upload ── */
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingAvatar(true);
    setLocalError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm(f => ({ ...f, avatarUrl: res.data.url }));
    } catch {
      setLocalError('Failed to upload image. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  /* ── Send OTP ── */
  const handleSendOtp = async () => {
    setPhoneError('');
    const cleaned = phone.replace(/\s/g, '').replace(/^\+91/, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setPhoneError('Enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }
    setSendingOtp(true);

    try {
      const e164 = `+91${cleaned}`;
      const res = await sendPhoneOtp(e164);
      if (res.success) {
        setOtpSent(true);
        setOtpError('');
        setResendCooldown(30);
      } else {
        setPhoneError(res.message || 'Failed to send OTP. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setPhoneError('Failed to send OTP. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  /* ── Verify OTP ── */
  const handleVerifyOtp = async () => {
    setOtpError('');
    if (!otp || otp.length < 6) {
      setOtpError('Enter the 6-digit OTP sent to your phone.');
      return;
    }
    setVerifyingOtp(true);

    try {
      const res = await verifyPhoneOtp(otp);
      if (res.success) {
        setPhoneVerified(true);
        setOtpError('');
        setLocalError('');
      } else {
        setOtpError(res.message || 'Invalid OTP. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setOtpError('Invalid OTP. Please try again.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  /* ── Submit ── */
  const handleSubmit = async () => {
    if (!form.platformAgreementAccepted) {
      setLocalError('You must accept the platform agreement.');
      return;
    }
    const result = await completeOnboarding(form);
    if (result.success) navigate('/dashboard');
  };

  const displayError = localError || authError;

  const baseInputStyle = {
    fontFamily: FONT_STACK,
    width: '100%',
    height: '46px',
    padding: '0 14px',
    fontSize: '15px',
    fontWeight: 400,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    border: '1px solid #D1D5DB',
    borderRadius: '10px',
    outline: 'none',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        color: '#111827',
        display: 'flex',
        flexDirection: 'column',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* Top Header */}
      <header
        style={{
          width: '100%',
          maxWidth: '960px',
          margin: '0 auto',
          padding: '24px 20px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <BrandLogo size="md" />
        <span style={{ fontSize: '13px', fontWeight: 500, color: '#6B7280' }}>
          {isSeller ? 'Student + Seller Setup' : 'Student Setup'}
        </span>
      </header>

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 16px 48px',
        }}
      >
        <div style={{ width: '100%', maxWidth: '460px' }}>

          {/* 4-segment story progress bar */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              {[1, 2, 3, 4].map((idx) => {
                const activeOrDone = step >= idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={step <= idx}
                    onClick={() => step > idx && setStep(idx)}
                    aria-label={`Step ${idx}`}
                    style={{
                      flex: 1,
                      height: '4px',
                      borderRadius: '999px',
                      border: 'none',
                      padding: 0,
                      cursor: step > idx ? 'pointer' : 'default',
                      backgroundColor: activeOrDone ? '#111827' : '#E5E7EB',
                      transition: 'background-color 0.25s ease',
                    }}
                  />
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
                Step {step} of 4
              </span>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
                {step === 1 && 'Basic details'}
                {step === 2 && 'Trust & photo'}
                {step === 3 && 'Social links'}
                {step === 4 && 'Quick pledge'}
              </span>
            </div>
          </div>

          {/* Main Card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
              padding: '32px 28px',
            }}
          >
            {/* Conversational Heading */}
            <div style={{ marginBottom: '24px' }}>
              <h1
                style={{
                  fontFamily: FONT_STACK,
                  fontSize: '23px',
                  fontWeight: 700,
                  color: '#111827',
                  letterSpacing: '-0.025em',
                  lineHeight: 1.25,
                  margin: '0 0 6px 0',
                }}
              >
                {step === 1 && `Welcome, ${firstName}. Let’s finish your profile`}
                {step === 2 && 'Put a face to your campus name'}
                {step === 3 && 'Where else do people know you?'}
                {step === 4 && 'One quick campus pledge'}
              </h1>
              <p
                style={{
                  fontFamily: FONT_STACK,
                  fontSize: '14px',
                  fontWeight: 400,
                  color: '#6B7280',
                  lineHeight: 1.5,
                  margin: 0,
                }}
              >
                {step === 1 && 'Confirm your birth date and academic info so classmates can find you.'}
                {step === 2 && 'Students with a photo and verified WhatsApp get 3× faster responses.'}
                {step === 3 && 'Optional — link your socials so classmates know you’re legit.'}
                {step === 4 && 'Cosen works because every student keeps it safe and honest.'}
              </p>
            </div>

            {/* Error Banner */}
            {displayError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#991B1B',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  marginBottom: '20px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                }}
              >
                <AlertCircle style={{ width: 17, height: 17, flexShrink: 0, color: '#DC2626' }} />
                <span>{displayError}</span>
              </div>
            )}

            {/* ── STEP 1 — Basic Info ── */}
            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Date of birth <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="date"
                    name="dob"
                    style={baseInputStyle}
                    value={form.dob}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                    Department / Major <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                  </label>
                  <input
                    type="text"
                    name="department"
                    style={baseInputStyle}
                    placeholder="e.g. Computer Science"
                    value={form.department}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '8px' }}>
                    Year of study <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {YEARS.map(y => {
                      const active = form.yearOfStudy === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, yearOfStudy: y }))}
                          style={{
                            fontFamily: FONT_STACK,
                            padding: '8px 14px',
                            borderRadius: '999px',
                            fontSize: '13px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                            backgroundColor: active ? '#111827' : '#FFFFFF',
                            color: active ? '#FFFFFF' : '#374151',
                          }}
                        >
                          {y}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 2 — Profile Photo & Phone Verification ── */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>

                {/* Profile Photo — Instagram style avatar picker */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontSize: '13.5px', fontWeight: 500, color: '#374151' }}>
                      Profile photo
                    </label>
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 500,
                        color: isSeller ? '#D97706' : '#6B7280',
                      }}
                    >
                      {isSeller ? 'Required for sellers' : 'Optional'}
                    </span>
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '16px',
                      borderRadius: '12px',
                      border: form.avatarUrl ? '1.5px solid #111827' : '1px dashed #D1D5DB',
                      backgroundColor: '#F9FAFB',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        backgroundColor: '#E5E7EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                    >
                      {uploadingAvatar ? (
                        <Loader style={{ width: 22, height: 22, color: '#4B5563' }} className="animate-spin" />
                      ) : form.avatarUrl ? (
                        <img src={form.avatarUrl} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Camera style={{ width: 22, height: 22, color: '#6B7280' }} />
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                        {uploadingAvatar ? 'Uploading photo…' : form.avatarUrl ? 'Change profile photo' : 'Upload a profile photo'}
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                        JPG, PNG or WebP · Clearly shows your face
                      </div>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                    />
                  </label>
                </div>

                {/* WhatsApp OTP Verification */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '13.5px', fontWeight: 500, color: '#374151' }}>
                      WhatsApp number verification
                    </label>
                    <span style={{ fontSize: '11.5px', color: '#6B7280' }}>Optional</span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: '#6B7280', margin: '0 0 10px 0' }}>
                    Adds a verified phone badge so buyers &amp; sellers can coordinate faster.
                  </p>

                  {phoneVerified ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: '#ECFDF5',
                        border: '1px solid #A7F3D0',
                      }}
                    >
                      <CheckCircle style={{ width: 18, height: 18, color: '#059669', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#065F46' }}>Phone verified</div>
                        <div style={{ fontSize: '12px', color: '#047857' }}>+91 {phone.replace(/^\+91/, '')}</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <div
                          style={{
                            height: '46px',
                            padding: '0 12px',
                            borderRadius: '10px',
                            border: '1px solid #D1D5DB',
                            backgroundColor: '#F9FAFB',
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '14px',
                            fontWeight: 500,
                            color: '#4B5563',
                            flexShrink: 0,
                          }}
                        >
                          +91
                        </div>
                        <input
                          type="tel"
                          maxLength={10}
                          placeholder="9876543210"
                          style={{
                            ...baseInputStyle,
                            flex: 1,
                            borderColor: phoneError ? '#DC2626' : '#D1D5DB',
                          }}
                          value={phone}
                          onChange={e => { setPhone(e.target.value.replace(/\D/g, '')); setPhoneError(''); }}
                          disabled={otpSent && !phoneVerified}
                        />
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={sendingOtp || (resendCooldown > 0 && otpSent)}
                          style={{
                            fontFamily: FONT_STACK,
                            height: '46px',
                            padding: '0 16px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            flexShrink: 0,
                            opacity: (sendingOtp || (resendCooldown > 0 && otpSent)) ? 0.5 : 1,
                          }}
                        >
                          {sendingOtp
                            ? <Loader style={{ width: 16, height: 16 }} className="animate-spin" />
                            : otpSent
                              ? resendCooldown > 0 ? `${resendCooldown}s` : 'Resend'
                              : 'Send code'}
                        </button>
                      </div>

                      {phoneError && (
                        <p style={{ fontSize: '12.5px', color: '#DC2626', margin: 0, fontWeight: 500 }}>{phoneError}</p>
                      )}

                      {otpSent && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="6-digit WhatsApp code"
                              style={{
                                ...baseInputStyle,
                                flex: 1,
                                letterSpacing: '0.2em',
                                fontWeight: 600,
                                textAlign: 'center',
                              }}
                              value={otp}
                              onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setOtpError(''); }}
                            />
                            <button
                              type="button"
                              onClick={handleVerifyOtp}
                              disabled={verifyingOtp || otp.length < 6}
                              style={{
                                fontFamily: FONT_STACK,
                                height: '46px',
                                padding: '0 18px',
                                borderRadius: '10px',
                                border: 'none',
                                backgroundColor: '#059669',
                                color: '#FFFFFF',
                                fontSize: '13.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                opacity: (verifyingOtp || otp.length < 6) ? 0.5 : 1,
                              }}
                            >
                              {verifyingOtp ? <Loader style={{ width: 16, height: 16 }} className="animate-spin" /> : 'Verify'}
                            </button>
                          </div>
                          {otpError && (
                            <p style={{ fontSize: '12.5px', color: '#DC2626', margin: 0, fontWeight: 500 }}>{otpError}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── STEP 3 — Socials ── */}
            {step === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { name: 'instagramUrl', label: 'Instagram',   placeholder: 'https://instagram.com/username' },
                  { name: 'facebookUrl',  label: 'Facebook',    placeholder: 'https://facebook.com/username' },
                  { name: 'youtubeUrl',   label: 'YouTube',     placeholder: 'https://youtube.com/@username' },
                  { name: 'xUrl',         label: 'X (Twitter)', placeholder: 'https://x.com/username' },
                ].map(field => (
                  <div key={field.name}>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                      {field.label} <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                    </label>
                    <input
                      type="url"
                      name={field.name}
                      style={baseInputStyle}
                      placeholder={field.placeholder}
                      value={form[field.name]}
                      onChange={handleChange}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* ── STEP 4 — Agreement ── */}
            {step === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div
                  style={{
                    borderRadius: '12px',
                    padding: '16px',
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    fontSize: '13px',
                    lineHeight: 1.55,
                    color: '#4B5563',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div><strong style={{ color: '#111827' }}>1. Respect your campus:</strong> Treat fellow students fairly. Harassment or discrimination leads to immediate suspension.</div>
                  <div><strong style={{ color: '#111827' }}>2. Real student identity:</strong> Your account represents you as an enrolled university student.</div>
                  <div><strong style={{ color: '#111827' }}>3. Protected payments:</strong> Escrow orders are protected until delivery is confirmed.</div>
                  <div><strong style={{ color: '#111827' }}>4. Honest services:</strong> Keep all listings legal and campus-appropriate.</div>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    cursor: 'pointer',
                    padding: '14px',
                    borderRadius: '10px',
                    border: form.platformAgreementAccepted ? '1.5px solid #111827' : '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <input
                    type="checkbox"
                    name="platformAgreementAccepted"
                    checked={form.platformAgreementAccepted}
                    onChange={handleChange}
                    style={{
                      width: '17px',
                      height: '17px',
                      marginTop: '2px',
                      accentColor: '#111827',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: '13.5px', lineHeight: 1.45, color: '#374151' }}>
                    I accept the{' '}
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setShowPolicy(true); }}
                      style={{
                        fontFamily: FONT_STACK,
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: '#111827',
                        textDecoration: 'underline',
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                      }}
                    >
                      Platform Agreement &amp; Terms of Service
                    </button>
                  </span>
                </label>
              </div>
            )}

            {/* Navigation Footer */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  style={{
                    fontFamily: FONT_STACK,
                    height: '46px',
                    padding: '0 16px',
                    borderRadius: '10px',
                    border: '1px solid #D1D5DB',
                    backgroundColor: '#FFFFFF',
                    color: '#374151',
                    fontSize: '14px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <ChevronLeft style={{ width: 16, height: 16 }} /> Back
                </button>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '46px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  Continue <ChevronRight style={{ width: 17, height: 17 }} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  style={{
                    fontFamily: FONT_STACK,
                    flex: 1,
                    height: '46px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#111827',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.6 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  {loading
                    ? <><Loader style={{ width: 17, height: 17 }} className="animate-spin" /> Saving…</>
                    : <>Enter Cosen <Check style={{ width: 17, height: 17 }} /></>}
                </button>
              )}
            </div>

          </div>
        </div>
      </main>

      {showPolicy && <PrivacyModal onClose={() => setShowPolicy(false)} />}
    </div>
  );
}
