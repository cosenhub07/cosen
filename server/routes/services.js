const jwt = require('jsonwebtoken');
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { supabase } = require('../config/db');

const ARCHIVED_TAG = '__removed_by_seller__';

const getOptionalUserId = (req) => {
  try {
    let token = req.cookies?.cosen_token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.id ? String(decoded.id) : null;
  } catch {
    return null;
  }
};

// ── Helpers ──────────────────────────────────────────────────

const mapSeller = (s) => s ? {
  _id: s.id,
  name: s.name,
  avatar: { public_id: s.avatar_public_id || '', url: s.avatar_url || '' },
  department: s.department,
  yearOfStudy: s.year_of_study,
  bio: s.bio,
  rating: s.rating,
  reviewCount: s.review_count,
  createdAt: s.created_at,
} : null;

const mapService = (row) => {
  if (!row) return null;
  const { seller, ...svc } = row;
  const isSendi = svc.category === 'SendiYou';
  const isHidden = !!svc.identity_hidden;

  let mappedSeller = mapSeller(seller);
  if (isSendi && isHidden && mappedSeller) {
    mappedSeller = {
      _id: null,
      name: svc.display_name || 'Anonymous',
      avatar: { public_id: '', url: '' },
      department: 'Secret',
      yearOfStudy: 'N/A',
      bio: 'This student has chosen to hide their identity.',
      rating: 5,
      reviewCount: 0,
      createdAt: null,
    };
  }

  return {
    ...svc,
    _id: svc.id,
    sellerId: svc.seller_id,
    deliveryDays: svc.delivery_days,
    subCategory: svc.sub_category || '',
    isNegotiable: !!svc.is_negotiable,
    isActive: svc.is_active,
    tags: Array.isArray(svc.tags) ? svc.tags.filter((t) => t !== ARCHIVED_TAG) : [],
    reviewCount: svc.review_count,
    coverImageUrl: svc.cover_image_url || '',
    portfolioImages: svc.portfolio_images || [],
    // SendiYou fields
    displayName: svc.display_name || null,
    preferredGender: svc.preferred_gender || null,
    identityHidden: isHidden,
    acceptedById: svc.accepted_by_id || null,
    expiresAt: svc.expires_at || null,
    groupSize: svc.group_size || 1,
    createdAt: svc.created_at,
    updatedAt: svc.updated_at,
    seller: mappedSeller,
  };
};

// ─────────────────────────────────────────────────────────────
// GET /api/services — browse all active services (public)
// ─────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { search, category, sort, page = 1, limit = 12 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from('services')
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, year_of_study, rating, review_count)', { count: 'exact' })
      .eq('is_active', true);

    if (category) query = query.eq('category', category);
    if (search) query = query.textSearch('fts', search, { type: 'websearch' });

    // For SendiYou: only show posts not yet accepted by anyone
    if (category === 'SendiYou') {
      query = query.is('accepted_by_id', null);
    }

    if (sort === 'price_asc') query = query.order('price', { ascending: true });
    else if (sort === 'price_desc') query = query.order('price', { ascending: false });
    else if (sort === 'rating') query = query.order('rating', { ascending: false }).order('review_count', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    query = query.range(skip, skip + Number(limit) - 1);

    const { data: services, error, count } = await query;
    if (error) throw error;

    // For identity-hidden SendiYou posts, mask the seller info
    const mapped = services.map(svc => {
      const m = mapService(svc);
      if (m.category === 'SendiYou' && m.identityHidden && m.seller) {
        m.seller = {
          ...m.seller,
          name: m.displayName || 'Anonymous',
          avatar: { url: '', public_id: '' },
          _id: null,
        };
      }
      return m;
    });

    // Weighted Bayesian Top-Rated ranking so proven 4.9★ (30 reviews) outranks 5.0★ (1 review)
    if (sort === 'rating') {
      const mPrior = 3;
      const cMean = 4.2;
      const weightedScore = (item) => {
        const v = Number(item.reviewCount || 0);
        const r = Number(item.rating || 0);
        if (v === 0 || r === 0) return 0;
        return (v / (v + mPrior)) * r + (mPrior / (v + mPrior)) * cMean;
      };
      mapped.sort((a, b) => weightedScore(b) - weightedScore(a));
    }

    res.status(200).json({
      success: true,
      total: count,
      page: Number(page),
      pages: Math.ceil(count / limit),
      services: mapped,
    });
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/services/me — services by current user (includes Active + Paused, excludes Removed)
// ─────────────────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    const { data: services, error } = await supabase
      .from('services')
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, rating)')
      .eq('seller_id', req.user._id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const now = new Date();
    const filtered = (services || []).filter(svc => {
      if (Array.isArray(svc.tags) && svc.tags.includes(ARCHIVED_TAG)) return false;
      if (svc.category === 'SendiYou') {
        if (!svc.is_active) return false;
        if (svc.accepted_by_id) return false;
        if (svc.expires_at && new Date(svc.expires_at) < now) return false;
      }
      return true;
    });

    res.status(200).json({ success: true, services: filtered.map(mapService) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/services/user/:userId — services by a specific seller (public)
// ─────────────────────────────────────────────────────────────
router.get('/user/:userId', async (req, res) => {
  try {
    let query = supabase
      .from('services')
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, rating)')
      .eq('seller_id', req.params.userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    // Hide identity-hidden SendiYou posts from public profile
    query = query.or('category.neq.SendiYou,identity_hidden.eq.false');

    const { data: services, error } = await query;
    if (error) throw error;
    const visible = (services || []).filter(
      (s) => !(Array.isArray(s.tags) && s.tags.includes(ARCHIVED_TAG))
    );
    res.status(200).json({ success: true, services: visible.map(mapService) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/services/:id — single service detail (public, or owner if paused)
// ─────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const viewerId = getOptionalUserId(req);
    const { data: service, error } = await supabase
      .from('services')
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, year_of_study, bio, rating, review_count, created_at)')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    const isRemoved = Array.isArray(service?.tags) && service.tags.includes(ARCHIVED_TAG);
    const isOwner = Boolean(viewerId && service && service.seller_id === viewerId);

    if (!service || isRemoved || (!service.is_active && !isOwner)) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    res.status(200).json({ success: true, service: mapService(service) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/services — create a new service (protected + Verified Seller only)
// ─────────────────────────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    if (!req.user.is_onboarding_complete) {
      return res.status(403).json({ success: false, message: 'You must complete your profile onboarding before posting a service.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isSellerRole = req.user.role === 'both' || req.user.role === 'seller';
    const isIdApproved = req.user.id_card_status === 'approved';

    if (!isAdmin && (!isSellerRole || !isIdApproved)) {
      const statusMsg =
        req.user.id_card_status === 'pending'
          ? 'Your seller verification is currently under Admin review. You will unlock service posting as soon as it is approved.'
          : req.user.id_card_status === 'rejected'
            ? 'Your seller verification was rejected. Please update your details and re-upload your Student ID card for Admin approval.'
            : 'Seller verification required. Submit your seller details and Student ID card for Admin approval before posting a service.';
      return res.status(403).json({
        success: false,
        code: 'SELLER_VERIFICATION_REQUIRED',
        idCardStatus: req.user.id_card_status || 'unsubmitted',
        message: statusMsg,
      });
    }

    const { title, description, category, subCategory, isNegotiable, price, deliveryDays, tags, coverImageUrl, portfolioImages,
      // SendiYou specific fields
      displayName, preferredGender, identityHidden, groupSize
    } = req.body;

    const isSendiYou = category === 'SendiYou';

    if (!title || !description || !category) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided' });
    }
    if (!isSendiYou && (price == null || !deliveryDays)) {
      return res.status(400).json({ success: false, message: 'Price and delivery days are required' });
    }

    const validCategories = ['Study Helper', 'Tech & Coding', 'Art & Design', 'Food Friendship', 'Photography', 'Playground', 'SendiYou', 'Other Talents'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    const insertData = {
      seller_id: req.user._id,
      title: title.trim(),
      description,
      category,
      sub_category: subCategory || null,
      is_negotiable: !!isNegotiable,
      price: isSendiYou ? 0 : Number(price),
      delivery_days: isSendiYou ? 7 : Number(deliveryDays),
      tags: tags || [],
      cover_image_url: coverImageUrl || '',
      portfolio_images: Array.isArray(portfolioImages) ? portfolioImages : [],
    };

    if (isSendiYou) {
      insertData.display_name = displayName || req.user.name;
      insertData.preferred_gender = preferredGender || 'Any';
      insertData.identity_hidden = !!identityHidden;
      insertData.group_size = Math.max(1, Math.min(50, parseInt(groupSize) || 1));
    }

    const { data: service, error } = await supabase
      .from('services')
      .insert(insertData)
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, rating)')
      .single();

    if (error) throw error;

    res.status(201).json({ success: true, service: mapService(service) });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/services/:id — update own service (protected)
// ─────────────────────────────────────────────────────────────
router.put('/:id', protect, async (req, res) => {
  try {
    const { data: service, error: fetchErr } = await supabase
      .from('services')
      .select('id, seller_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr || !service) return res.status(404).json({ success: false, message: 'Service not found' });
    if (service.seller_id !== req.user._id)
      return res.status(403).json({ success: false, message: 'You can only edit your own services' });

    const fieldMap = {
      title: 'title', description: 'description', category: 'category',
      subCategory: 'sub_category', isNegotiable: 'is_negotiable',
      price: 'price', deliveryDays: 'delivery_days', tags: 'tags', isActive: 'is_active',
      coverImageUrl: 'cover_image_url', portfolioImages: 'portfolio_images',
      displayName: 'display_name',
    };

    const updates = {};
    Object.entries(fieldMap).forEach(([bodyKey, dbKey]) => {
      if (req.body[bodyKey] !== undefined) updates[dbKey] = req.body[bodyKey];
    });

    const { data: updated, error } = await supabase
      .from('services')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw error;
    res.status(200).json({ success: true, service: mapService(updated) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/services/:id/toggle-active — pause or resume own service
// ─────────────────────────────────────────────────────────────
router.patch('/:id/toggle-active', protect, async (req, res) => {
  try {
    const { data: service, error: fetchErr } = await supabase
      .from('services')
      .select('id, seller_id, is_active, tags')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr || !service || (Array.isArray(service.tags) && service.tags.includes(ARCHIVED_TAG))) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    if (service.seller_id !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only manage your own services' });
    }

    const nextActive = !service.is_active;
    const { data: updated, error } = await supabase
      .from('services')
      .update({ is_active: nextActive })
      .eq('id', req.params.id)
      .select('*, seller:users!seller_id(id, name, avatar_url, avatar_public_id, department, year_of_study, bio, rating, review_count, created_at)')
      .single();

    if (error) throw error;
    res.status(200).json({
      success: true,
      service: mapService(updated),
      message: nextActive
        ? 'Service resumed and visible on campus!'
        : 'Service paused and hidden from Browse.',
    });
  } catch (error) {
    console.error('Toggle service error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/services/:id — remove own service from platform (Escrow-safe)
// ─────────────────────────────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const { data: service, error: fetchErr } = await supabase
      .from('services')
      .select('id, seller_id, tags')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr || !service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    if (service.seller_id !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only remove your own services' });
    }

    // Check orders referencing this service
    const { data: linkedOrders, error: ordErr } = await supabase
      .from('orders')
      .select('id, status')
      .eq('service_id', req.params.id);

    if (ordErr) throw ordErr;

    const activeStatuses = ['pending', 'pending_negotiation', 'inProgress', 'delivered', 'disputed'];
    const activeOrders = (linkedOrders || []).filter((o) => activeStatuses.includes(o.status));

    if (activeOrders.length > 0) {
      return res.status(400).json({
        success: false,
        code: 'ACTIVE_ORDERS_EXIST',
        message: `Cannot remove this service while ${activeOrders.length} active order${activeOrders.length > 1 ? 's are' : ' is'} in progress. Complete active orders first, or Pause the listing to stop new orders.`,
      });
    }

    if (!linkedOrders || linkedOrders.length === 0) {
      // Zero orders ever placed -> Hard delete row cleanly from Supabase
      const { error: hardDelErr } = await supabase
        .from('services')
        .delete()
        .eq('id', req.params.id);
      if (hardDelErr) throw hardDelErr;
    } else {
      // Past completed/cancelled orders exist -> Preserve historical order receipts while removing permanently from platform
      const nextTags = Array.from(new Set([...(service.tags || []), ARCHIVED_TAG]));
      const { error: archiveErr } = await supabase
        .from('services')
        .update({ is_active: false, tags: nextTags })
        .eq('id', req.params.id);
      if (archiveErr) throw archiveErr;
    }

    res.status(200).json({ success: true, message: 'Service permanently removed from Cosen.' });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ success: false, message: 'Server error removing service' });
  }
});

module.exports = router;
