import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen, Code, Palette, UtensilsCrossed, Music,
  Plus, X, ChevronRight, ChevronLeft, Loader, CheckCircle, CheckCircle2, AlertCircle,
  Clock, Tag, FileText, Zap, LogIn, Camera, ImageIcon, Trophy, Heart,
  Eye, EyeOff, Trash2, AlertTriangle, ShieldCheck, Sparkles, Upload, RefreshCw, BadgeCheck,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../lib/api';
import LottieUrlRenderer from '../components/LottieUrlRenderer';

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const SENDIYOU_LOTTIES = [
  '/sendiyou_lottie/108f4fb6-1181-11ee-b065-4fd3e1c5a442.json',
  '/sendiyou_lottie/3b769c46-d4b5-11ee-9229-afbfa1f82773.json',
  '/sendiyou_lottie/5a40df34-117d-11ee-a1af-5fe2367006a3.json',
  '/sendiyou_lottie/9b7c7972-1187-11ee-96bf-af3ccc7d6968.json',
  '/sendiyou_lottie/a09ad288-1177-11ee-be96-53b4df923e7f.json',
  '/sendiyou_lottie/bf8f2232-1179-11ee-8f33-db8fe91f3c3c.json',
  '/sendiyou_lottie/c635fef8-d248-11ef-8418-db17c1b97f7f.json',
  '/sendiyou_lottie/ca9bbdae-1186-11ee-b5ca-b3d847f28449.json',
  '/sendiyou_lottie/cc26d92c-116a-11ee-9b51-1fe8e93a38e8.json',
];

const CATEGORIES = [
  { value: 'Study Helper',    label: 'Study Helper',    shortDesc: 'Tutoring, notes & academic help', icon: BookOpen },
  { value: 'Tech & Coding',   label: 'Tech & Coding',   shortDesc: 'Web, apps, Python & debugging',   icon: Code },
  { value: 'Art & Design',    label: 'Art & Design',    shortDesc: 'Posters, slides, UI & resumes',   icon: Palette },
  { value: 'Food Friendship', label: 'Food Friendship', shortDesc: 'Homemade meals, snacks & tiffin', icon: UtensilsCrossed },
  { value: 'Photography',     label: 'Photography',     shortDesc: 'Portraits, events & shoots',      icon: Camera },
  { value: 'Playground',      label: 'Playground',      shortDesc: 'Sports & gaming team matches',    icon: Trophy },
  { value: 'Other Talents',   label: 'Other Talents',   shortDesc: 'Music, editing, fitness & more',  icon: Music },
  { value: 'SendiYou',        label: 'SendiYou',        shortDesc: 'Campus peer & group connections', icon: Heart, isSocial: true },
];

const STUDY_SUBTYPES = [
  { value: 'Assignment Help', desc: 'Problem solving, formatting & guidance' },
  { value: 'Tutorial Help',   desc: '1-on-1 concept walkthroughs & exam prep' },
  { value: 'Manual Help',     desc: 'Lab records, practicals & documentation' },
  { value: 'Custom Help',     desc: 'Tailored subject or project assistance' },
];

const ART_DESIGN_SUBTYPES = [
  { value: 'Poster & Banner',   emoji: '🎨', title: 'Poster & Banner Help',          desc: 'Event posters, promotional banners, flyers' },
  { value: 'Presentation Help', emoji: '📊', title: 'Presentation Help',             desc: 'PowerPoint, Canva, Google Slides design' },
  { value: 'Resume Help',       emoji: '📄', title: 'Resume & CV Design',            desc: 'Clean, ATS-friendly resume layouts' },
  { value: 'Instagram Post',    emoji: '📸', title: 'Instagram Posts & Covers',      desc: 'Feed posts, carousel slides, reel covers' },
  { value: 'YouTube Thumbnail', emoji: '▶️', title: 'YouTube Thumbnails',            desc: 'High-CTR video thumbnails (1280×720)' },
  { value: 'Website UI',        emoji: '🖥️', title: 'Website & App UI',              desc: 'Figma mockups, wireframes, landing pages' },
  { value: 'Custom Service',    emoji: '✨', title: 'Custom Design Service',         desc: 'Describe your unique creative offering' },
];

const ART_DESC_TEMPLATES = {
  'Poster & Banner': 'I design eye-catching posters and banners for events, promotions, and personal use. Using professional tools like Canva, Photoshop, or Figma, I will create a high-resolution design tailored to your needs. I provide up to 2 revisions and deliver in PNG/PDF format.',
  'Presentation Help': "I will design a professional and visually engaging presentation for you. Whether it's a college project, pitch deck, or business presentation, I will ensure your slides look polished and communicate your ideas clearly. Delivered as PowerPoint or PDF.",
  'Resume Help': 'I will create a modern, ATS-friendly resume design that stands out to recruiters. Clean layout, professional typography, and tailored to your field. Delivered as PDF and editable format.',
  'Instagram Post': 'I design scroll-stopping Instagram content — feed posts, carousel slides, story templates, and reel covers. Consistent with your brand aesthetic. Delivered as high-res PNG files, ready to post.',
  'YouTube Thumbnail': 'I create bold, click-worthy YouTube thumbnails that increase your video CTR. Bright colors, readable text, and compelling visuals that match your channel brand. Delivered in 1280x720 PNG.',
  'Website UI': 'I design clean and modern website UI/UX mockups using Figma or Adobe XD. From landing pages to full app designs, I create responsive layouts with attention to usability and aesthetics.',
  'Custom Service': '',
};

const FOOD_SUBTYPES = [
  { value: 'Veg',     title: 'Vegetarian',       desc: 'Pure veg home-cooked meals & snacks', dot: '#059669' },
  { value: 'Non-Veg', title: 'Non-Vegetarian',   desc: 'Chicken, egg, fish & meat dishes',    dot: '#DC2626' },
  { value: 'Both',    title: 'Veg + Non-Veg',    desc: 'Mixed menu with both options',        dot: '#D97706' },
];

const PHOTOGRAPHY_SUBTYPES = [
  { value: 'DSLR Cameras',       title: 'DSLR Camera',       desc: 'Portraits & campus events' },
  { value: 'Mirrorless Cameras', title: 'Mirrorless',        desc: 'High-res photo & cinema video' },
  { value: 'Action Cameras',     title: 'Action Camera',     desc: 'Sports, POV & outdoor clips' },
  { value: 'Point & Shoot',      title: 'Point & Shoot',     desc: 'Compact digital aesthetic' },
  { value: 'Instant Cameras',    title: 'Instant / Polaroid', desc: 'Physical instant prints' },
];

const DELIVERY_OPTIONS = [1, 2, 3, 5, 7, 10, 14, 21, 30];

const SUGGESTED_TAGS_BY_CAT = {
  'Study Helper':    ['tutoring', 'exam-prep', 'assignment', 'calculus', 'notes', 'lab-manual'],
  'Tech & Coding':   ['react', 'python', 'javascript', 'web-dev', 'bug-fix', 'fullstack'],
  'Art & Design':    ['figma', 'canva', 'poster', 'presentation', 'resume', 'thumbnail'],
  'Food Friendship': ['homemade', 'fresh', 'tiffin', 'snacks', 'hygienic', 'campus-delivery'],
  'Photography':     ['portraits', 'graduation', 'events', 'reels', 'lightroom', 'candid'],
  'Playground':      ['cricket', 'football', 'valorant', 'bgmi', '5v5', 'friendly-match'],
  'SendiYou':        ['study-buddy', 'coffee-chat', 'hackathon-team', 'music-jam', 'campus'],
  'Other Talents':   ['video-editing', 'guitar', 'voiceover', 'fitness', 'translation', 'crafts'],
};

/* ── Reusable Studio Section Shell ─────────────────────────── */
function StudioSection({ stepNum, title, subtitle, badge, children, accentBorder }) {
  return (
    <section
      style={{
        backgroundColor: '#FFFFFF',
        border: `1px solid ${accentBorder || '#E5E7EB'}`,
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.025)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '18px',
          paddingBottom: '14px',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <span
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '8px',
              backgroundColor: '#F3F4F6',
              border: '1px solid #E5E7EB',
              color: '#111827',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '1px',
            }}
          >
            {stepNum}
          </span>
          <div>
            <h2
              style={{
                fontFamily: FONT_STACK,
                fontSize: '16px',
                fontWeight: 600,
                color: '#111827',
                letterSpacing: '-0.015em',
                margin: 0,
                lineHeight: 1.35,
              }}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                style={{
                  fontFamily: FONT_STACK,
                  fontSize: '13px',
                  color: '#6B7280',
                  margin: '3px 0 0',
                  lineHeight: 1.45,
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {badge && (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: '999px',
              backgroundColor: '#F3F4F6',
              color: '#4B5563',
              border: '1px solid #E5E7EB',
              whiteSpace: 'nowrap',
            }}
          >
            {badge}
          </span>
        )}
      </div>

      {children}
    </section>
  );
}

const inputBaseStyle = (hasError = false) => ({
  fontFamily: FONT_STACK,
  width: '100%',
  height: '44px',
  padding: '0 14px',
  fontSize: '14px',
  fontWeight: 400,
  color: '#111827',
  backgroundColor: '#FFFFFF',
  border: `1px solid ${hasError ? '#DC2626' : '#D1D5DB'}`,
  borderRadius: '10px',
  outline: 'none',
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
});

export default function PostService() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit'); // null if creating, service id if editing
  const coverInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    subCategory: '',
    isNegotiable: false,
    price: '',
    deliveryDays: '',
    tags: [],
    coverImageUrl: '',
    portfolioImages: [],
    cameraModel: '',
    gameName: '',
    location: '',
    bookedCampus: 'no',
    playerCount: '',
    // SendiYou fields
    displayName: '',
    preferredGender: 'Any',
    identityHidden: false,
    groupSize: 1,
    connectionType: 'individual',
  });

  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [showRoleUpgradeModal, setShowRoleUpgradeModal] = useState(false);
  const [upgradingRole, setUpgradingRole] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingEditService, setDeletingEditService] = useState(false);

  // ── Load existing service for editing ──────────────
  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const { data } = await api.get(`/services/${editId}`);
        const s = data.service;
        let desc = s.description || '';
        let camModel = '';
        const match = desc.match(/\n\n📷 \*\*Camera Model:\*\* (.*)$/);
        if (match) {
          camModel = match[1];
          desc = desc.replace(/\n\n📷 \*\*Camera Model:\*\* (.*)$/, '');
        }

        let gameName = '';
        let locationVal = '';
        let bookedCampusVal = 'no';
        let playerCountVal = '';

        if (s.category === 'Playground') {
          const gameMatch = desc.match(/\n🎮 \*\*Game Name:\*\* (.*)/);
          const bookedMatch = desc.match(/\n🏟️ \*\*Campus Ground Booked:\*\* (Yes|No|yes|no)/i);
          const locMatch = desc.match(/\n📍 \*\*Location:\*\* (.*)/);
          const countMatch = desc.match(/\n👥 \*\*Team Size:\*\* (\d+) members/);

          if (gameMatch) gameName = gameMatch[1];
          if (bookedMatch) bookedCampusVal = bookedMatch[1].toLowerCase();
          if (locMatch) locationVal = locMatch[1];
          if (countMatch) playerCountVal = countMatch[1];

          desc = desc
            .replace(/\n🎮 \*\*Game Name:\*\* .*/, '')
            .replace(/\n🏟️ \*\*Campus Ground Booked:\*\* .*/, '')
            .replace(/\n📍 \*\*Location:\*\* .*/, '')
            .replace(/\n👥 \*\*Team Size:\*\* .*/, '')
            .trim();
        }

        setForm({
          title: s.title || '',
          description: desc,
          category: s.category || '',
          subCategory: s.subCategory || '',
          isNegotiable: !!s.isNegotiable,
          price: s.price?.toString() || '',
          deliveryDays: s.deliveryDays?.toString() || '',
          tags: s.tags || [],
          coverImageUrl: s.images?.[0] || s.coverImageUrl || '',
          portfolioImages: s.portfolioImages || [],
          cameraModel: camModel,
          gameName,
          location: locationVal,
          bookedCampus: bookedCampusVal,
          playerCount: playerCountVal,
          displayName: s.displayName || '',
          preferredGender: s.preferredGender || 'Any',
          identityHidden: !!s.identityHidden,
          groupSize: s.groupSize || 1,
          connectionType: s.groupSize && s.groupSize > 1 ? 'group' : 'individual',
        });
      } catch {
        setApiError('Could not load service. Please go back and try again.');
      } finally {
        setLoadingEdit(false);
      }
    })();
  }, [editId]);

  // ── Sync fresh verification status on mount ────────
  useEffect(() => {
    if (!user) return;
    api
      .get('/users/me')
      .then((res) => {
        if (res.data?.user) setUser(res.data.user);
      })
      .catch(() => {});
  }, []);

  // ── Shared Gate Shell (Auth / Onboarding / Verification) ──
  const renderGateScreen = ({ iconBg, iconBorder, iconColor, icon, title, message, primaryTo, primaryLabel, secondaryTo, secondaryLabel }) => (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '88px 16px 48px',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '18px',
          padding: '36px 30px',
          maxWidth: '440px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 32px -12px rgba(0,0,0,0.05)',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: '14px',
            backgroundColor: iconBg || '#F3F4F6',
            border: `1px solid ${iconBorder || '#E5E7EB'}`,
            color: iconColor || '#111827',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          {icon}
        </div>

        <h2 style={{ fontSize: '21px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: '0 0 8px' }}>
          {title}
        </h2>

        <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: 1.55, margin: '0 0 24px' }}>
          {message}
        </p>

        <Link
          to={primaryTo}
          style={{
            height: '44px',
            borderRadius: '10px',
            backgroundColor: '#111827',
            color: '#FFFFFF',
            fontSize: '14.5px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            textDecoration: 'none',
          }}
        >
          {primaryLabel}
          <ChevronRight style={{ width: 16, height: 16 }} />
        </Link>

        {secondaryTo && (
          <Link
            to={secondaryTo}
            style={{
              display: 'block',
              marginTop: '14px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#6B7280',
              textDecoration: 'none',
            }}
          >
            {secondaryLabel}
          </Link>
        )}
      </div>
    </div>
  );

  // ── Auth Guard ─────────────────────────────────────
  if (!user) {
    return renderGateScreen({
      icon: <LogIn style={{ width: 24, height: 24 }} />,
      title: 'Sign in to post a service',
      message: 'Log in with your verified campus account to offer your skills and start earning on Cosen.',
      primaryTo: '/login',
      primaryLabel: 'Sign in',
      secondaryTo: '/signup',
      secondaryLabel: 'Create an account',
    });
  }

  // ── Onboarding Guard ───────────────────────────────
  if (!user.isOnboardingComplete) {
    return renderGateScreen({
      icon: <CheckCircle2 style={{ width: 24, height: 24 }} />,
      title: 'Complete your profile first',
      message: 'Finish your basic student profile onboarding before applying for seller verification.',
      primaryTo: '/onboarding',
      primaryLabel: 'Complete Profile',
      secondaryTo: '/dashboard',
      secondaryLabel: 'Back to Dashboard',
    });
  }

  // ── Strict Seller Verification Guard (Admin Approval Required) ──
  const isSellerVerified =
    user.role === 'admin' ||
    ((user.role === 'both' || user.role === 'seller') && user.idCardStatus === 'approved');

  if (!isSellerVerified) {
    const isPending = user.idCardStatus === 'pending' && Boolean(user.idCardImageUrl);
    const isRejected = user.idCardStatus === 'rejected';

    return renderGateScreen({
      iconBg: isPending ? '#FFFBEB' : isRejected ? '#FEF2F2' : '#F3F4F6',
      iconBorder: isPending ? '#FDE68A' : isRejected ? '#FECACA' : '#E5E7EB',
      iconColor: isPending ? '#D97706' : isRejected ? '#DC2626' : '#111827',
      icon: isPending ? <Clock style={{ width: 24, height: 24 }} /> : <AlertCircle style={{ width: 24, height: 24 }} />,
      title: isPending
        ? 'Seller Verification Pending'
        : isRejected
          ? 'Verification Update Required'
          : 'Seller Verification Required',
      message: isPending
        ? 'Admin is currently reviewing your student details and College ID card. Service posting will unlock automatically once approved.'
        : isRejected
          ? `Admin note: "${user.idCardRejectionReason || 'Please upload a clearer photo of your College ID card.'}"`
          : 'To keep Cosen safe for everyone, students must verify their details and College ID card with Admin before posting services.',
      primaryTo: '/seller-verification',
      primaryLabel: isPending ? 'View Verification Status' : isRejected ? 'Update & Re-submit ID' : 'Start Seller Verification',
      secondaryTo: '/dashboard',
      secondaryLabel: 'Back to Dashboard',
    });
  }

  // ── Validation ───────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.title.trim() || form.title.trim().length < 10)
      e.title = 'Title must be at least 10 characters.';
    if (!form.description.trim() || form.description.trim().length < 30)
      e.description = 'Description must be at least 30 characters.';
    if (!form.category)
      e.category = 'Please select a category.';

    if (form.category === 'SendiYou') {
      if (!form.displayName || !form.displayName.trim())
        e.displayName = 'Please enter a display name.';
      return e;
    }

    if (
      (form.category === 'Study Helper' ||
        form.category === 'Art & Design' ||
        form.category === 'Food Friendship' ||
        form.category === 'Photography') &&
      !form.subCategory
    )
      e.subCategory = 'Please select a specialization.';

    if (form.category === 'Photography' && (!form.cameraModel || !form.cameraModel.trim()))
      e.cameraModel = 'Please enter your camera model.';

    if (form.category === 'Playground') {
      if (!form.gameName || !form.gameName.trim()) e.gameName = 'Please enter the game or sport name.';
      if (!form.location || !form.location.trim()) e.location = 'Please enter the match location.';
      if (!form.playerCount || isNaN(form.playerCount) || Number(form.playerCount) <= 0)
        e.playerCount = 'Please enter team player count.';
    }

    const minPrice = form.category === 'Food Friendship' ? 10 : 50;
    if (!form.price || isNaN(form.price) || Number(form.price) < minPrice)
      e.price = `Price must be at least ₹${minPrice}.`;

    if (!form.deliveryDays && form.category !== 'Playground')
      e.deliveryDays = 'Please select a delivery time.';

    return e;
  };

  // ── Upload Helpers ─────────────────────────────────
  const uploadPortfolioImage = async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data.url;
  };

  const handleCoverFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setApiError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm((f) => ({ ...f, coverImageUrl: res.data.url }));
    } catch {
      setApiError('Failed to upload cover image. Please try again.');
    } finally {
      setUploadingCover(false);
      if (e.target) e.target.value = '';
    }
  };

  // ── Tag Helpers ────────────────────────────────────
  const addSpecificTag = (rawTag) => {
    const t = rawTag.trim().replace(/^#/, '').toLowerCase();
    if (t && !form.tags.includes(t) && form.tags.length < 8) {
      setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    }
  };

  const addTag = () => {
    addSpecificTag(tagInput);
    setTagInput('');
  };

  const removeTag = (t) => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }));

  const handleTagKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  // ── Submit Logic ───────────────────────────────────
  const submitForm = async () => {
    setSubmitting(true);
    try {
      let finalDescription = form.description.trim();
      if (form.category === 'Photography' && form.cameraModel) {
        finalDescription += `\n\n📷 **Camera Model:** ${form.cameraModel.trim()}`;
      } else if (form.category === 'Playground') {
        const campusStatus = form.bookedCampus === 'yes' ? 'Yes' : 'No';
        finalDescription += `\n\n🎮 **Game Name:** ${form.gameName.trim()}\n🏟️ **Campus Ground Booked:** ${campusStatus}\n📍 **Location:** ${form.location.trim()}\n👥 **Team Size:** ${Number(form.playerCount)} members`;
      }

      const payload = {
        title: form.title.trim(),
        description: finalDescription,
        category: form.category,
        subCategory: form.subCategory,
        isNegotiable: form.isNegotiable,
        price: form.category === 'SendiYou' ? 0 : Number(form.price),
        deliveryDays: form.category === 'SendiYou' || form.category === 'Playground' ? 7 : Number(form.deliveryDays),
        tags: form.tags,
        coverImageUrl: form.coverImageUrl,
        portfolioImages: form.portfolioImages,
        ...(form.category === 'SendiYou' && {
          displayName: form.displayName.trim(),
          preferredGender: form.preferredGender,
          identityHidden: form.identityHidden,
          groupSize: form.connectionType === 'individual' ? 1 : Number(form.groupSize) || 2,
        }),
      };

      let serviceId;
      if (editId) {
        const { data } = await api.put(`/services/${editId}`, payload);
        serviceId = data.service?._id || data.service?.id || editId;
      } else {
        const { data } = await api.post('/services', payload);
        if (!data.success) throw new Error(data.message);
        serviceId = data.service._id || data.service.id;
      }

      setSuccess(true);
      setTimeout(() => navigate(`/services/${serviceId}`), 1100);
    } catch (err) {
      setApiError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (user.role === 'student' && form.category !== 'SendiYou') {
      setShowRoleUpgradeModal(true);
      return;
    }

    submitForm();
  };

  const handleUpgradeRole = async () => {
    setUpgradingRole(true);
    try {
      const { data } = await api.patch('/users/me/role', { role: 'both' });
      setUser(data.user);
      setShowRoleUpgradeModal(false);
      submitForm();
    } catch {
      setApiError('Failed to upgrade role. Please try again.');
      setShowRoleUpgradeModal(false);
    } finally {
      setUpgradingRole(false);
    }
  };

  const handleDeleteCurrentService = async () => {
    if (!editId) return;
    setDeletingEditService(true);
    setApiError('');
    try {
      await api.delete(`/services/${editId}`);
      setShowDeleteModal(false);
      navigate('/dashboard');
    } catch (err) {
      setShowDeleteModal(false);
      setApiError(err.response?.data?.message || 'Could not remove service while active orders exist.');
    } finally {
      setDeletingEditService(false);
    }
  };

  // ── Loading Edit Spinner ───────────────────────────
  if (loadingEdit) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FAFAFA',
          fontFamily: FONT_STACK,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          paddingTop: '64px',
        }}
      >
        <Loader style={{ width: 28, height: 28, color: '#111827' }} className="animate-spin" />
        <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#6B7280' }}>Loading service studio…</span>
      </div>
    );
  }

  // ── Derived Helpers for Readiness & Preview ────────
  const selCat = CATEGORIES.find((c) => c.value === form.category);
  const SelCatIcon = selCat?.icon || Sparkles;
  const isSendiYou = form.category === 'SendiYou';
  const isPlayground = form.category === 'Playground';
  const minPriceAmount = form.category === 'Food Friendship' ? 10 : 50;
  const pricePresets =
    form.category === 'Food Friendship'
      ? [49, 99, 149, 249, 399]
      : [99, 199, 499, 999, 1499];

  const needsSubcat = ['Study Helper', 'Art & Design', 'Food Friendship', 'Photography'].includes(form.category);
  const step1Ready = Boolean(
    form.category &&
      (!needsSubcat || form.subCategory) &&
      (form.category !== 'Photography' || form.cameraModel.trim()) &&
      (!isPlayground || (form.gameName.trim() && form.location.trim() && Number(form.playerCount) > 0)) &&
      (!isSendiYou || form.displayName.trim())
  );
  const step2Ready = form.title.trim().length >= 10 && form.description.trim().length >= 30;
  const step3Ready = Boolean(form.coverImageUrl);
  const step4Ready = isSendiYou
    ? Boolean(form.displayName.trim())
    : Number(form.price) >= minPriceAmount && (isPlayground || Boolean(form.deliveryDays));

  const checklistItems = [
    { label: 'Category & specialization', done: step1Ready, required: true },
    { label: 'Title & detailed description', done: step2Ready, required: true },
    { label: isSendiYou ? 'Animation cover selected' : 'Cover image uploaded', done: step3Ready, required: isSendiYou },
    ...(!isSendiYou ? [{ label: 'Price & delivery timeline', done: step4Ready, required: true }] : []),
  ];
  const completedCount = checklistItems.filter((i) => i.done).length;
  const progressPct = Math.round((completedCount / checklistItems.length) * 100);

  const suggestedTags = (SUGGESTED_TAGS_BY_CAT[form.category] || ['campus', 'student-help', 'fast-delivery', 'verified']).filter(
    (t) => !form.tags.includes(t)
  );

  const userInitials = user.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ST';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAFAFA',
        fontFamily: FONT_STACK,
        paddingTop: '72px',
        paddingBottom: '88px',
        color: '#111827',
      }}
    >
      <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '24px 16px 0' }} className="sm:px-6 lg:px-8">

        {/* ── Top Studio Header ── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '28px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <Link
                to="/dashboard"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#6B7280',
                  textDecoration: 'none',
                }}
              >
                <ChevronLeft style={{ width: 15, height: 15 }} /> Dashboard
              </Link>
              <span style={{ color: '#D1D5DB' }}>/</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#059669',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  padding: '2px 9px',
                  borderRadius: '999px',
                }}
              >
                <ShieldCheck style={{ width: 13, height: 13 }} /> Verified Seller Studio
              </span>
            </div>

            <h1
              style={{
                fontFamily: FONT_STACK,
                fontSize: 'clamp(24px, 3vw, 30px)',
                fontWeight: 700,
                color: '#111827',
                letterSpacing: '-0.025em',
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              {editId ? 'Edit Service Listing' : 'Create a New Service'}
            </h1>
            <p style={{ fontSize: '14px', color: '#6B7280', margin: '5px 0 0' }}>
              {editId
                ? 'Update your pricing, media, or deliverables — changes go live immediately.'
                : 'Package your skill clearly so fellow campus students can discover and book you.'}
            </p>
          </div>

          {/* Readiness Pill */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '12px',
              padding: '10px 14px',
              minWidth: '210px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>Listing readiness</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: progressPct === 100 ? '#059669' : '#111827' }}>
                {completedCount}/{checklistItems.length}
              </span>
            </div>
            <div style={{ width: '100%', height: '5px', borderRadius: '999px', backgroundColor: '#F3F4F6', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  borderRadius: '999px',
                  backgroundColor: progressPct === 100 ? '#059669' : '#111827',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>
        </div>

        {/* ── Alerts (Success / Validation Summary / API Error) ── */}
        {success && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              borderRadius: '12px',
              padding: '14px 16px',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            <CheckCircle2 style={{ width: 18, height: 18, color: '#059669', flexShrink: 0 }} />
            <span>{editId ? 'Changes saved! Redirecting to your listing…' : 'Service published! Redirecting to your live listing…'}</span>
          </div>
        )}

        {(apiError || Object.keys(errors).length > 0) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              borderRadius: '12px',
              padding: '14px 16px',
              marginBottom: '20px',
              fontSize: '13.5px',
              fontWeight: 500,
            }}
          >
            <AlertCircle style={{ width: 18, height: 18, color: '#DC2626', flexShrink: 0, marginTop: 1 }} />
            <div>
              {apiError || 'Please review the highlighted fields below before publishing:'}
              {Object.keys(errors).length > 0 && (
                <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '12.5px', color: '#B91C1C' }}>
                  {Object.values(errors).map((errText, idx) => (
                    <li key={idx}>{errText}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ── Two-Column Creator Studio Grid ── */}
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">

            {/* ══════════ LEFT COLUMN: STUDIO FORM (7 cols) ══════════ */}
            <div className="lg:col-span-7 space-y-5">

              {/* ── SECTION 01: Category & Specialization ── */}
              <StudioSection
                stepNum="01"
                title="Category & Specialization"
                subtitle="Choose where students will find your listing on Browse"
                badge={editId ? 'Category locked' : 'Required'}
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = form.category === cat.value;
                    const activeAccent = cat.isSocial ? '#BE185D' : '#111827';
                    const activeBg = cat.isSocial ? '#FFF1F2' : '#F9FAFB';
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        id={`cat-btn-${cat.value.toLowerCase().replace(/\s+/g, '-')}`}
                        disabled={!!editId}
                        onClick={() => {
                          if (editId) return;
                          setForm((f) => ({
                            ...f,
                            category: cat.value,
                            subCategory: f.category === cat.value ? f.subCategory : '',
                          }));
                          setErrors((e) => ({ ...e, category: undefined, subCategory: undefined }));
                        }}
                        style={{
                          position: 'relative',
                          padding: '13px 12px',
                          borderRadius: '12px',
                          border: isSelected ? `1.5px solid ${activeAccent}` : '1px solid #E5E7EB',
                          backgroundColor: isSelected ? activeBg : '#FFFFFF',
                          textAlign: 'left',
                          cursor: editId ? 'not-allowed' : 'pointer',
                          opacity: editId && !isSelected ? 0.45 : 1,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '9px',
                            backgroundColor: isSelected ? activeAccent : '#F3F4F6',
                            color: isSelected ? '#FFFFFF' : '#374151',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '9px',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Icon style={{ width: 15, height: 15 }} />
                        </div>

                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#111827', lineHeight: 1.25 }}>
                          {cat.label}
                        </div>
                        <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '3px', lineHeight: 1.35 }}>
                          {cat.shortDesc}
                        </div>

                        {isSelected && (
                          <span
                            style={{
                              position: 'absolute',
                              top: 9,
                              right: 9,
                              width: 17,
                              height: 17,
                              borderRadius: '50%',
                              backgroundColor: activeAccent,
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <CheckCircle style={{ width: 11, height: 11 }} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {errors.category && (
                  <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.category}</p>
                )}

                {/* ── Contextual Specialization Sub-Panels ── */}

                {/* Study Helper Subtypes */}
                {form.category === 'Study Helper' && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '10px' }}>
                      What kind of academic help do you offer? <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {STUDY_SUBTYPES.map((sub) => {
                        const active = form.subCategory === sub.value;
                        return (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => {
                              setForm((f) => ({ ...f, subCategory: sub.value }));
                              setErrors((er) => ({ ...er, subCategory: undefined }));
                            }}
                            style={{
                              padding: '12px 14px',
                              borderRadius: '11px',
                              border: active ? '1.5px solid #111827' : '1px solid #E5E7EB',
                              backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>{sub.value}</div>
                              <div style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '2px' }}>{sub.desc}</div>
                            </div>
                            {active && <CheckCircle2 style={{ width: 16, height: 16, color: '#111827', flexShrink: 0 }} />}
                          </button>
                        );
                      })}
                    </div>
                    {errors.subCategory && (
                      <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.subCategory}</p>
                    )}
                  </div>
                )}

                {/* Art & Design Subtypes */}
                {form.category === 'Art & Design' && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
                      <label style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                        Design service specialization <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <span style={{ fontSize: '11.5px', color: '#6B7280' }}>Auto-fills a starter description template</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ART_DESIGN_SUBTYPES.map((sub) => {
                        const active = form.subCategory === sub.value;
                        return (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => {
                              const template = ART_DESC_TEMPLATES[sub.value] || '';
                              setForm((f) => ({
                                ...f,
                                subCategory: sub.value,
                                description:
                                  !f.description || Object.values(ART_DESC_TEMPLATES).includes(f.description)
                                    ? template
                                    : f.description,
                              }));
                              setErrors((er) => ({ ...er, subCategory: undefined }));
                            }}
                            style={{
                              padding: '12px 14px',
                              borderRadius: '11px',
                              border: active ? '1.5px solid #111827' : '1px solid #E5E7EB',
                              backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '10px',
                            }}
                          >
                            <span style={{ fontSize: '18px', lineHeight: 1.2 }}>{sub.emoji}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>{sub.title}</div>
                              <div style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '2px' }}>{sub.desc}</div>
                            </div>
                            {active && <CheckCircle2 style={{ width: 16, height: 16, color: '#111827', flexShrink: 0, marginTop: 2 }} />}
                          </button>
                        );
                      })}
                    </div>
                    {errors.subCategory && (
                      <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.subCategory}</p>
                    )}
                  </div>
                )}

                {/* Food Friendship Subtypes */}
                {form.category === 'Food Friendship' && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '10px' }}>
                      Dietary category <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {FOOD_SUBTYPES.map((sub) => {
                        const active = form.subCategory === sub.value;
                        return (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => {
                              setForm((f) => ({ ...f, subCategory: sub.value }));
                              setErrors((er) => ({ ...er, subCategory: undefined }));
                            }}
                            style={{
                              padding: '13px',
                              borderRadius: '11px',
                              border: active ? '1.5px solid #111827' : '1px solid #E5E7EB',
                              backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>
                                <span
                                  style={{
                                    width: 9,
                                    height: 9,
                                    borderRadius: '50%',
                                    backgroundColor: sub.dot,
                                    display: 'inline-block',
                                  }}
                                />
                                {sub.title}
                              </span>
                              {active && <CheckCircle2 style={{ width: 15, height: 15, color: '#111827' }} />}
                            </div>
                            <div style={{ fontSize: '11.5px', color: '#6B7280', lineHeight: 1.4 }}>{sub.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                    {errors.subCategory && (
                      <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.subCategory}</p>
                    )}
                  </div>
                )}

                {/* Photography Camera Type + Model */}
                {form.category === 'Photography' && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }} className="space-y-4">
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '10px' }}>
                        Primary camera type <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {PHOTOGRAPHY_SUBTYPES.map((sub) => {
                          const active = form.subCategory === sub.value;
                          return (
                            <button
                              key={sub.value}
                              type="button"
                              onClick={() => {
                                setForm((f) => ({ ...f, subCategory: sub.value }));
                                setErrors((er) => ({ ...er, subCategory: undefined }));
                              }}
                              style={{
                                padding: '11px 12px',
                                borderRadius: '11px',
                                border: active ? '1.5px solid #111827' : '1px solid #E5E7EB',
                                backgroundColor: active ? '#F9FAFB' : '#FFFFFF',
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                                <span style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>{sub.title}</span>
                                {active && <CheckCircle2 style={{ width: 14, height: 14, color: '#111827', flexShrink: 0 }} />}
                              </div>
                              <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{sub.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                      {errors.subCategory && (
                        <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.subCategory}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="svc-camera-model" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                        Camera gear / model <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        id="svc-camera-model"
                        style={inputBaseStyle(!!errors.cameraModel)}
                        placeholder="e.g. Sony Alpha 7 IV, Canon EOS R6, Fujifilm X-T5…"
                        value={form.cameraModel || ''}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, cameraModel: e.target.value }));
                          setErrors((er) => ({ ...er, cameraModel: undefined }));
                        }}
                      />
                      {errors.cameraModel ? (
                        <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.cameraModel}</p>
                      ) : (
                        <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#6B7280' }}>Displayed on your service page so buyers know your equipment.</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Playground Match Details */}
                {isPlayground && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="svc-game-name" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                          Game / Sport name <span style={{ color: '#DC2626' }}>*</span>
                        </label>
                        <input
                          type="text"
                          id="svc-game-name"
                          style={inputBaseStyle(!!errors.gameName)}
                          placeholder="e.g. Cricket, Football, Valorant, BGMI…"
                          value={form.gameName || ''}
                          onChange={(e) => {
                            setForm((f) => ({ ...f, gameName: e.target.value }));
                            setErrors((er) => ({ ...er, gameName: undefined }));
                          }}
                        />
                        {errors.gameName && (
                          <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.gameName}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="svc-player-count" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                          Team size (players) <span style={{ color: '#DC2626' }}>*</span>
                        </label>
                        <input
                          type="number"
                          id="svc-player-count"
                          min="1"
                          style={inputBaseStyle(!!errors.playerCount)}
                          placeholder="e.g. 5"
                          value={form.playerCount || ''}
                          onChange={(e) => {
                            setForm((f) => ({ ...f, playerCount: e.target.value }));
                            setErrors((er) => ({ ...er, playerCount: undefined }));
                          }}
                        />
                        {errors.playerCount && (
                          <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.playerCount}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="svc-location" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                        Match location / venue <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        id="svc-location"
                        style={inputBaseStyle(!!errors.location)}
                        placeholder="e.g. Main Campus Ground, Sports Complex Court B, Online Custom Lobby…"
                        value={form.location || ''}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, location: e.target.value }));
                          setErrors((er) => ({ ...er, location: undefined }));
                        }}
                      />
                      {errors.location && (
                        <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.location}</p>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
                        Is the campus ground / court already booked?
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { val: 'yes', label: '✓ Yes, venue booked' },
                          { val: 'no', label: 'Booking pending / N/A' },
                        ].map((opt) => {
                          const active = form.bookedCampus === opt.val;
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => setForm((f) => ({ ...f, bookedCampus: opt.val }))}
                              style={{
                                height: '42px',
                                borderRadius: '10px',
                                border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                                backgroundColor: active ? '#111827' : '#FFFFFF',
                                color: active ? '#FFFFFF' : '#374151',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* SendiYou Connection Configuration */}
                {isSendiYou && (
                  <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #F3F4F6' }} className="space-y-5">
                    <div>
                      <label htmlFor="svc-display-name" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                        Public display alias <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        id="svc-display-name"
                        maxLength={40}
                        style={inputBaseStyle(!!errors.displayName)}
                        placeholder="e.g. Night Owl Coder, Library Regular, Hackathon Buddy…"
                        value={form.displayName || ''}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, displayName: e.target.value }));
                          setErrors((er) => ({ ...er, displayName: undefined }));
                        }}
                      />
                      {errors.displayName ? (
                        <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.displayName}</p>
                      ) : (
                        <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#6B7280' }}>Shown publicly on your SendiYou card instead of your real name.</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
                          Preferred match gender {editId && <span style={{ fontSize: '11px', color: '#6B7280' }}>(locked)</span>}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {['Any', 'Male', 'Female'].map((g) => {
                            const active = form.preferredGender === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                disabled={!!editId}
                                onClick={() => setForm((f) => ({ ...f, preferredGender: g }))}
                                style={{
                                  height: '40px',
                                  borderRadius: '10px',
                                  border: active ? '1.5px solid #BE185D' : '1px solid #D1D5DB',
                                  backgroundColor: active ? '#FFF1F2' : '#FFFFFF',
                                  color: active ? '#BE185D' : '#374151',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: editId ? 'not-allowed' : 'pointer',
                                  opacity: editId ? 0.6 : 1,
                                }}
                              >
                                {g}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
                          Connection mode {editId && <span style={{ fontSize: '11px', color: '#6B7280' }}>(locked)</span>}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'individual', label: '1-on-1 Match' },
                            { id: 'group', label: 'Group Room' },
                          ].map((m) => {
                            const active = form.connectionType === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                disabled={!!editId}
                                onClick={() =>
                                  setForm((f) => ({
                                    ...f,
                                    connectionType: m.id,
                                    groupSize: m.id === 'individual' ? 1 : Math.max(2, f.groupSize || 2),
                                  }))
                                }
                                style={{
                                  height: '40px',
                                  borderRadius: '10px',
                                  border: active ? '1.5px solid #BE185D' : '1px solid #D1D5DB',
                                  backgroundColor: active ? '#FFF1F2' : '#FFFFFF',
                                  color: active ? '#BE185D' : '#374151',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: editId ? 'not-allowed' : 'pointer',
                                  opacity: editId ? 0.6 : 1,
                                }}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {form.connectionType === 'group' && (
                      <div
                        style={{
                          padding: '14px 16px',
                          borderRadius: '12px',
                          backgroundColor: '#FAFAFA',
                          border: '1px solid #E5E7EB',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <label htmlFor="svc-group-size" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                            Group capacity (2–50 students)
                          </label>
                          <span style={{ fontSize: '12px', color: '#6B7280' }}>Ideal for study circles, jam sessions, or hackathons</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            disabled={!!editId}
                            onClick={() => setForm((f) => ({ ...f, groupSize: Math.max(2, (Number(f.groupSize) || 2) - 1) }))}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '9px',
                              border: '1px solid #D1D5DB',
                              backgroundColor: '#FFFFFF',
                              fontWeight: 700,
                              cursor: editId ? 'not-allowed' : 'pointer',
                            }}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            id="svc-group-size"
                            disabled={!!editId}
                            min={2}
                            max={50}
                            value={form.groupSize || 2}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, groupSize: Math.max(2, Math.min(50, parseInt(e.target.value) || 2)) }))
                            }
                            style={{
                              ...inputBaseStyle(false),
                              width: '68px',
                              height: '36px',
                              textAlign: 'center',
                              fontWeight: 700,
                              padding: '0 6px',
                            }}
                          />
                          <button
                            type="button"
                            disabled={!!editId}
                            onClick={() => setForm((f) => ({ ...f, groupSize: Math.min(50, (Number(f.groupSize) || 2) + 1) }))}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '9px',
                              border: '1px solid #D1D5DB',
                              backgroundColor: '#FFFFFF',
                              fontWeight: 700,
                              cursor: editId ? 'not-allowed' : 'pointer',
                            }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Identity Visibility Row */}
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: form.identityHidden ? '#FFF1F2' : '#F9FAFB',
                        border: `1px solid ${form.identityHidden ? '#FECDD3' : '#E5E7EB'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        {form.identityHidden ? (
                          <EyeOff style={{ width: 18, height: 18, color: '#BE185D', marginTop: 2, flexShrink: 0 }} />
                        ) : (
                          <Eye style={{ width: 18, height: 18, color: '#059669', marginTop: 2, flexShrink: 0 }} />
                        )}
                        <div>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>
                            {form.identityHidden ? 'Anonymous Identity Active' : 'Public Campus Profile Visible'}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px', lineHeight: 1.4 }}>
                            {form.identityHidden
                              ? 'Your real name, photo, and profile stay hidden until both sides mutually reveal.'
                              : 'Peers can see your verified student profile when viewing this post.'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!!editId}
                        onClick={() => setForm((f) => ({ ...f, identityHidden: !f.identityHidden }))}
                        aria-pressed={form.identityHidden}
                        style={{
                          width: '46px',
                          height: '26px',
                          borderRadius: '999px',
                          border: 'none',
                          backgroundColor: form.identityHidden ? '#BE185D' : '#D1D5DB',
                          padding: '3px',
                          cursor: editId ? 'not-allowed' : 'pointer',
                          position: 'relative',
                          flexShrink: 0,
                          transition: 'background-color 0.2s ease',
                        }}
                      >
                        <span
                          style={{
                            display: 'block',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            backgroundColor: '#FFFFFF',
                            transform: form.identityHidden ? 'translateX(20px)' : 'translateX(0)',
                            transition: 'transform 0.2s ease',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
                          }}
                        />
                      </button>
                    </div>
                  </div>
                )}
              </StudioSection>

              {/* ── SECTION 02: Title & Description ── */}
              <StudioSection
                stepNum="02"
                title="Service Overview"
                subtitle="Write a clear headline and explain exactly what buyers will receive"
                badge="Required"
              >
                <div className="space-y-5">
                  {/* Title */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label htmlFor="svc-title" style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                        {form.category === 'Food Friendship'
                          ? 'Food item / meal title'
                          : isPlayground
                            ? 'Match headline'
                            : isSendiYou
                              ? 'Connection headline'
                              : 'Service title'}{' '}
                        <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 500,
                          color: form.title.trim().length >= 10 ? '#059669' : '#6B7280',
                        }}
                      >
                        {form.title.length}/120
                      </span>
                    </div>

                    <input
                      id="svc-title"
                      type="text"
                      maxLength={120}
                      style={inputBaseStyle(!!errors.title)}
                      placeholder={
                        form.category === 'Food Friendship'
                          ? 'e.g. Homemade Paneer Biryani & Raita — Freshly Cooked on Campus'
                          : form.category === 'Art & Design'
                            ? 'e.g. Modern Pitch Deck, Event Poster, or ATS Resume in Figma/Canva'
                            : form.category === 'Study Helper'
                              ? 'e.g. 1-on-1 Data Structures & Algorithms Exam Prep Session'
                              : form.category === 'Tech & Coding'
                                ? 'e.g. Responsive React + Tailwind Portfolio or Full-Stack Web App'
                                : form.category === 'Photography'
                                  ? 'e.g. Campus Graduation & Portrait Shoot with Edited High-Res Photos'
                                  : isPlayground
                                    ? 'e.g. Evening 5v5 Turf Football Match — Looking for Opponent Squad'
                                    : isSendiYou
                                      ? 'e.g. Looking for a Study Partner for Late-Evening Library Sessions'
                                      : 'e.g. I will help you with… (be clear & specific)'
                      }
                      value={form.title}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, title: e.target.value }));
                        setErrors((er) => ({ ...er, title: undefined }));
                      }}
                    />
                    {errors.title ? (
                      <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.title}</p>
                    ) : (
                      <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#6B7280' }}>
                        Minimum 10 characters · Specific titles rank higher in campus search.
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label htmlFor="svc-desc" style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                        {isPlayground ? 'Match rules & details' : 'Detailed description'}{' '}
                        <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 500,
                          color: form.description.trim().length >= 30 ? '#059669' : '#6B7280',
                        }}
                      >
                        {form.description.length}/2000
                      </span>
                    </div>

                    <textarea
                      id="svc-desc"
                      rows={6}
                      maxLength={2000}
                      style={{
                        ...inputBaseStyle(!!errors.description),
                        height: 'auto',
                        padding: '12px 14px',
                        lineHeight: 1.55,
                        resize: 'vertical',
                      }}
                      placeholder={
                        form.category === 'Food Friendship'
                          ? 'Describe ingredients, portion size, spice level, hygiene, and campus pickup/handoff timing…'
                          : form.category === 'Art & Design'
                            ? 'List tools used (Figma, Canva, Photoshop), number of revisions, and deliverable formats (PNG, PDF, source file)…'
                            : form.category === 'Study Helper'
                              ? 'Share topics covered, your academic background, teaching format (library / online), and what notes/practice problems are included…'
                              : form.category === 'Tech & Coding'
                                ? 'Specify tech stack, deliverables, clean code handoff, deployment help, and revision scope…'
                                : form.category === 'Photography'
                                  ? 'Include shoot duration, number of edited photos/reels delivered, turnaround time, and campus spots…'
                                  : isPlayground
                                    ? 'Outline match timing, rules, entry split (if any), skill level, and equipment requirements…'
                                    : 'Explain what is included, your experience, deliverables, and what you need from the student to get started…'
                      }
                      value={form.description}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, description: e.target.value }));
                        setErrors((er) => ({ ...er, description: undefined }));
                      }}
                    />
                    {errors.description ? (
                      <p style={{ margin: '5px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.description}</p>
                    ) : (
                      <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#6B7280' }}>
                        Minimum 30 characters · Clearly mention deliverables to avoid order disputes.
                      </p>
                    )}
                  </div>
                </div>
              </StudioSection>

              {/* ── SECTION 03: Visuals & Portfolio Media ── */}
              <StudioSection
                stepNum="03"
                title={isSendiYou ? 'Connection Animation' : 'Visuals & Work Samples'}
                subtitle={
                  isSendiYou
                    ? 'Pick an expressive Lottie animation for your SendiYou card'
                    : 'Upload a crisp cover thumbnail to stand out in Browse'
                }
                badge={isSendiYou ? 'Recommended' : 'Boosts clicks 3×'}
              >
                {isSendiYou ? (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    {SENDIYOU_LOTTIES.map((url, idx) => {
                      const isSelected = form.coverImageUrl === url;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, coverImageUrl: url }))}
                          style={{
                            position: 'relative',
                            aspectRatio: '1 / 1',
                            borderRadius: '12px',
                            border: isSelected ? '2px solid #BE185D' : '1px solid #E5E7EB',
                            backgroundColor: isSelected ? '#FFF1F2' : '#FAFAFA',
                            padding: '8px',
                            cursor: 'pointer',
                            overflow: 'hidden',
                          }}
                        >
                          <LottieUrlRenderer url={url} className="w-full h-full object-contain" />
                          {isSelected && (
                            <span
                              style={{
                                position: 'absolute',
                                top: 6,
                                right: 6,
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                backgroundColor: '#BE185D',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <CheckCircle style={{ width: 11, height: 11 }} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Cover Image Uploader */}
                    <div>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingCover}
                        onChange={handleCoverFileSelect}
                      />

                      {form.coverImageUrl ? (
                        <div
                          style={{
                            position: 'relative',
                            borderRadius: '14px',
                            overflow: 'hidden',
                            border: '1px solid #E5E7EB',
                            backgroundColor: '#F3F4F6',
                            aspectRatio: '16 / 9',
                            maxHeight: '260px',
                            width: '100%',
                          }}
                        >
                          <img
                            src={form.coverImageUrl}
                            alt="Cover preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                          <div
                            style={{
                              position: 'absolute',
                              top: 12,
                              right: 12,
                              display: 'flex',
                              gap: '8px',
                            }}
                          >
                            <button
                              type="button"
                              disabled={uploadingCover}
                              onClick={() => coverInputRef.current?.click()}
                              style={{
                                height: '34px',
                                padding: '0 12px',
                                borderRadius: '9px',
                                border: '1px solid rgba(255,255,255,0.4)',
                                backgroundColor: 'rgba(17,24,39,0.78)',
                                backdropFilter: 'blur(6px)',
                                color: '#FFFFFF',
                                fontSize: '12px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                cursor: 'pointer',
                              }}
                            >
                              <RefreshCw style={{ width: 13, height: 13 }} /> Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => setForm((f) => ({ ...f, coverImageUrl: '' }))}
                              style={{
                                height: '34px',
                                padding: '0 10px',
                                borderRadius: '9px',
                                border: '1px solid rgba(254,202,202,0.7)',
                                backgroundColor: 'rgba(220,38,38,0.88)',
                                color: '#FFFFFF',
                                fontSize: '12px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 style={{ width: 13, height: 13 }} /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={uploadingCover}
                          onClick={() => coverInputRef.current?.click()}
                          style={{
                            width: '100%',
                            padding: '32px 20px',
                            borderRadius: '14px',
                            border: '1.5px dashed #D1D5DB',
                            backgroundColor: '#FAFAFA',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            cursor: uploadingCover ? 'wait' : 'pointer',
                            transition: 'border-color 0.15s ease, background-color 0.15s ease',
                          }}
                        >
                          {uploadingCover ? (
                            <>
                              <Loader style={{ width: 24, height: 24, color: '#111827' }} className="animate-spin" />
                              <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>Uploading cover image…</span>
                            </>
                          ) : (
                            <>
                              <div
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: '12px',
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #E5E7EB',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#111827',
                                }}
                              >
                                <Upload style={{ width: 19, height: 19 }} />
                              </div>
                              <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                                Click to upload cover image
                              </div>
                              <div style={{ fontSize: '12px', color: '#6B7280' }}>
                                Recommended 4:3 or 16:9 ratio · JPG, PNG, WebP up to 5 MB
                              </div>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Past Work Samples (Art & Design / Photography) */}
                    {(form.category === 'Art & Design' || form.category === 'Photography') && (
                      <div style={{ paddingTop: '18px', borderTop: '1px solid #F3F4F6' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>
                              Past work portfolio <span style={{ fontWeight: 400, color: '#6B7280' }}>(optional)</span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#6B7280' }}>
                              Showcase up to 5 examples from past shoots or designs
                            </div>
                          </div>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>
                            {form.portfolioImages.length}/5
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {form.portfolioImages.map((url, idx) => {
                            const isVideo = url.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) || url.includes('/video/upload/');
                            return (
                              <div
                                key={idx}
                                style={{
                                  position: 'relative',
                                  aspectRatio: '16 / 10',
                                  borderRadius: '11px',
                                  overflow: 'hidden',
                                  border: '1px solid #E5E7EB',
                                  backgroundColor: '#F3F4F6',
                                }}
                              >
                                {isVideo ? (
                                  <video src={url} className="w-full h-full object-cover" controls={false} muted loop playsInline autoPlay />
                                ) : (
                                  <img src={url} alt={`Sample ${idx + 1}`} className="w-full h-full object-cover" />
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((f) => ({
                                      ...f,
                                      portfolioImages: f.portfolioImages.filter((_, i) => i !== idx),
                                    }))
                                  }
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 24,
                                    height: 24,
                                    borderRadius: '50%',
                                    border: 'none',
                                    backgroundColor: 'rgba(17,24,39,0.75)',
                                    color: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <X style={{ width: 13, height: 13 }} />
                                </button>
                              </div>
                            );
                          })}

                          {form.portfolioImages.length < 5 && (
                            <label
                              style={{
                                aspectRatio: '16 / 10',
                                borderRadius: '11px',
                                border: '1.5px dashed #D1D5DB',
                                backgroundColor: '#FAFAFA',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                cursor: uploadingPortfolio ? 'wait' : 'pointer',
                                padding: '10px',
                                textAlign: 'center',
                              }}
                            >
                              {uploadingPortfolio ? (
                                <Loader style={{ width: 18, height: 18, color: '#111827' }} className="animate-spin" />
                              ) : (
                                <>
                                  <Plus style={{ width: 18, height: 18, color: '#374151' }} />
                                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>Add sample</span>
                                </>
                              )}
                              <input
                                type="file"
                                accept={form.category === 'Photography' ? 'image/*,video/*' : 'image/*'}
                                multiple
                                className="hidden"
                                disabled={uploadingPortfolio}
                                onChange={async (e) => {
                                  const files = Array.from(e.target.files || []);
                                  if (!files.length) return;
                                  const allowed = 5 - form.portfolioImages.length;
                                  const toUpload = files.slice(0, allowed);
                                  setUploadingPortfolio(true);
                                  try {
                                    const urls = await Promise.all(toUpload.map(uploadPortfolioImage));
                                    setForm((f) => ({ ...f, portfolioImages: [...f.portfolioImages, ...urls] }));
                                  } catch {
                                    setApiError('Failed to upload one or more portfolio files.');
                                  } finally {
                                    setUploadingPortfolio(false);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </StudioSection>

              {/* ── SECTION 04: Pricing & Delivery (Hidden for SendiYou) ── */}
              {!isSendiYou && (
                <StudioSection
                  stepNum="04"
                  title="Pricing & Turnaround"
                  subtitle="Set student-friendly campus rates and realistic delivery timelines"
                  badge="Required"
                >
                  <div className="space-y-6">
                    {/* Price Input + Quick Presets */}
                    <div>
                      <label htmlFor="svc-price" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                        Service price (INR) <span style={{ color: '#DC2626' }}>*</span>
                      </label>

                      <div style={{ position: 'relative' }}>
                        <span
                          style={{
                            position: 'absolute',
                            left: 14,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            fontSize: '15px',
                            fontWeight: 600,
                            color: '#6B7280',
                          }}
                        >
                          ₹
                        </span>
                        <input
                          id="svc-price"
                          type="number"
                          min={minPriceAmount}
                          style={{
                            ...inputBaseStyle(!!errors.price),
                            paddingLeft: '32px',
                            fontSize: '15px',
                            fontWeight: 600,
                          }}
                          placeholder="499"
                          value={form.price}
                          onChange={(e) => {
                            setForm((f) => ({ ...f, price: e.target.value }));
                            setErrors((er) => ({ ...er, price: undefined }));
                          }}
                        />
                      </div>

                      {/* Quick Price Chips */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <span style={{ fontSize: '11.5px', color: '#6B7280', marginRight: '2px' }}>Quick set:</span>
                        {pricePresets.map((amt) => {
                          const active = Number(form.price) === amt;
                          return (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => {
                                setForm((f) => ({ ...f, price: String(amt) }));
                                setErrors((er) => ({ ...er, price: undefined }));
                              }}
                              style={{
                                height: '28px',
                                padding: '0 10px',
                                borderRadius: '999px',
                                border: active ? '1px solid #111827' : '1px solid #E5E7EB',
                                backgroundColor: active ? '#111827' : '#FAFAFA',
                                color: active ? '#FFFFFF' : '#374151',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              ₹{amt.toLocaleString('en-IN')}
                            </button>
                          );
                        })}
                      </div>

                      {errors.price ? (
                        <p style={{ margin: '6px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.price}</p>
                      ) : (
                        <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6B7280' }}>
                          Minimum ₹{minPriceAmount} · Direct UPI & escrow-protected campus checkout supported.
                        </p>
                      )}
                    </div>

                    {/* Negotiable Toggle Row */}
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        backgroundColor: '#FAFAFA',
                        border: '1px solid #E5E7EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>Allow price negotiation</div>
                        <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                          Let students discuss scope and propose a custom quote in order chat before paying
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, isNegotiable: !f.isNegotiable }))}
                        aria-pressed={form.isNegotiable}
                        style={{
                          width: '46px',
                          height: '26px',
                          borderRadius: '999px',
                          border: 'none',
                          backgroundColor: form.isNegotiable ? '#111827' : '#D1D5DB',
                          padding: '3px',
                          cursor: 'pointer',
                          position: 'relative',
                          flexShrink: 0,
                          transition: 'background-color 0.2s ease',
                        }}
                      >
                        <span
                          style={{
                            display: 'block',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            backgroundColor: '#FFFFFF',
                            transform: form.isNegotiable ? 'translateX(20px)' : 'translateX(0)',
                            transition: 'transform 0.2s ease',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
                          }}
                        />
                      </button>
                    </div>

                    {/* Delivery Days Pills */}
                    {!isPlayground && (
                      <div>
                        <label htmlFor="svc-delivery" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
                          Estimated delivery time <span style={{ color: '#DC2626' }}>*</span>
                        </label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }} id="svc-delivery">
                          {DELIVERY_OPTIONS.map((d) => {
                            const active = Number(form.deliveryDays) === d;
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() => {
                                  setForm((f) => ({ ...f, deliveryDays: String(d) }));
                                  setErrors((er) => ({ ...er, deliveryDays: undefined }));
                                }}
                                style={{
                                  height: '36px',
                                  padding: '0 13px',
                                  borderRadius: '10px',
                                  border: active ? '1.5px solid #111827' : '1px solid #D1D5DB',
                                  backgroundColor: active ? '#111827' : '#FFFFFF',
                                  color: active ? '#FFFFFF' : '#374151',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {d} {d === 1 ? 'day' : 'days'}
                              </button>
                            );
                          })}
                        </div>
                        {errors.deliveryDays && (
                          <p style={{ margin: '6px 0 0', fontSize: '12px', fontWeight: 500, color: '#DC2626' }}>{errors.deliveryDays}</p>
                        )}
                      </div>
                    )}
                  </div>
                </StudioSection>
              )}

              {/* ── SECTION 05: Discovery Tags ── */}
              <StudioSection
                stepNum={isSendiYou ? '04' : '05'}
                title="Search & Discovery Tags"
                subtitle="Add up to 8 keywords so students searching Browse find your listing"
                badge={`${form.tags.length}/8 tags`}
              >
                {form.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '12px' }}>
                    {form.tags.map((t) => (
                      <span
                        key={t}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 11px',
                          borderRadius: '999px',
                          backgroundColor: '#111827',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 500,
                        }}
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => removeTag(t)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#9CA3AF',
                            padding: 0,
                            cursor: 'pointer',
                            display: 'inline-flex',
                          }}
                        >
                          <X style={{ width: 13, height: 13 }} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="svc-tag-input"
                    type="text"
                    style={inputBaseStyle(false)}
                    placeholder="Type a keyword and press Enter (e.g. react, notes, portrait)…"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKey}
                    disabled={form.tags.length >= 8}
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    disabled={!tagInput.trim() || form.tags.length >= 8}
                    style={{
                      height: '44px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#111827',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: !tagInput.trim() || form.tags.length >= 8 ? 'not-allowed' : 'pointer',
                      opacity: !tagInput.trim() || form.tags.length >= 8 ? 0.5 : 1,
                      flexShrink: 0,
                    }}
                  >
                    <Plus style={{ width: 15, height: 15 }} /> Add
                  </button>
                </div>

                {form.tags.length < 8 && suggestedTags.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '12px' }}>
                    <span style={{ fontSize: '11.5px', color: '#6B7280' }}>Suggested:</span>
                    {suggestedTags.slice(0, 6).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => addSpecificTag(st)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FAFAFA',
                          color: '#4B5563',
                          fontSize: '11.5px',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        + {st}
                      </button>
                    ))}
                  </div>
                )}
              </StudioSection>

              {/* ── Action Bar ── */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '16px',
                  padding: '16px 20px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: editId ? 'space-between' : 'flex-end',
                  gap: '12px',
                }}
              >
                {editId && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(true)}
                    disabled={submitting || deletingEditService}
                    style={{
                      height: '42px',
                      padding: '0 15px',
                      borderRadius: '10px',
                      border: '1px solid #FECACA',
                      backgroundColor: '#FEF2F2',
                      color: '#DC2626',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 style={{ width: 15, height: 15 }} /> Remove Service
                  </button>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
                  <Link
                    to="/dashboard"
                    style={{
                      height: '42px',
                      padding: '0 16px',
                      borderRadius: '10px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                      color: '#374151',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      textDecoration: 'none',
                    }}
                  >
                    Cancel
                  </Link>

                  <button
                    type="submit"
                    id="post-service-submit"
                    disabled={submitting || success}
                    style={{
                      height: '42px',
                      padding: '0 22px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: submitting || success ? 'wait' : 'pointer',
                      opacity: submitting || success ? 0.7 : 1,
                    }}
                  >
                    {submitting ? (
                      <>
                        <Loader style={{ width: 15, height: 15 }} className="animate-spin" />
                        {editId ? 'Saving…' : 'Publishing…'}
                      </>
                    ) : success ? (
                      <>
                        <CheckCircle2 style={{ width: 15, height: 15 }} />
                        {editId ? 'Saved!' : 'Published!'}
                      </>
                    ) : (
                      <>
                        <Zap style={{ width: 15, height: 15 }} />
                        {editId ? 'Save Changes' : 'Publish Service'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* ══════════ RIGHT COLUMN: STICKY LIVE CARD PREVIEW (5 cols) ══════════ */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">

              {/* Live Marketplace Card Preview */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.025)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#111827', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                    Live Marketplace Preview
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#6B7280' }}>Updates as you type</span>
                </div>

                {/* Authentic Cosen Service Card */}
                <div
                  style={{
                    borderRadius: '14px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    overflow: 'hidden',
                    boxShadow: '0 8px 24px -12px rgba(0, 0, 0, 0.08)',
                  }}
                >
                  {/* Cover Media */}
                  <div
                    style={{
                      aspectRatio: '4 / 3',
                      backgroundColor: isSendiYou ? '#FFF1F2' : '#F3F4F6',
                      position: 'relative',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {form.coverImageUrl ? (
                      form.coverImageUrl.endsWith('.json') ? (
                        <div style={{ width: '132px', height: '132px' }}>
                          <LottieUrlRenderer url={form.coverImageUrl} className="w-full h-full" />
                        </div>
                      ) : (
                        <img
                          src={form.coverImageUrl}
                          alt="Live preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      )
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px', color: '#9CA3AF' }}>
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: '14px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E5E7EB',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 8px',
                            color: isSendiYou ? '#BE185D' : '#374151',
                          }}
                        >
                          <SelCatIcon style={{ width: 22, height: 22 }} />
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
                          {isSendiYou ? 'Select an animation' : 'Cover image preview'}
                        </div>
                      </div>
                    )}

                    {/* Top-left Category Pill */}
                    <span
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(255,255,255,0.94)',
                        color: '#111827',
                        border: '1px solid rgba(229,231,235,0.8)',
                        backdropFilter: 'blur(4px)',
                      }}
                    >
                      {form.category || 'Select category'}
                      {form.subCategory ? ` · ${form.subCategory}` : ''}
                    </span>

                    {/* Top-right Badge */}
                    {(form.isNegotiable || isSendiYou) && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          fontSize: '10.5px',
                          fontWeight: 600,
                          padding: '3.5px 9px',
                          borderRadius: '999px',
                          backgroundColor: isSendiYou ? '#FFF1F2' : '#FFFBEB',
                          color: isSendiYou ? '#BE185D' : '#B45309',
                          border: `1px solid ${isSendiYou ? '#FECDD3' : '#FDE68A'}`,
                        }}
                      >
                        {isSendiYou ? 'Free Match' : 'Negotiable'}
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: '16px' }}>
                    {/* Seller Identity Row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                      {isSendiYou && form.identityHidden ? (
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            backgroundColor: '#FFE4E6',
                            color: '#BE185D',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <EyeOff style={{ width: 12, height: 12 }} />
                        </div>
                      ) : user.avatar?.url ? (
                        <img
                          src={user.avatar.url}
                          alt={user.name}
                          style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '10px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {userInitials}
                        </div>
                      )}

                      <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#374151' }}>
                        {isSendiYou ? form.displayName || 'Anonymous Alias' : user.name}
                      </span>
                      {!(isSendiYou && form.identityHidden) && (
                        <BadgeCheck style={{ width: 14, height: 14, color: '#059669' }} />
                      )}
                    </div>

                    {/* Title */}
                    <h3
                      style={{
                        fontFamily: FONT_STACK,
                        fontSize: '15px',
                        fontWeight: 600,
                        color: form.title.trim() ? '#111827' : '#9CA3AF',
                        margin: '0 0 6px',
                        lineHeight: 1.4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {form.title.trim() || 'Your service title will appear here…'}
                    </h3>

                    {/* Description Snippet */}
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: '#6B7280',
                        margin: '0 0 12px',
                        lineHeight: 1.45,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {form.description.trim() || 'A concise preview of what you deliver and how students benefit.'}
                    </p>

                    {/* Tags Preview */}
                    {form.tags.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' }}>
                        {form.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            style={{
                              fontSize: '11px',
                              fontWeight: 500,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: '#F3F4F6',
                              color: '#4B5563',
                            }}
                          >
                            #{t}
                          </span>
                        ))}
                        {form.tags.length > 3 && (
                          <span style={{ fontSize: '11px', color: '#6B7280', padding: '2px 4px' }}>
                            +{form.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Price & Delivery Footer */}
                    <div
                      style={{
                        paddingTop: '12px',
                        borderTop: '1px solid #F3F4F6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#6B7280' }}>
                        <Clock style={{ width: 13, height: 13 }} />
                        {isSendiYou
                          ? form.connectionType === 'group'
                            ? `Up to ${form.groupSize} peers`
                            : '1-on-1 connection'
                          : isPlayground
                            ? form.gameName || 'Campus match'
                            : form.deliveryDays
                              ? `${form.deliveryDays}d delivery`
                              : 'Delivery time'}
                      </span>

                      <span style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>
                        {isSendiYou
                          ? 'Free'
                          : form.price
                            ? `₹${Number(form.price).toLocaleString('en-IN')}`
                            : '₹—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Readiness Checklist + Seller Guidance */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.025)',
                }}
              >
                <h3 style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827', margin: '0 0 12px' }}>
                  Pre-publish checklist
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  {checklistItems.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            backgroundColor: item.done ? '#ECFDF5' : '#F3F4F6',
                            border: `1px solid ${item.done ? '#A7F3D0' : '#D1D5DB'}`,
                            color: item.done ? '#059669' : 'transparent',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <CheckCircle2 style={{ width: 12, height: 12 }} />
                        </span>
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: item.done ? 500 : 400,
                            color: item.done ? '#111827' : '#6B7280',
                          }}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 500,
                          color: item.done ? '#059669' : item.required ? '#9CA3AF' : '#6B7280',
                        }}
                      >
                        {item.done ? 'Ready' : item.required ? 'Required' : 'Optional'}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '14px',
                    borderTop: '1px solid #F3F4F6',
                    fontSize: '12px',
                    color: '#6B7280',
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ color: '#374151', fontWeight: 600 }}>Seller tip:</strong> Listings with a real sample cover image and clear turnaround days get booked significantly faster by campus peers.
                </div>
              </div>
            </div>

          </div>
        </form>
      </div>

      {/* ── Remove Service Modal (Edit Mode) ── */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(17,24,39,0.48)', backdropFilter: 'blur(4px)' }}
          onClick={() => !deletingEditService && setShowDeleteModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E5E7EB',
              padding: '28px',
              width: '100%',
              maxWidth: '400px',
              fontFamily: FONT_STACK,
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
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
              <strong style={{ color: '#111827', fontWeight: 600 }}>{form.title || 'this service'}</strong>.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={deletingEditService}
                onClick={() => setShowDeleteModal(false)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingEditService}
                onClick={handleDeleteCurrentService}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: deletingEditService ? 'wait' : 'pointer',
                  opacity: deletingEditService ? 0.65 : 1,
                }}
              >
                {deletingEditService ? 'Removing…' : 'Remove Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Role Upgrade Modal (DESIGN.md v2.0) ── */}
      {showRoleUpgradeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(17,24,39,0.48)', backdropFilter: 'blur(4px)' }}
          onClick={() => !upgradingRole && setShowRoleUpgradeModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              border: '1px solid #E5E7EB',
              padding: '30px',
              width: '100%',
              maxWidth: '420px',
              fontFamily: FONT_STACK,
              textAlign: 'center',
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '14px',
                backgroundColor: '#F3F4F6',
                border: '1px solid #E5E7EB',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Trophy style={{ width: 22, height: 22 }} />
            </div>
            <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#111827', margin: '0 0 8px' }}>
              Enable Seller Mode
            </h3>
            <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: 1.55, margin: '0 0 24px' }}>
              To publish paid campus services, your account will be upgraded to{' '}
              <strong style={{ color: '#111827', fontWeight: 600 }}>Student + Seller</strong> so you can both hire peers and earn.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={upgradingRole}
                onClick={() => setShowRoleUpgradeModal(false)}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={upgradingRole}
                onClick={handleUpgradeRole}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#111827',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: upgradingRole ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {upgradingRole ? <Loader style={{ width: 16, height: 16 }} className="animate-spin" /> : 'Upgrade & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
