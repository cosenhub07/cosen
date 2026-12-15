const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { supabase } = require('../config/db');

const createNotification = require('../utils/createNotification');

const USER_PRIVATE_SELECT = 'id, name, email, avatar_url, avatar_public_id, banner_url, department, year_of_study, bio, skills, role, gender, rating, review_count, is_email_verified, phone, is_phone_verified, upi_id, created_at, dob, id_card_image_url, id_card_status, id_card_rejection_reason, instagram_url, facebook_url, youtube_url, x_url, platform_agreement_accepted, is_onboarding_complete';

// Helper: map Supabase column names → frontend field names
const mapUser = (u, includePrivate = true) => u ? {
  _id: u.id,
  name: u.name,
  email: u.email,
  avatar: { public_id: u.avatar_public_id || '', url: u.avatar_url || '' },
  bannerUrl: u.banner_url || '',
  department: u.department,
  yearOfStudy: u.year_of_study,
  bio: u.bio,
  skills: u.skills,
  role: u.role,
  gender: u.gender || null,
  rating: u.rating,
  reviewCount: u.review_count,
  isEmailVerified: u.is_email_verified,
  phone: includePrivate ? (u.phone || null) : undefined,
  isPhoneVerified: u.is_phone_verified || false,
  upiId: includePrivate ? (u.upi_id || null) : undefined,
  createdAt: u.created_at,
  dob: includePrivate ? u.dob : undefined,
  idCardImageUrl: includePrivate ? u.id_card_image_url : undefined,
  idCardStatus: u.id_card_status || 'unsubmitted',
  idCardRejectionReason: includePrivate ? (u.id_card_rejection_reason || null) : undefined,
  isSellerVerified: u.id_card_status === 'approved',
  instagramUrl: u.instagram_url,
  facebookUrl: u.facebook_url,
  youtubeUrl: u.youtube_url,
  xUrl: u.x_url,
  platformAgreementAccepted: u.platform_agreement_accepted,
  isOnboardingComplete: u.is_onboarding_complete,
} : null;

// GET /api/users/me — Get own profile (protected)
router.get('/me', protect, async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select(USER_PRIVATE_SELECT)
      .eq('id', req.user._id)
      .single();

    if (error || !user) return res.status(404).json({ success: false, message: 'User not found' });

    res.status(200).json({ success: true, user: mapUser(user, true) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /api/users/me — Update own profile (protected)
router.put('/me', protect, async (req, res) => {
  try {
    const fieldMap = {
      name: 'name',
      department: 'department',
      yearOfStudy: 'year_of_study',
      bio: 'bio',
      skills: 'skills',
      phone: 'phone',
      gender: 'gender',
      bannerUrl: 'banner_url',
      avatarUrl: 'avatar_url',
      upiId: 'upi_id',
      instagramUrl: 'instagram_url',
      facebookUrl:  'facebook_url',
      youtubeUrl:   'youtube_url',
      xUrl:         'x_url',
    };

    const updates = {};
    Object.entries(fieldMap).forEach(([bodyKey, dbKey]) => {
      if (req.body[bodyKey] !== undefined) updates[dbKey] = req.body[bodyKey];
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user._id)
      .select(USER_PRIVATE_SELECT)
      .single();

    if (error) throw error;

    res.status(200).json({ success: true, user: mapUser(user, true) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/users/me/seller-verification — Submit Seller KYC & Student ID Card for Admin approval
router.post('/me/seller-verification', protect, async (req, res) => {
  try {
    const {
      name,
      department,
      yearOfStudy,
      dob,
      phone,
      upiId,
      bio,
      skills,
      avatarUrl,
      idCardImageUrl,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name (as on your College ID card) is required.' });
    }
    if (!department || !department.trim() || !yearOfStudy) {
      return res.status(400).json({ success: false, message: 'Department and Year of Study are required.' });
    }
    if (!dob) {
      return res.status(400).json({ success: false, message: 'Date of Birth is required.' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Mobile / WhatsApp number is required.' });
    }
    if (!upiId || !upiId.trim() || !upiId.includes('@')) {
      return res.status(400).json({ success: false, message: 'A valid UPI ID (e.g. name@okaxis) is required for receiving payouts.' });
    }
    if (!bio || bio.trim().length < 20) {
      return res.status(400).json({ success: false, message: 'Please write a short seller bio (at least 20 characters) describing your skills.' });
    }
    const finalAvatar = avatarUrl || req.user.avatar_url || '';
    if (!finalAvatar) {
      return res.status(400).json({ success: false, message: 'A clear profile photo is required for seller verification.' });
    }
    const finalIdCard = idCardImageUrl || req.user.id_card_image_url || '';
    if (!finalIdCard) {
      return res.status(400).json({ success: false, message: 'Please upload a clear photo of your official College / University ID card.' });
    }

    const nextRole =
      req.user.role === 'admin' || req.user.role === 'seller'
        ? req.user.role
        : 'both';

    const updates = {
      name: name.trim(),
      department: department.trim(),
      year_of_study: yearOfStudy,
      dob,
      phone: phone.trim(),
      upi_id: upiId.trim(),
      bio: bio.trim(),
      skills: Array.isArray(skills) ? skills : req.user.skills || [],
      avatar_url: finalAvatar,
      id_card_image_url: finalIdCard,
      id_card_status: 'pending',
      id_card_rejection_reason: null,
      role: nextRole,
      is_onboarding_complete: true,
      platform_agreement_accepted: true,
    };

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user._id)
      .select(USER_PRIVATE_SELECT)
      .single();

    if (error) throw error;

    createNotification({
      userId: req.user._id,
      type: 'order_placed',
      title: '🛡️ Seller Verification Submitted',
      body: 'Your details and Student ID card have been sent to Admin for review. Service posting will unlock once approved.',
      link: '/seller-verification',
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Seller verification submitted! Admin will review your details and ID card shortly.',
      user: mapUser(updatedUser, true),
    });
  } catch (error) {
    console.error('[Users] Seller verification error:', error);
    res.status(500).json({ success: false, message: 'Server error submitting seller verification.' });
  }
});

// PATCH /api/users/me/role — Upgrade own role (protected)
router.patch('/me/role', protect, async (req, res) => {
  try {
    const { role } = req.body;
    if (role !== 'both' && role !== 'seller') {
      return res.status(400).json({ success: false, message: 'Invalid role upgrade' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .update({ role })
      .eq('id', req.user._id)
      .select(USER_PRIVATE_SELECT)
      .single();

    if (error) throw error;

    res.status(200).json({ success: true, user: mapUser(user, true) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/users/:id — Get public profile of any user
router.get('/:id', async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, name, email, avatar_url, avatar_public_id, banner_url, department, year_of_study, bio, skills, role, rating, review_count, is_email_verified, id_card_status, instagram_url, facebook_url, youtube_url, x_url, created_at')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error || !user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, user: mapUser(user, false) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
