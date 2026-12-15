import { useState, useEffect, useCallback, useRef, Fragment } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Star, ChevronRight, ChevronLeft, Loader, X, BadgeCheck, ShoppingBag, Heart, Eye, EyeOff, LayoutGrid, Code, Palette, BookOpen, Coffee, Camera, Trophy, Sparkles } from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import LottieLoader from '../components/LottieLoader';
import LottieUrlRenderer from '../components/LottieUrlRenderer';

// Fallback mock data (shown when API is unavailable)
const MOCK = [
  { _id: '1', title: 'Python Tutoring — Assignments & Debugging Help', seller: { name: 'Alex M.', department: "Computer Science '25" }, rating: 4.9, reviewCount: 28, price: 499, category: 'Tech & Coding', avatarBg: '#635BFF', initials: 'AM' },
  { _id: '2', title: 'Logo Design & Brand Identity for Student Clubs',   seller: { name: 'Sarah T.', department: "Fine Arts '26" },          rating: 5.0, reviewCount: 17, price: 399, category: 'Art & Design',   avatarBg: '#FF6B9D', initials: 'ST' },
  { _id: '3', title: 'Calculus 2 & Linear Algebra Study Sessions',       seller: { name: 'David K.', department: "Mathematics '25" },        rating: 4.8, reviewCount: 34, price: 449, category: 'Study Helper',   avatarBg: '#00D4AA', initials: 'DK' },
  { _id: '4', title: 'React & Node.js Web App Development',              seller: { name: 'Priya R.', department: "Computer Science '24" },   rating: 4.7, reviewCount: 12, price: 2999, category: 'Tech & Coding', avatarBg: '#635BFF', initials: 'PR' },
  { _id: '5', title: 'Homemade Paneer Paratha & Campus Tiffin',           seller: { name: 'James L.', department: "Home Science '25" },     rating: 4.9, reviewCount: 21, price: 60, category: 'Food Friendship',  avatarBg: '#FF6348', initials: 'JL' },
  { _id: '6', title: 'Portraits & Campus Event Shoots',             seller: { name: 'Meera S.', department: "Fine Arts '26" },         rating: 4.8, reviewCount: 9,  price: 999, category: 'Photography', avatarBg: '#00B2FF', initials: 'MS' },
];

// Category config — icon only (no text in pills)
const CATS = ['All', 'SendiYou', 'Tech & Coding', 'Art & Design', 'Study Helper', 'Food Friendship', 'Photography', 'Playground', 'Other Talents'];
const catIcon = {
  'All':            <LayoutGrid className="w-5 h-5" />,
  'SendiYou':       <Heart className="w-5 h-5" />,
  'Tech & Coding':  <Code className="w-5 h-5" />,
  'Art & Design':   <Palette className="w-5 h-5" />,
  'Study Helper':   <BookOpen className="w-5 h-5" />,
  'Food Friendship':<Coffee className="w-5 h-5" />,
  'Photography':    <Camera className="w-5 h-5" />,
  'Playground':     <Trophy className="w-5 h-5" />,
  'Other Talents':  <Sparkles className="w-5 h-5" />,
};
const catBg = {
  'SendiYou':        'linear-gradient(135deg,#FFF0F6,#FFE0ED)',
  'Tech & Coding':   'linear-gradient(135deg,#EEF0FF,#DDE0FF)',
  'Art & Design':    'linear-gradient(135deg,#FFF0F6,#FFE0ED)',
  'Study Helper':    'linear-gradient(135deg,#E8FFF8,#C8FFF0)',
  'Food Friendship': 'linear-gradient(135deg,#FFF5F0,#FFE4D6)',
  'Photography':     'linear-gradient(135deg,#EAF8FF,#CBEFFF)',
  'Playground':      'linear-gradient(135deg,#FEF3C7,#FDE68A)',
  'Other Talents':   'linear-gradient(135deg,#F8F0FF,#EEDDFF)',
};
const catColor = {
  'SendiYou': '#EC4899', 'Tech & Coding': '#635BFF', 'Art & Design': '#FF6B9D', 'Study Helper': '#00D4AA',
  'Food Friendship': '#FF6348', 'Photography': '#00B2FF', 'Playground': '#F59E0B', 'Other Talents': '#A855F7',
};

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

// ── In-Grid Social Banners ─────────────────────────────────────
const SOCIAL_BANNERS = [
  { url: '/social/whatsapp.png', link: 'https://whatsapp.com/channel/0029Va4dI6XKmCPJ1lc5Pa0L', alt: 'Cosen WhatsApp Channel' },
  { url: '/social/instagram.png', link: 'https://www.instagram.com/cosen.hub?igsh=YmpiOTh4aWlxMjg3', alt: 'Cosen Instagram Page' }
];

// ── Editorial Campus Spotlight Fallbacks (when no custom banner is uploaded) ──
const FALLBACK_BANNERS = [
  {
    eyebrow: 'Verified Campus Marketplace',
    title: 'Hire talented classmates & seniors in minutes.',
    subtitle: 'From Python debugging and club logos to exam prep — every payment stays safe in Razorpay Escrow until delivery.',
    ctaLabel: 'Explore Study & Tech',
    ctaCategory: 'Tech & Coding',
    accent: '#10B981',
    bg: 'radial-gradient(circle at 85% 20%, rgba(16, 185, 129, 0.22) 0%, transparent 50%), radial-gradient(circle at 15% 85%, rgba(79, 70, 229, 0.20) 0%, transparent 55%), #090D16',
  },
  {
    eyebrow: 'Food Friendship · Starting ₹10',
    title: 'Craving homemade food right on campus?',
    subtitle: 'Order fresh parathas, snacks, and home-cooked tiffins prepared by verified fellow students.',
    ctaLabel: 'Browse Campus Food',
    ctaCategory: 'Food Friendship',
    accent: '#F59E0B',
    bg: 'radial-gradient(circle at 82% 25%, rgba(245, 158, 11, 0.22) 0%, transparent 52%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.14) 0%, transparent 55%), #090D16',
  },
  {
    eyebrow: 'SendiYou & Playground 1v1',
    title: 'Connect incognito or compete in campus matches.',
    subtitle: 'Chat 100% anonymously on SendiYou until mutual reveal, or join competitive 1v1 Playground pools.',
    ctaLabel: 'Open SendiYou',
    ctaCategory: 'SendiYou',
    accent: '#818CF8',
    bg: 'radial-gradient(circle at 80% 20%, rgba(129, 140, 248, 0.25) 0%, transparent 52%), radial-gradient(circle at 18% 85%, rgba(236, 72, 153, 0.18) 0%, transparent 55%), #090D16',
  },
];

const QUICK_SEARCH_TAGS = ['Python', 'Logo Design', 'Tiffin', 'Calculus', 'Photography'];

export default function Browse() {
  const { user } = useAuthStore();
  const canPostService =
    user?.role === 'admin' ||
    ((user?.role === 'both' || user?.role === 'seller') && user?.idCardStatus === 'approved');
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [services, setServices]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [total, setTotal]         = useState(0);
  const [searchVal, setSearchVal] = useState(searchParams.get('search') || '');
  const [search, setSearch]       = useState(searchParams.get('search') || '');
  const [category, setCategory]   = useState(searchParams.get('category') || 'All');
  const [sort, setSort]           = useState('rating');
  const [usingMock, setUsingMock] = useState(false);

  // ── Hero banner state ──────────────────────────────────────────
  const [banners, setBanners]           = useState([]);
  const [bannerIdx, setBannerIdx]       = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const touchStartX = useRef(null);

  const debounceTimer = useRef(null);

  // ── Load banners from API ──────────────────────────────────────
  useEffect(() => {
    api.get('/banners').then(r => {
      if (r.data?.banners?.length) {
        setBanners(r.data.banners);
        setBannerIdx(0);
      }
    }).catch(() => {});
  }, []);

  // ── Auto-advance banner smoothly every 5.5s (pauses on hover) ──
  const slides = banners.length > 0 ? banners : FALLBACK_BANNERS;
  const totalSlides = slides.length;

  const goToSlide = useCallback((idx) => {
    setBannerIdx(((idx % totalSlides) + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || bannerPaused) return undefined;
    const timer = setInterval(() => {
      setBannerIdx(prev => (prev + 1) % totalSlides);
    }, 5500);
    return () => clearInterval(timer);
  }, [totalSlides, bannerPaused]);

  const prevSlide = () => goToSlide(bannerIdx - 1);
  const nextSlide = () => goToSlide(bannerIdx + 1);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  // ── Core fetch ──────────────────────────────────────────────────
  const fetchServices = useCallback(async (searchTerm, cat, sortVal) => {
    setLoading(true);
    setUsingMock(false);
    try {
      const params = { sort: sortVal, limit: 12 };
      if (cat !== 'All') params.category = cat;
      if (searchTerm?.trim()) params.search = searchTerm.trim();

      const { data } = await api.get('/services', { params });

      if (data.success && data.services?.length > 0) {
        setServices(data.services);
        setTotal(data.total);
      } else if (data.success && data.services?.length === 0) {
        setServices([]);
        setTotal(0);
      } else {
        throw new Error('No data');
      }
    } catch {
      const filtered = MOCK.filter(s =>
        (cat === 'All' || s.category === cat) &&
        (!searchTerm?.trim() || s.title.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setServices(filtered);
      setTotal(filtered.length);
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Debounce searchVal -> search ─────────────────────────────
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (searchVal.trim() !== search) setSearch(searchVal.trim());
    }, 420);
    return () => clearTimeout(debounceTimer.current);
  }, [searchVal, search]);

  // ── Sync URL params ─────────────────────────────────────────────
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCategory = searchParams.get('category') || 'All';
    if (urlSearch !== search) { setSearch(urlSearch); setSearchVal(urlSearch); }
    if (urlCategory !== category) setCategory(urlCategory);
  }, [searchParams]);

  useEffect(() => {
    const newParams = {};
    if (search.trim()) newParams.search = search.trim();
    if (category !== 'All') newParams.category = category;
    const urlSearch = searchParams.get('search') || '';
    const urlCategory = searchParams.get('category') || 'All';
    if (urlSearch !== search || urlCategory !== category) {
      setSearchParams(newParams, { replace: true });
    }
    fetchServices(search, category, sort);
  }, [search, category, sort, fetchServices]);

  const handleCategoryChange = (cat) => setCategory(cat);
  const clearSearch = () => { setSearchVal(''); setSearch(''); };

  const getInitials = (s) => {
    if (s.initials) return s.initials;
    return s.seller?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
  };
  const getBg = (s) => s.avatarBg || catColor[s.category] || '#635BFF';

  const hasUploadedBanners = banners.length > 0;

  return (
    <div
      className="min-h-screen pt-16"
      style={{
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* ── Editorial Search & Framed Hero Banner Showcase ────────── */}
      <section style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E5E7EB' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-5">

          {/* Pill Search Bar + Quick Discovery Chips */}
          <div className="flex flex-col md:flex-row md:items-center gap-3 mb-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchVal.trim());
                fetchServices(searchVal.trim(), category, sort);
              }}
              className="relative flex-1 max-w-2xl"
            >
              {loading && search ? (
                <Loader
                  className="animate-spin"
                  style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: 17, height: 17, color: '#111827' }}
                />
              ) : (
                <Search
                  style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: 17, height: 17, color: '#6B7280', pointerEvents: 'none' }}
                />
              )}
              <input
                id="browse-search"
                type="text"
                placeholder="Search tutoring, coding, club design, homemade tiffin…"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                style={{
                  width: '100%',
                  height: '46px',
                  paddingLeft: '44px',
                  paddingRight: searchVal ? '118px' : '92px',
                  borderRadius: '999px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FAFAFA',
                  color: '#111827',
                  fontFamily: FONT_STACK,
                  fontSize: '14.5px',
                  outline: 'none',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                  e.currentTarget.style.borderColor = '#111827';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(17,24,39,0.06)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.backgroundColor = '#FAFAFA';
                  e.currentTarget.style.borderColor = '#D1D5DB';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              />
              {searchVal && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: '90px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: '#E5E7EB',
                    color: '#374151',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X style={{ width: 13, height: 13 }} />
                </button>
              )}
              <button
                type="submit"
                style={{
                  position: 'absolute',
                  right: '5px',
                  top: '5px',
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor: '#111827',
                  color: '#FFFFFF',
                  fontFamily: FONT_STACK,
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Search
              </button>
            </form>

            {/* Zero-Typing Quick Tags (Google Search Psychology) */}
            <div className="hidden lg:flex items-center gap-1.5 flex-wrap">
              <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500, marginRight: '2px' }}>
                Popular:
              </span>
              {QUICK_SEARCH_TAGS.map((tag) => {
                const isTagActive = search.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      if (isTagActive) {
                        clearSearch();
                      } else {
                        setSearchVal(tag);
                        setSearch(tag);
                      }
                    }}
                    style={{
                      fontFamily: FONT_STACK,
                      fontSize: '12px',
                      fontWeight: 500,
                      padding: '5px 11px',
                      borderRadius: '999px',
                      border: isTagActive ? '1px solid #111827' : '1px solid #E5E7EB',
                      backgroundColor: isTagActive ? '#111827' : '#FFFFFF',
                      color: isTagActive ? '#FFFFFF' : '#4B5563',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Framed Rounded Hero Banner Carousel (Zero Black Blink) ── */}
          <div
            className="group relative w-full overflow-hidden select-none"
            onMouseEnter={() => setBannerPaused(true)}
            onMouseLeave={() => setBannerPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{
              borderRadius: '22px',
              backgroundColor: '#090D16',
              border: '1px solid rgba(17, 24, 39, 0.08)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04), 0 20px 44px -16px rgba(17,24,39,0.14)',
              ...(hasUploadedBanners
                ? { aspectRatio: '3780 / 1819', maxHeight: '440px', minHeight: '176px' }
                : { minHeight: '236px' }),
            }}
          >
            {/* GPU-Accelerated Horizontal Slide Track */}
            <div
              style={{
                display: 'flex',
                width: '100%',
                height: hasUploadedBanners ? '100%' : 'auto',
                transform: `translate3d(-${bannerIdx * 100}%, 0, 0)`,
                transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {slides.map((slide, i) => (
                <div
                  key={slide.id || i}
                  style={{
                    minWidth: '100%',
                    width: '100%',
                    height: hasUploadedBanners ? '100%' : 'auto',
                    position: 'relative',
                    flexShrink: 0,
                  }}
                >
                  {slide.url ? (
                    <>
                      <img
                        src={slide.url}
                        alt={slide.label || 'Campus spotlight'}
                        className="w-full h-full object-cover block"
                        draggable={false}
                      />
                      {/* Subtle bottom vignette so controls & caption stay readable */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg, rgba(9,13,22,0) 62%, rgba(9,13,22,0.48) 100%)',
                          pointerEvents: 'none',
                        }}
                      />
                      {slide.label && (
                        <div
                          style={{
                            position: 'absolute',
                            left: '20px',
                            bottom: '18px',
                            padding: '6px 14px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(9, 13, 22, 0.62)',
                            backdropFilter: 'blur(12px)',
                            border: '1px solid rgba(255,255,255,0.16)',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            maxWidth: 'calc(100% - 140px)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {slide.label}
                        </div>
                      )}
                    </>
                  ) : (
                    /* Rich Editorial Spotlight Slide when no admin image is uploaded */
                    <div
                      style={{
                        background: slide.bg,
                        minHeight: '236px',
                        padding: 'clamp(24px, 4vw, 40px) clamp(22px, 4.5vw, 48px)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        position: 'relative',
                      }}
                    >
                      <div style={{ maxWidth: '620px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 12px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(255,255,255,0.14)',
                            color: '#FFFFFF',
                            fontSize: '12px',
                            fontWeight: 600,
                            marginBottom: '14px',
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              backgroundColor: slide.accent,
                            }}
                          />
                          {slide.eyebrow}
                        </span>

                        <h2
                          style={{
                            fontFamily: FONT_STACK,
                            fontSize: 'clamp(1.35rem, 2.8vw, 2.1rem)',
                            fontWeight: 700,
                            color: '#FFFFFF',
                            letterSpacing: '-0.03em',
                            lineHeight: 1.15,
                            margin: '0 0 10px 0',
                          }}
                        >
                          {slide.title}
                        </h2>

                        <p
                          style={{
                            fontFamily: FONT_STACK,
                            fontSize: 'clamp(0.85rem, 1.4vw, 0.95rem)',
                            color: 'rgba(255,255,255,0.72)',
                            lineHeight: 1.55,
                            margin: '0 0 20px 0',
                            maxWidth: '540px',
                          }}
                        >
                          {slide.subtitle}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleCategoryChange(slide.ctaCategory)}
                          style={{
                            fontFamily: FONT_STACK,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            height: '38px',
                            padding: '0 18px',
                            borderRadius: '999px',
                            border: 'none',
                            backgroundColor: '#FFFFFF',
                            color: '#111827',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {slide.ctaLabel} <ChevronRight style={{ width: 15, height: 15 }} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Slide Counter Pill (Top-Right) */}
            {totalSlides > 1 && (
              <div
                style={{
                  position: 'absolute',
                  top: '14px',
                  right: '14px',
                  zIndex: 10,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(9, 13, 22, 0.52)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  color: 'rgba(255,255,255,0.92)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {bannerIdx + 1} / {totalSlides}
              </div>
            )}

            {/* Glass Prev / Next Controls (Subtle on desktop hover, clean tap targets) */}
            {totalSlides > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous banner"
                  className="opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 10,
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.22)',
                    backgroundColor: 'rgba(9, 13, 22, 0.48)',
                    backdropFilter: 'blur(10px)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronLeft style={{ width: 18, height: 18 }} />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next banner"
                  className="opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 10,
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.22)',
                    backgroundColor: 'rgba(9, 13, 22, 0.48)',
                    backdropFilter: 'blur(10px)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronRight style={{ width: 18, height: 18 }} />
                </button>
              </>
            )}

            {/* Story-Style Progress Pill Indicators (Bottom-Right) */}
            {totalSlides > 1 && (
              <div
                style={{
                  position: 'absolute',
                  right: '18px',
                  bottom: '16px',
                  zIndex: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(9, 13, 22, 0.45)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                {slides.map((_, i) => {
                  const isActive = i === bannerIdx;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Go to slide ${i + 1}`}
                      onClick={() => goToSlide(i)}
                      style={{
                        width: isActive ? '24px' : '7px',
                        height: '7px',
                        borderRadius: '999px',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        backgroundColor: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.38)',
                        transition: 'all 0.25s ease',
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Labeled Category Filter Strip (Clean Horizontal Scroll) ── */}
          <div
            className="flex items-center gap-2 overflow-x-auto pt-4 pb-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {CATS.map((cat) => {
              const isSelected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  id={`browse-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => handleCategoryChange(cat)}
                  style={{
                    fontFamily: FONT_STACK,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '8px 15px',
                    borderRadius: '999px',
                    fontSize: '13px',
                    fontWeight: isSelected ? 600 : 500,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    border: isSelected ? '1.5px solid #111827' : '1px solid #E5E7EB',
                    backgroundColor: isSelected ? '#111827' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#374151',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  <span style={{ display: 'inline-flex', transform: 'scale(0.82)' }}>
                    {catIcon[cat]}
                  </span>
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Results ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <p style={{ fontSize: '14px', color: '#6B7280', margin: 0 }}>
            {loading
              ? 'Searching campus listings…'
              : <>
                  <span style={{ fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>{total}</span>{' '}
                  service{total !== 1 ? 's' : ''} available
                  {usingMock && <span style={{ marginLeft: '8px', fontSize: '12px', color: '#D97706', fontWeight: 500 }}>(demo preview)</span>}
                  {category !== 'All' && (
                    <span
                      style={{
                        marginLeft: '10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '2px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        color: '#111827',
                      }}
                    >
                      {category}
                    </span>
                  )}
                </>
            }
          </p>
          <select
            id="browse-sort"
            value={sort}
            onChange={e => setSort(e.target.value)}
            style={{
              fontFamily: FONT_STACK,
              height: '38px',
              padding: '0 14px',
              borderRadius: '999px',
              border: '1px solid #D1D5DB',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="rating">Top Rated First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="-createdAt">Newest First</option>
          </select>
        </div>

        {/* Active search indicator */}
        {search.trim() && !loading && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-sm text-stripe-muted">
              Results for&nbsp;
              <span className="font-semibold text-stripe-slate">"{search}"</span>
            </span>
            <button onClick={clearSearch} className="text-xs text-stripe-purple font-semibold hover:underline">
              Clear
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white overflow-hidden" style={{ border: '1px solid #E6EBF1' }}>
                <div className="skeleton-pulse w-full rounded-none" style={{ aspectRatio: '4/3' }} />
                <div className="p-4">
                  <div className="flex gap-2 mb-3">
                    <div className="skeleton-pulse h-4 w-24" />
                  </div>
                  <div className="skeleton-pulse h-4 w-full mb-2" />
                  <div className="skeleton-pulse h-4 w-3/4 mb-4" />
                  <div className="flex justify-between items-center pt-3" style={{ borderTop: '1px solid #F0F4F8' }}>
                    <div className="skeleton-pulse h-4 w-16" />
                    <div className="skeleton-pulse h-7 w-20 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-stripe-bg flex items-center justify-center mx-auto mb-5">
              <Search className="h-8 w-8 text-stripe-muted" />
            </div>
            <p className="text-stripe-slate font-bold text-xl mb-2">No services found</p>
            <p className="text-stripe-muted text-sm mb-6 max-w-xs mx-auto">
              {search
                ? `No results for "${search}". Try a different keyword or browse by category.`
                : 'No services in this category yet. Be the first to post!'}
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              {search && (
                <button onClick={clearSearch} className="btn-outline">
                  Clear search
                </button>
              )}
              {canPostService ? (
                <Link to="/services/new" className="btn-primary">
                  Post a Service
                </Link>
              ) : (
                <Link to="/seller-verification" className="btn-primary">
                  Become a Verified Seller
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s, index) => {
              const hasCover = !!s.coverImageUrl;
              const hasAvatar = !!s.seller?.avatar?.url;
              const initials = getInitials(s);
              const bg = getBg(s);

              const isSocialBannerPosition = (index + 1) % 5 === 0;
              const bannerIndex = Math.floor((index + 1) / 5 - 1) % SOCIAL_BANNERS.length;

              return (
              <Fragment key={s._id}>
              <Link
                to={`/services/${s._id}`}
                id={`service-card-${s._id}`}
                className="group block rounded-2xl bg-white overflow-hidden transition-all duration-300 hover:-translate-y-1"
                style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)'}
              >
                {/* Image area */}
                <div className="p-3 pb-0">
                  <div className="relative rounded-xl overflow-hidden" style={{ aspectRatio: '4/3' }}>
                    {s.category === 'SendiYou' && s.identityHidden ? (
                      hasCover && s.coverImageUrl.endsWith('.json') ? (
                        <div className="w-full h-full flex items-center justify-center bg-slate-50/50 transition-transform duration-500 group-hover:scale-105 p-6">
                          <LottieUrlRenderer url={s.coverImageUrl} className="w-full h-full" />
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-pink-400/20 to-rose-400/30">
                          <div className="w-16 h-16 rounded-3xl bg-pink-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20 animate-pulse">
                            <Heart className="h-8 w-8 fill-white" />
                          </div>
                          <span className="text-[10px] uppercase font-bold text-pink-700 tracking-wider">Incognito Match</span>
                        </div>
                      )
                    ) : hasCover ? (
                      s.coverImageUrl.endsWith('.json') ? (
                        <div className="w-full h-full flex items-center justify-center bg-slate-50/50 transition-transform duration-500 group-hover:scale-105 p-6">
                          <LottieUrlRenderer url={s.coverImageUrl} className="w-full h-full" />
                        </div>
                      ) : (
                        <img src={s.coverImageUrl} alt={s.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      )
                    ) : hasAvatar ? (
                      <img src={s.seller.avatar.url} alt={s.seller.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{ background: catBg[s.category] || 'linear-gradient(135deg,#EEF0FF,#DDE0FF)' }}>
                        <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg" style={{ background: bg }}>
                          {initials}
                        </div>
                      </div>
                    )}
                    {/* Category badge */}
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm"
                      style={{ background: 'rgba(255,255,255,0.85)', color: catColor[s.category] || '#635BFF' }}>
                      {s.category}
                    </span>
                  </div>
                </div>

                {/* Card body */}
                <div className="px-4 pt-4 pb-4">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <h3 className="font-bold text-stripe-slate text-[15px] truncate flex items-center gap-1">
                      {s.category === 'SendiYou' && s.identityHidden ? (
                        <span className="text-pink-600 flex items-center gap-1">
                          <EyeOff className="h-3.5 w-3.5 shrink-0" /> {s.displayName || 'Anonymous'}
                        </span>
                      ) : (
                        s.seller?.name || 'Student'
                      )}
                    </h3>
                    {!(s.category === 'SendiYou' && s.identityHidden) && (
                      <BadgeCheck className="h-4.5 w-4.5 shrink-0" style={{ color: '#22c55e' }} />
                    )}
                  </div>

                  {s.category === 'Playground' && (
                    <div className="mb-2.5">
                      {(s.description && s.description.match(/🏟️ \*\*Campus Ground Booked:\*\* Yes/i)) ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                          🏟️ Campus Ground Booked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-50/50 px-2.5 py-1 rounded-md border border-slate-200">
                          🏟️ Booking Pending
                        </span>
                      )}
                    </div>
                  )}

                  {s.category === 'SendiYou' && (
                    <div className="mb-2.5 flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-pink-700 bg-pink-50 px-2 py-0.5 rounded border border-pink-200">
                        💌 Preferred: {s.preferredGender || 'Any'}
                      </span>
                      {s.identityHidden ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 bg-slate-50/50 px-2 py-0.5 rounded border border-slate-200">
                          🔒 Incognito
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          🔓 Public
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-sm text-stripe-muted leading-snug line-clamp-2 mb-4" style={{ minHeight: '2.5rem' }}>
                    {s.title}
                  </p>

                  <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid #F0F4F8' }}>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-xs text-stripe-muted">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-stripe-slate">
                          {s.reviewCount > 0 && Number(s.rating) > 0 ? Number(s.rating).toFixed(1) : 'New'}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-xs text-stripe-muted">
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {s.reviewCount || 0}
                      </span>
                    </div>
                    {s.category === 'SendiYou' ? (
                      <span className="text-[11px] font-bold px-3 py-1.5 rounded-full text-white transition-colors animate-pulse"
                        style={{ background: 'linear-gradient(135deg, #EC4899, #F43F5E)' }}>
                        Connect →
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-full transition-colors"
                        style={{ background: '#F6F9FC', color: '#0A2540' }}>
                        ₹{s.price?.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
              
              {isSocialBannerPosition && (
                <a 
                  href={SOCIAL_BANNERS[bannerIndex].link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="col-span-1 sm:col-span-2 lg:col-span-3 block rounded-2xl overflow-hidden hover:opacity-90 transition-opacity"
                >
                   <img src={SOCIAL_BANNERS[bannerIndex].url} alt={SOCIAL_BANNERS[bannerIndex].alt} className="w-full h-auto object-cover" />
                </a>
              )}
              </Fragment>
            );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
