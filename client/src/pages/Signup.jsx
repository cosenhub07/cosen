import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight, CheckCircle, AlertCircle, Loader,
  BookOpen, GraduationCap, Code, Palette, UtensilsCrossed,
  Camera, Music, ArrowLeft, Eye, EyeOff, Trophy, Check, Briefcase,
} from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { isNativeApp, nativeGoogleSignIn } from '../lib/native';
import useAuthStore from '../store/authStore';
import BrandLogo from '../components/BrandLogo';
import PrivacyModal from '../components/PrivacyModal';

const EDU_REGEX = /^[^\s@]+@[^\s@]+\.(edu|ac\.in)$/i;

const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: '', color: '' };
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: 'Weak',   color: '#DC2626' };
  if (score <= 3) return { score, label: 'Medium', color: '#D97706' };
  return               { score, label: 'Strong', color: '#059669' };
};

const DEPARTMENTS = [
  'Computer Science', 'Information Technology', 'Electronics & Communication',
  'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering',
  'Business Administration', 'Commerce', 'Fine Arts', 'Mathematics',
  'Physics', 'Chemistry', 'Biology', 'Psychology', 'Law', 'Medicine',
  'Architecture', 'Other',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

const ROLES = [
  {
    id: 'student',
    label: 'Campus Student Account',
    tag: 'Verified Campus Member',
    sublabel: 'Explore, hire vetted creators & connect on campus',
    desc: 'Hire handpicked campus creators for coding, design, study help & photography, or join SendiYou. Want to sell? Apply for Verified Creator access anytime after joining.',
    icon: GraduationCap,
  },
];

const SKILL_OPTIONS = [
  { label: 'Coding & Dev',   icon: Code,            id: 'coding' },
  { label: 'Art & Design',   icon: Palette,         id: 'design' },
  { label: 'Study Help',     icon: BookOpen,        id: 'study' },
  { label: 'Photography',    icon: Camera,          id: 'photography' },
  { label: 'Music & More',   icon: Music,           id: 'music' },
];

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export default function Signup() {
  const navigate = useNavigate();
  const { register, checkUser, loading, error, clearError } = useAuthStore();

  const [step, setStep] = useState(1);

  /* ── Step 1 ── */
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });

  /* ── Step 2 ── */
  const [profile, setProfile] = useState({ department: '', yearOfStudy: '', bio: '', gender: '' });

  /* ── Step 3 ── */
  const [role, setRole]     = useState('student');
  const [skills, setSkills] = useState([]);

  const [localError,   setLocalError]   = useState('');
  const [success,      setSuccess]      = useState('');
  const [agreed,       setAgreed]       = useState(false);
  const [showPolicy,   setShowPolicy]   = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checkingStep, setCheckingStep] = useState(false);
  const [fieldErrors,  setFieldErrors]  = useState({ name: '', email: '', phone: '', password: '' });

  const firstName = form.name.trim().split(' ')[0] || '';
  const campusDomain = form.email.includes('@') ? form.email.split('@')[1] : '';
  const isValidEduEmail = EDU_REGEX.test(form.email.trim());

  const handleChange = (e) => {
    clearError();
    setLocalError('');
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    if (fieldErrors[e.target.name]) {
      setFieldErrors(f => ({ ...f, [e.target.name]: '' }));
    }
  };

  const handleBlur1 = (e) => {
    const { name, value } = e.target;
    let err = '';
    if (name === 'name') {
      if (!value.trim()) err = 'Full name is required.';
      else if (value.trim().length < 2) err = 'Name must be at least 2 characters.';
    }
    if (name === 'email') {
      if (!value.trim()) err = 'Email is required.';
      else if (!value.includes('@')) err = 'Enter a valid email address.';
      else if (!EDU_REGEX.test(value)) err = 'Must be a university email ending in .edu or .ac.in';
    }
    if (name === 'phone') {
      if (!value.trim()) err = 'Phone number is required.';
      else if (!/^\d{10}$/.test(value.replace(/\D/g, ''))) err = 'Enter a valid 10-digit phone number.';
    }
    if (name === 'password') {
      if (!value) err = 'Password is required.';
      else if (value.length < 8) err = 'Password must be at least 8 characters.';
    }
    setFieldErrors(f => ({ ...f, [name]: err }));
  };

  const toggleSkill = (id) =>
    setSkills(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const validateStep1 = () => {
    const errors = {
      name:     !form.name.trim() ? 'Full name is required.'
                : form.name.trim().length < 2 ? 'Name must be at least 2 characters.' : '',
      email:    !form.email.trim() ? 'Email is required.'
                : !EDU_REGEX.test(form.email) ? 'Must be a university email (.edu or .ac.in)' : '',
      phone:    !form.phone.trim() ? 'Phone number is required.'
                : !/^\d{10}$/.test(form.phone.replace(/\D/g, '')) ? 'Enter a valid 10-digit phone number.' : '',
      password: !form.password ? 'Password is required.'
                : form.password.length < 8 ? 'Password must be at least 8 characters.' : '',
    };
    setFieldErrors(errors);
    return Object.values(errors).some(Boolean);
  };

  const nextStep = async () => {
    if (step === 1) {
      if (validateStep1()) return;

      setCheckingStep(true);
      try {
        const res = await checkUser(form.email, null);
        if (res.success && res.emailTaken) {
          setFieldErrors(f => ({ ...f, email: 'An account with this email already exists.' }));
          return;
        }
      } finally {
        setCheckingStep(false);
      }
    }

    if (step === 2) {
      if (!profile.department) {
        setLocalError('Please select your department.');
        return;
      }
      if (!profile.yearOfStudy) {
        setLocalError('Please select your year of study.');
        return;
      }
      if (!profile.gender) {
        setLocalError('Please select your gender.');
        return;
      }
    }
    setLocalError('');
    setStep(s => s + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role) {
      setLocalError('Please choose how you plan to use Cosen.');
      return;
    }
    if (!agreed) {
      setLocalError('Please read and agree to the Privacy Policy before creating your account.');
      return;
    }
    const payload = {
      ...form,
      department:  profile.department,
      yearOfStudy: profile.yearOfStudy,
      bio:         profile.bio,
      gender:      profile.gender || 'Prefer not to say',
      role:        role || 'both',
      interests:   skills,
    };
    const result = await register(payload);
    if (result.success) {
      setSuccess(result.message || 'Verification OTP sent! Redirecting…');
      setTimeout(() => navigate('/verify-email'), 1000);
    } else {
      const raw = result.message || '';
      if (raw.toLowerCase().includes('already exists')) {
        setLocalError('An account with this email already exists. Try signing in instead.');
      } else if (raw.toLowerCase().includes('university') || raw.toLowerCase().includes('ac.in')) {
        setLocalError('Only university emails (.edu or .ac.in) are accepted on Cosen.');
      } else if (raw.toLowerCase().includes('server error')) {
        setLocalError('Something went wrong on our end. Please try again in a moment.');
      } else {
        setLocalError(raw || 'Registration failed. Please try again.');
      }
    }
  };

  const handleNativeGoogleSignUp = async () => {
    setLocalError('');
    try {
      const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      const idToken = await nativeGoogleSignIn(webClientId);
      const result = await useAuthStore.getState().loginWithGoogle(idToken);
      if (result.success) {
        setSuccess('Google signup successful! Redirecting…');
        setTimeout(() => navigate('/browse'), 1500);
      } else {
        setLocalError(result.message || 'Google signup failed. Please try email registration.');
      }
    } catch (err) {
      setLocalError(err?.message || 'Google sign-up was cancelled or failed. Please try again.');
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const result = await useAuthStore.getState().loginWithGoogle(credentialResponse.credential);
    if (result.success) {
      setSuccess('Google signup successful! Redirecting…');
      setTimeout(() => navigate('/browse'), 1500);
    } else {
      setLocalError('Google signup failed. Please try email registration.');
    }
  };

  const displayError = localError || error;

  const baseInputStyle = (hasErr) => ({
    fontFamily: FONT_STACK,
    width: '100%',
    height: '46px',
    padding: '0 14px',
    fontSize: '15px',
    fontWeight: 400,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    border: hasErr ? '1.5px solid #DC2626' : '1px solid #D1D5DB',
    borderRadius: '10px',
    outline: 'none',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  });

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
      {/* Clean top bar */}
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
        <Link
          to="/login"
          id="signup-to-login"
          style={{
            fontFamily: FONT_STACK,
            fontSize: '14px',
            fontWeight: 500,
            color: '#4B5563',
            textDecoration: 'none',
          }}
        >
          Have an account? <span style={{ color: '#111827', fontWeight: 600 }}>Log in</span>
        </Link>
      </header>

      {/* Centered content column */}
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

          {/* Instagram/Threads-style 3-segment story progress bar */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              {[1, 2, 3].map((idx) => {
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
                Step {step} of 3
              </span>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
                {step === 1 && 'Takes ~45 seconds'}
                {step === 2 && 'Almost there'}
                {step === 3 && 'Final step'}
              </span>
            </div>
          </div>

          {/* Crisp surface card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
              padding: '32px 28px',
            }}
          >
            {/* Dynamic conversational headline (Personalized psychology) */}
            <div style={{ marginBottom: '24px' }}>
              <h1
                style={{
                  fontFamily: FONT_STACK,
                  fontSize: '24px',
                  fontWeight: 700,
                  color: '#111827',
                  letterSpacing: '-0.025em',
                  lineHeight: 1.25,
                  margin: '0 0 6px 0',
                }}
              >
                {step === 1 && 'Join your campus on Cosen'}
                {step === 2 && (firstName ? `Nice to meet you, ${firstName}` : 'Build your campus profile')}
                {step === 3 && 'How do you plan to use Cosen?'}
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
                {step === 1 && 'Sign up with your official college email to connect with verified students.'}
                {step === 2 && 'Your batchmates and seniors see this card when you chat or collaborate.'}
                {step === 3 && 'Pick how you want to start. You can switch or upgrade anytime.'}
              </p>
            </div>

            {/* Success Banner */}
            {success && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#065F46',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  marginBottom: '20px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                }}
              >
                <CheckCircle style={{ width: 17, height: 17, flexShrink: 0, color: '#059669' }} />
                <span>{success}</span>
              </div>
            )}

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

            {/* ══════════════════════════════════════════════════
                STEP 1 — ACCOUNT CREDENTIALS
               ══════════════════════════════════════════════════ */}
            {step === 1 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '18px' }}>
                  {isNativeApp() ? (
                    <button
                      type="button"
                      onClick={handleNativeGoogleSignUp}
                      disabled={loading}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.625rem',
                        background: '#fff', color: '#1F2937', fontWeight: 600, fontSize: '0.9rem',
                        padding: '0.7rem 1rem', borderRadius: '0.5rem', border: '1px solid #DADCE0',
                        cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                      </svg>
                      Continue with Google
                    </button>
                  ) : (
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setLocalError('Google sign-up was cancelled or failed. Please try again.')}
                    />
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    margin: '18px 0',
                    color: '#9CA3AF',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                >
                  <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E7EB' }} />
                  <span style={{ padding: '0 12px' }}>or continue with college email</span>
                  <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E7EB' }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="signup-name"
                      style={{
                        display: 'block',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      Full name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      name="name"
                      placeholder="Ankit Rajput"
                      style={baseInputStyle(Boolean(fieldErrors.name))}
                      value={form.name}
                      onChange={handleChange}
                      onBlur={handleBlur1}
                      autoFocus
                    />
                    {fieldErrors.name && (
                      <p style={{ fontSize: '12.5px', color: '#DC2626', margin: '5px 0 0', fontWeight: 500 }}>
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  {/* University Email */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label
                        htmlFor="signup-email"
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 500,
                          color: '#374151',
                        }}
                      >
                        College email
                      </label>
                      {isValidEduEmail && (
                        <span
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 600,
                            color: '#059669',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Check style={{ width: 13, height: 13 }} /> {campusDomain} verified
                        </span>
                      )}
                    </div>
                    <input
                      id="signup-email"
                      type="email"
                      name="email"
                      placeholder="name@college.ac.in"
                      style={baseInputStyle(Boolean(fieldErrors.email))}
                      value={form.email}
                      onChange={handleChange}
                      onBlur={handleBlur1}
                    />
                    {fieldErrors.email ? (
                      <p style={{ fontSize: '12.5px', color: '#DC2626', margin: '5px 0 0', fontWeight: 500 }}>
                        {fieldErrors.email}
                      </p>
                    ) : (
                      <p style={{ fontSize: '12px', color: '#6B7280', margin: '5px 0 0' }}>
                        Use your .edu or .ac.in address so we know you&apos;re a student.
                      </p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label
                      htmlFor="signup-phone"
                      style={{
                        display: 'block',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      Mobile number
                    </label>
                    <input
                      id="signup-phone"
                      type="tel"
                      name="phone"
                      placeholder="10-digit mobile number"
                      style={baseInputStyle(Boolean(fieldErrors.phone))}
                      value={form.phone}
                      onChange={handleChange}
                      onBlur={handleBlur1}
                    />
                    {fieldErrors.phone && (
                      <p style={{ fontSize: '12.5px', color: '#DC2626', margin: '5px 0 0', fontWeight: 500 }}>
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="signup-password"
                      style={{
                        display: 'block',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        placeholder="At least 8 characters"
                        style={{ ...baseInputStyle(Boolean(fieldErrors.password)), paddingRight: '42px' }}
                        value={form.password}
                        onChange={handleChange}
                        onBlur={handleBlur1}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowPassword(s => !s)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          padding: '4px',
                          cursor: 'pointer',
                          color: '#6B7280',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        {showPassword ? <EyeOff style={{ width: 17, height: 17 }} /> : <Eye style={{ width: 17, height: 17 }} />}
                      </button>
                    </div>

                    {/* Subtle password strength meter */}
                    {form.password && (() => {
                      const s = getPasswordStrength(form.password);
                      return (
                        <div style={{ marginTop: '8px' }}>
                          <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                            {[1, 2, 3, 4, 5].map(i => (
                              <div
                                key={i}
                                style={{
                                  flex: 1,
                                  height: '3px',
                                  borderRadius: '999px',
                                  backgroundColor: i <= s.score ? s.color : '#E5E7EB',
                                  transition: 'background-color 0.2s ease',
                                }}
                              />
                            ))}
                          </div>
                          <p style={{ fontSize: '12px', fontWeight: 500, color: s.color, margin: 0 }}>
                            {s.label} password
                          </p>
                        </div>
                      );
                    })()}

                    {fieldErrors.password && (
                      <p style={{ fontSize: '12.5px', color: '#DC2626', margin: '5px 0 0', fontWeight: 500 }}>
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    id="signup-next"
                    type="button"
                    onClick={nextStep}
                    disabled={checkingStep}
                    style={{
                      fontFamily: FONT_STACK,
                      marginTop: '6px',
                      width: '100%',
                      height: '46px',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '15px',
                      fontWeight: 600,
                      cursor: checkingStep ? 'not-allowed' : 'pointer',
                      opacity: checkingStep ? 0.7 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    {checkingStep ? (
                      <><Loader style={{ width: 17, height: 17 }} className="animate-spin" /> Checking…</>
                    ) : (
                      <>Continue <ChevronRight style={{ width: 17, height: 17 }} /></>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 2 — LIVE CAMPUS ID PREVIEW & PROFILE
               ══════════════════════════════════════════════════ */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* Live Psychological "Campus Card" Mirror — updates as student clicks */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {(form.name || 'S').trim().charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: '#111827',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {form.name || 'Your Name'}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 500,
                          color: '#059669',
                          backgroundColor: '#ECFDF5',
                          padding: '1px 7px',
                          borderRadius: '999px',
                        }}
                      >
                        Verified Student
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: '#6B7280',
                        marginTop: '2px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {profile.department || 'Select department'} · {profile.yearOfStudy || 'Select year'}
                    </div>
                  </div>
                </div>

                {/* Department */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '6px',
                    }}
                  >
                    Department / Major
                  </label>
                  <select
                    value={profile.department}
                    onChange={e => { setProfile(p => ({ ...p, department: e.target.value })); setLocalError(''); }}
                    style={{
                      ...baseInputStyle(false),
                      cursor: 'pointer',
                    }}
                  >
                    <option value="" disabled>Select your department…</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                {/* Year of Study */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '8px',
                    }}
                  >
                    Year of study
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {YEARS.map(y => {
                      const active = profile.yearOfStudy === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => { setProfile(p => ({ ...p, yearOfStudy: y })); setLocalError(''); }}
                          style={{
                            fontFamily: FONT_STACK,
                            padding: '8px 14px',
                            borderRadius: '999px',
                            fontSize: '13px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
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

                {/* Gender */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '8px',
                    }}
                  >
                    Gender
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      { value: 'Male', label: 'Male' },
                      { value: 'Female', label: 'Female' },
                      { value: 'Other', label: 'Other' },
                      { value: 'Prefer not to say', label: 'Prefer not to say' },
                    ].map(({ value, label }) => {
                      const active = profile.gender === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => { setProfile(p => ({ ...p, gender: value })); setLocalError(''); }}
                          style={{
                            fontFamily: FONT_STACK,
                            height: '42px',
                            padding: '0 14px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            cursor: 'pointer',
                            fontSize: '13.5px',
                            fontWeight: 500,
                            transition: 'all 0.15s ease',
                            border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                            backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                            color: active ? '#111827' : '#374151',
                          }}
                        >
                          <span>{label}</span>
                          {active && <Check style={{ width: 15, height: 15, color: '#111827' }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Short Bio */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '13.5px', fontWeight: 500, color: '#374151' }}>
                      One-line intro <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                    </label>
                    <span style={{ fontSize: '12px', color: '#9CA3AF' }}>{profile.bio.length}/160</span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={160}
                    placeholder="e.g. Building web apps, down for hackathons & late-night coffee"
                    value={profile.bio}
                    onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))}
                    style={{
                      ...baseInputStyle(false),
                      height: 'auto',
                      padding: '10px 14px',
                      resize: 'none',
                      lineHeight: 1.45,
                    }}
                  />
                </div>

                {/* Nav buttons */}
                <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => { setLocalError(''); setStep(1); }}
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
                    <ArrowLeft style={{ width: 16, height: 16 }} /> Back
                  </button>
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
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 3 — ROLE SELECTION & INTERESTS
               ══════════════════════════════════════════════════ */}
            {step === 3 && (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>

                {/* Two crisp role options: "Only as a student" vs "As a student + seller both" */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {ROLES.map((r) => {
                    const active = role === r.id;
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        id={`signup-role-${r.id}`}
                        onClick={() => { setRole(r.id); setLocalError(''); }}
                        style={{
                          fontFamily: FONT_STACK,
                          width: '100%',
                          textAlign: 'left',
                          padding: '16px',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          border: active ? '2px solid #111827' : '1px solid #E5E7EB',
                          backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '14px',
                        }}
                      >
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            backgroundColor: active ? '#111827' : '#F3F4F6',
                            color: active ? '#FFFFFF' : '#4B5563',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: '1px',
                          }}
                        >
                          <Icon style={{ width: 19, height: 19 }} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '15px', fontWeight: 600, color: '#111827' }}>
                              {r.label}
                            </span>
                            {r.tag && (
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  color: '#4F46E5',
                                  backgroundColor: '#EEF2FF',
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                }}
                              >
                                {r.tag}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 500, color: '#374151', marginTop: '2px' }}>
                            {r.sublabel}
                          </div>
                          <p style={{ fontSize: '12.5px', fontWeight: 400, color: '#6B7280', margin: '6px 0 0', lineHeight: 1.45 }}>
                            {r.desc}
                          </p>
                        </div>

                        {/* Clean radio dot */}
                        <div
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            border: active ? '6px solid #111827' : '1.5px solid #D1D5DB',
                            backgroundColor: '#FFFFFF',
                            flexShrink: 0,
                            marginTop: '3px',
                            transition: 'all 0.15s ease',
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Interests chips (Instagram/Pinterest pill style) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label style={{ fontSize: '13.5px', fontWeight: 500, color: '#374151' }}>
                      Pick topics you care about <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                    </label>
                    {skills.length > 0 && (
                      <span style={{ fontSize: '12px', fontWeight: 500, color: '#4B5563' }}>
                        {skills.length} selected
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {SKILL_OPTIONS.map(s => {
                      const active = skills.includes(s.id);
                      const Icon = s.icon;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSkill(s.id)}
                          style={{
                            fontFamily: FONT_STACK,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 13px',
                            borderRadius: '999px',
                            fontSize: '13px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                            backgroundColor: active ? '#111827' : '#FFFFFF',
                            color: active ? '#FFFFFF' : '#374151',
                          }}
                        >
                          <Icon style={{ width: 14, height: 14 }} />
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Agreement checkbox */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    cursor: 'pointer',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: agreed ? '1px solid #111827' : '1px solid #E5E7EB',
                    backgroundColor: '#F9FAFB',
                  }}
                >
                  <input
                    type="checkbox"
                    id="signup-agree"
                    checked={agreed}
                    onChange={e => { setAgreed(e.target.checked); setLocalError(''); }}
                    style={{
                      width: '17px',
                      height: '17px',
                      marginTop: '2px',
                      accentColor: '#111827',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: '12.5px', lineHeight: 1.5, color: '#4B5563' }}>
                    I agree to Cosen&apos;s{' '}
                    <button
                      type="button"
                      onClick={e => { e.preventDefault(); setShowPolicy(true); }}
                      style={{
                        fontFamily: FONT_STACK,
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#111827',
                        textDecoration: 'underline',
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                      }}
                    >
                      Privacy Policy &amp; User Agreement
                    </button>{' '}
                    and confirm I am currently enrolled at my university.
                  </span>
                </label>

                {/* Final buttons */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => { setLocalError(''); setStep(2); }}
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
                    <ArrowLeft style={{ width: 16, height: 16 }} /> Back
                  </button>
                  <button
                    id="signup-submit"
                    type="submit"
                    disabled={loading || !agreed}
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
                      cursor: (loading || !agreed) ? 'not-allowed' : 'pointer',
                      opacity: (loading || !agreed) ? 0.5 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'opacity 0.15s ease',
                    }}
                  >
                    {loading
                      ? <><Loader style={{ width: 17, height: 17 }} className="animate-spin" /> Creating account…</>
                      : <>Create account <ChevronRight style={{ width: 17, height: 17 }} /></>}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      </main>

      {showPolicy && <PrivacyModal onClose={() => setShowPolicy(false)} />}
    </div>
  );
}
