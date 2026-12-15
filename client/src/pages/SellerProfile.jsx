import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Star, BookOpen, MessageCircle, ChevronRight, Loader,
  AlertCircle, ExternalLink, Calendar, GraduationCap,
  BadgeCheck, Share2, Check, Shield, Clock,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import LottieLoader from '../components/LottieLoader';
import LottieUrlRenderer from '../components/LottieUrlRenderer';
import ErrorState from '../components/errors/ErrorState';
import ReviewSection from '../components/reviews/ReviewSection';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

function AvatarPlaceholder({ name = '', size = 104 }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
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
      {initials}
    </div>
  );
}

const SOCIAL_PLATFORMS = [
  { key: 'instagramUrl', label: 'Instagram' },
  { key: 'facebookUrl',  label: 'Facebook' },
  { key: 'youtubeUrl',   label: 'YouTube' },
  { key: 'xUrl',         label: 'X (Twitter)' },
];

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT — Public Peer Profile
   ════════════════════════════════════════════════════════════ */
export default function SellerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [profile,     setProfile]     = useState(null);
  const [services,    setServices]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [copied,      setCopied]      = useState(false);

  /* ── If viewing own profile, redirect to /profile ──────── */
  useEffect(() => {
    if (user && (user._id === id || user.id === id)) {
      navigate('/profile', { replace: true });
    }
  }, [user, id, navigate]);

  /* ── Load seller data ───────────────────────────────────── */
  const loadProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    setErrorStatus(null);
    try {
      const [profRes, svcRes] = await Promise.all([
        api.get(`/users/${id}`),
        api.get(`/services/user/${id}`),
      ]);
      setProfile(profRes.data.user);
      setServices(svcRes.data.services || []);
    } catch (err) {
      setErrorStatus(err.response?.status || null);
      setError(err.response?.data?.message || 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  /* ── Contact seller (open DM) ──────────────────────────── */
  const handleContact = async () => {
    if (!user) { navigate('/login'); return; }
    setChatLoading(true);
    try {
      const { data } = await api.post('/conversations/start', { recipientId: id });
      navigate('/messages', { state: { conversationId: data.conversation.id } });
    } catch {
      navigate('/messages');
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopyProfile = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#FAFAFA', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '64px' }}>
        <LottieLoader size={110} text="Loading campus profile..." />
      </div>
    );
  }

  if (error || !profile) {
    const isNotFound = errorStatus === 404 || errorStatus === 400 || (!errorStatus && !error);
    if (isNotFound) {
      return (
        <ErrorState
          variant="not-found-resource"
          badge="404 · Profile not found"
          title="Student profile not found."
          description={error || 'This campus profile does not exist or is no longer active.'}
          primaryAction={{ label: 'Back to Marketplace', to: '/browse' }}
        />
      );
    }
    return (
      <ErrorState
        variant="network"
        title="Couldn't load campus profile."
        description={error}
        onRetry={loadProfile}
        secondaryAction={{ label: 'Back to Marketplace', to: '/browse' }}
      />
    );
  }

  const avgRating     = profile.rating && Number(profile.rating) > 0 ? Number(profile.rating).toFixed(1) : 'New';
  const totalReviews  = profile.reviewCount ?? services.reduce((s, sv) => s + (sv.reviewCount || 0), 0);
  const displayAvatar = profile.avatar?.url;
  const memberSince   = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '—';
  const activeSocials = SOCIAL_PLATFORMS.filter(p => profile[p.key]);
  const firstName     = profile.name?.split(' ')[0] || 'Student';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        color: '#111827',
        paddingTop: '64px',
        paddingBottom: '72px',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* Clean Cinema Dark Cover Banner */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '175px',
          background: profile.bannerUrl
            ? `url(${profile.bannerUrl}) center/cover no-repeat`
            : '#090D16',
          borderBottom: '1px solid #1F2937',
        }}
      >
        {!profile.bannerUrl && (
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
      </div>

      <div style={{ maxWidth: '880px', margin: '0 auto', padding: '0 16px' }}>

        {/* ══ PEER HEADER CARD ══ */}
        <div
          style={{
            position: 'relative',
            marginTop: '-56px',
            marginBottom: '20px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 10px 30px -10px rgba(0,0,0,0.04)',
            padding: '24px 28px 28px',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            {/* Avatar */}
            <div style={{ position: 'relative', marginTop: '-64px', alignSelf: 'flex-start' }}>
              <div style={{ padding: '4px', borderRadius: '50%', backgroundColor: '#FFFFFF', boxShadow: '0 4px 14px rgba(0,0,0,0.08)' }}>
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={profile.name}
                    style={{ width: 104, height: 104, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <AvatarPlaceholder name={profile.name} size={104} />
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleContact}
                disabled={chatLoading}
                style={{
                  fontFamily: FONT_STACK,
                  height: '40px',
                  padding: '0 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#111827',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: chatLoading ? 'not-allowed' : 'pointer',
                  opacity: chatLoading ? 0.65 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                {chatLoading
                  ? <><Loader style={{ width: 15, height: 15 }} className="animate-spin" /> Opening chat…</>
                  : <><MessageCircle style={{ width: 15, height: 15 }} /> Message {firstName}</>}
              </button>

              <button
                type="button"
                onClick={handleCopyProfile}
                style={{
                  fontFamily: FONT_STACK,
                  height: '40px',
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
                {copied ? <Check style={{ width: 14, height: 14, color: '#059669' }} /> : <Share2 style={{ width: 14, height: 14 }} />}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Name + Verified Badge */}
          <div style={{ marginTop: '16px' }}>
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
                {profile.name}
              </h1>
              {profile.isEmailVerified && (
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
                  <BadgeCheck style={{ width: 14, height: 14 }} /> Verified Campus Peer
                </span>
              )}
              {profile.isPhoneVerified && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: '#4B5563',
                    backgroundColor: '#F3F4F6',
                    padding: '3px 10px',
                    borderRadius: '999px',
                  }}
                >
                  <Shield style={{ width: 13, height: 13, color: '#059669' }} /> Phone Verified
                </span>
              )}
            </div>

            {/* Academic & Campus Meta */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px', fontSize: '13.5px', color: '#6B7280', marginTop: '8px' }}>
              {(profile.department || profile.yearOfStudy) && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#374151', fontWeight: 500 }}>
                  <GraduationCap style={{ width: 15, height: 15, color: '#6B7280' }} />
                  {[profile.department, profile.yearOfStudy].filter(Boolean).join(' · ')}
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Calendar style={{ width: 14, height: 14 }} /> Joined {memberSince}
              </span>
            </div>

            {/* Bio */}
            {profile.bio && (
              <p style={{ fontFamily: FONT_STACK, fontSize: '14.5px', color: '#374151', lineHeight: 1.55, margin: '14px 0 0', maxWidth: '640px' }}>
                {profile.bio}
              </p>
            )}

            {/* Inline Stats & Escrow Trust Line */}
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
              <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 500, color: '#059669' }}>
                ✓ Protected by Cosen Escrow
              </span>
            </div>
          </div>
        </div>

        {/* ══ TWO-COLUMN CONTENT ══ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Left Column: Skills & Socials */}
          <div className="lg:col-span-1 space-y-4">
            {/* Skills Card */}
            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '16px', padding: '20px' }}>
              <h3 style={{ fontFamily: FONT_STACK, fontSize: '15px', fontWeight: 700, color: '#111827', margin: '0 0 12px' }}>
                Skills &amp; Topics
              </h3>
              {profile.skills?.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                  {profile.skills.map(s => (
                    <span
                      key={s}
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 500,
                        padding: '6px 12px',
                        borderRadius: '999px',
                        backgroundColor: '#F9FAFB',
                        border: '1px solid #E5E7EB',
                        color: '#374151',
                      }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>No skills listed yet.</p>
              )}
            </div>

            {/* Social Links Card (if any) */}
            {activeSocials.length > 0 && (
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '16px', padding: '20px' }}>
                <h3 style={{ fontFamily: FONT_STACK, fontSize: '15px', fontWeight: 700, color: '#111827', margin: '0 0 12px' }}>
                  Campus Socials
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeSocials.map(({ key, label }) => (
                    <a
                      key={key}
                      href={profile[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '9px 12px',
                        borderRadius: '10px',
                        border: '1px solid #E5E7EB',
                        backgroundColor: '#FAFAFA',
                        color: '#111827',
                        fontSize: '13px',
                        fontWeight: 500,
                        textDecoration: 'none',
                      }}
                    >
                      <span>{label}</span>
                      <ExternalLink style={{ width: 14, height: 14, color: '#6B7280' }} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Services Grid + Verified Reviews */}
          <div className="lg:col-span-2 space-y-5">
            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '16px', padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h2 style={{ fontFamily: FONT_STACK, fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Services by {firstName}
                </h2>
                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#6B7280' }}>
                  {services.length} {services.length === 1 ? 'listing' : 'listings'}
                </span>
              </div>

              {services.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 16px', border: '1px dashed #E5E7EB', borderRadius: '12px', backgroundColor: '#FAFAFA' }}>
                  <BookOpen style={{ width: 26, height: 26, color: '#9CA3AF', margin: '0 auto 8px' }} />
                  <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>No active services posted right now.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map(service => {
                    const imgSrc = service.coverImageUrl || service.images?.[0]?.url || service.images?.[0];
                    return (
                      <Link
                        key={service._id}
                        to={`/services/${service._id}`}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E5E7EB',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          textDecoration: 'none',
                          display: 'flex',
                          flexDirection: 'column',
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
                        <div style={{ aspectRatio: '16/10', backgroundColor: '#F3F4F6', position: 'relative', overflow: 'hidden' }}>
                          {imgSrc ? (
                            typeof imgSrc === 'string' && imgSrc.endsWith('.json') ? (
                              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                                <LottieUrlRenderer url={imgSrc} className="w-full h-full" />
                              </div>
                            ) : (
                              <img src={imgSrc} alt={service.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            )
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF' }}>
                              <BookOpen style={{ width: 24, height: 24 }} />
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
                            {service.category}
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
                            {service.title}
                          </h4>

                          <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#6B7280' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Star style={{ width: 13, height: 13, color: '#F59E0B', fill: '#F59E0B' }} />
                                <strong style={{ color: '#111827' }}>{service.rating?.toFixed(1) || 'New'}</strong>
                              </span>
                              {service.deliveryDays && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  <Clock style={{ width: 12, height: 12 }} /> {service.deliveryDays}d
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: '#111827' }}>
                              {service.category === 'SendiYou' ? 'Free' : `₹${Number(service.price || 0).toLocaleString('en-IN')}`}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Verified Student Reviews for this Seller */}
            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '16px', padding: '22px' }}>
              <ReviewSection
                mode="seller"
                targetId={profile._id || id}
                sellerId={profile._id || id}
                title={`Reviews for ${firstName}`}
              />
            </div>
          </div>

        </div>

        {/* Back Navigation */}
        <div style={{ marginTop: '28px', textAlign: 'center' }}>
          <Link
            to="/browse"
            style={{
              fontFamily: FONT_STACK,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '13.5px',
              fontWeight: 500,
              color: '#4B5563',
              textDecoration: 'none',
            }}
          >
            <ChevronRight style={{ width: 15, height: 15, transform: 'rotate(180deg)' }} /> Back to Marketplace
          </Link>
        </div>

      </div>
    </div>
  );
}
