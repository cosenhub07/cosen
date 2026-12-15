const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { supabase } = require('../config/db');
const createNotification = require('../utils/createNotification');

// ── Helpers ──────────────────────────────────────────────────

const mapReview = (row) => {
  if (!row) return null;
  const { reviewer, service, ...review } = row;
  return {
    ...review,
    _id: review.id,
    orderId: review.order_id,
    serviceId: review.service_id,
    reviewerId: review.reviewer_id,
    sellerId: review.seller_id,
    rating: Number(review.rating) || 0,
    comment: review.comment || '',
    sellerReply: review.seller_reply || '',
    sellerRepliedAt: review.seller_replied_at || null,
    createdAt: review.created_at,
    updatedAt: review.updated_at,
    reviewer: reviewer ? {
      _id: reviewer.id,
      name: reviewer.name,
      avatar: { public_id: reviewer.avatar_public_id || '', url: reviewer.avatar_url || '' },
      department: reviewer.department,
      yearOfStudy: reviewer.year_of_study,
    } : undefined,
    service: service ? {
      _id: service.id,
      title: service.title,
      category: service.category,
    } : undefined,
  };
};

const buildReviewSummary = (rows = []) => {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of rows) {
    const val = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    distribution[val] = (distribution[val] || 0) + 1;
    sum += Number(r.rating) || 0;
  }
  const total = rows.length;
  const average = total > 0 ? Number((sum / total).toFixed(1)) : 0;
  return { average, total, distribution };
};

// Recalculate & sync ratings safely (backs up DB trigger on insert/update/delete)
const recalculateRatings = async (serviceId, sellerId) => {
  try {
    if (serviceId) {
      const { data: svcRows } = await supabase
        .from('reviews')
        .select('rating')
        .eq('service_id', serviceId);
      const count = svcRows?.length || 0;
      const avg = count > 0
        ? Number((svcRows.reduce((s, r) => s + Number(r.rating || 0), 0) / count).toFixed(1))
        : 0;
      await supabase
        .from('services')
        .update({ rating: avg, review_count: count })
        .eq('id', serviceId);
    }

    if (sellerId) {
      const { data: sellerRows } = await supabase
        .from('reviews')
        .select('rating')
        .eq('seller_id', sellerId);
      const count = sellerRows?.length || 0;
      const avg = count > 0
        ? Number((sellerRows.reduce((s, r) => s + Number(r.rating || 0), 0) / count).toFixed(1))
        : 0;
      await supabase
        .from('users')
        .update({ rating: avg, review_count: count })
        .eq('id', sellerId);
    }
  } catch (err) {
    console.warn('recalculateRatings fallback warning:', err.message);
  }
};

const applyReviewSort = (query, sortParam) => {
  if (sortParam === 'highest') {
    return query.order('rating', { ascending: false }).order('created_at', { ascending: false });
  }
  if (sortParam === 'lowest') {
    return query.order('rating', { ascending: true }).order('created_at', { ascending: false });
  }
  return query.order('created_at', { ascending: false });
};

// ─────────────────────────────────────────────────────────────
// POST /api/reviews — create a review after order completion
// ─────────────────────────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5',
      });
    }

    // Normalize optional comment so empty feedback never violates NOT NULL
    const sanitizedComment = typeof comment === 'string' ? comment.trim().slice(0, 1000) : '';

    // Fetch order + service category
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, buyer_id, seller_id, service_id, status, is_reviewed, service:services!service_id(id, category, title)')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.service?.category === 'SendiYou') {
      return res.status(400).json({
        success: false,
        message: 'Reviews are only available for campus service orders',
      });
    }
    if (order.buyer_id !== req.user._id) {
      return res.status(403).json({ success: false, message: 'Only the buyer can leave a review' });
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Order must be completed before reviewing' });
    }
    if (order.is_reviewed) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this order' });
    }

    // Create review (DB trigger + server fallback keep ratings accurate)
    const { data: review, error: reviewErr } = await supabase
      .from('reviews')
      .insert({
        order_id: order.id,
        service_id: order.service_id,
        reviewer_id: req.user._id,
        seller_id: order.seller_id,
        rating: numericRating,
        comment: sanitizedComment,
      })
      .select('*, reviewer:users!reviewer_id(id, name, avatar_url, avatar_public_id, department, year_of_study)')
      .single();

    if (reviewErr) {
      if (reviewErr.code === '23505') {
        return res.status(400).json({ success: false, message: 'You have already reviewed this order' });
      }
      throw reviewErr;
    }

    // Mark order as reviewed & ensure aggregates are synced
    await Promise.all([
      supabase.from('orders').update({ is_reviewed: true }).eq('id', order.id),
      recalculateRatings(order.service_id, order.seller_id),
    ]);

    // Notify seller about the review (non-blocking)
    createNotification({
      userId: order.seller_id,
      type: 'review_received',
      title: `⭐ New ${numericRating}-Star Review!`,
      body: sanitizedComment
        ? `${req.user.name} rated you ${numericRating}★: "${sanitizedComment.slice(0, 80)}${sanitizedComment.length > 80 ? '…' : ''}"`
        : `${req.user.name} left you a ${numericRating}-star review.`,
      link: `/services/${order.service_id}`,
    });

    res.status(201).json({ success: true, review: mapReview(review) });
  } catch (error) {
    console.error('Review error:', error);
    res.status(500).json({ success: false, message: 'Server error while saving review' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/reviews/service/:serviceId — reviews + breakdown for a service
// ─────────────────────────────────────────────────────────────
router.get('/service/:serviceId', async (req, res) => {
  try {
    let query = supabase
      .from('reviews')
      .select('*, reviewer:users!reviewer_id(id, name, avatar_url, avatar_public_id, department, year_of_study)')
      .eq('service_id', req.params.serviceId);

    query = applyReviewSort(query, req.query.sort);
    const { data: reviews, error } = await query;
    if (error) throw error;

    const list = reviews || [];
    res.status(200).json({
      success: true,
      reviews: list.map(mapReview),
      summary: buildReviewSummary(list),
    });
  } catch (error) {
    console.error('Fetch service reviews error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/reviews/seller/:sellerId — all reviews received by a seller
// ─────────────────────────────────────────────────────────────
router.get('/seller/:sellerId', async (req, res) => {
  try {
    let query = supabase
      .from('reviews')
      .select('*, reviewer:users!reviewer_id(id, name, avatar_url, avatar_public_id, department, year_of_study), service:services!service_id(id, title, category)')
      .eq('seller_id', req.params.sellerId);

    query = applyReviewSort(query, req.query.sort);
    const { data: reviews, error } = await query;
    if (error) throw error;

    const list = reviews || [];
    res.status(200).json({
      success: true,
      reviews: list.map(mapReview),
      summary: buildReviewSummary(list),
    });
  } catch (error) {
    console.error('Fetch seller reviews error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/reviews/order/:orderId — fetch the review for a specific order
// ─────────────────────────────────────────────────────────────
router.get('/order/:orderId', protect, async (req, res) => {
  try {
    const { data: review, error } = await supabase
      .from('reviews')
      .select('*, reviewer:users!reviewer_id(id, name, avatar_url, avatar_public_id, department, year_of_study)')
      .eq('order_id', req.params.orderId)
      .maybeSingle();

    if (error) throw error;
    res.status(200).json({ success: true, review: mapReview(review) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/reviews/:id/reply — seller posts a public response to a review
// ─────────────────────────────────────────────────────────────
router.patch('/:id/reply', protect, async (req, res) => {
  try {
    const replyText = typeof req.body.reply === 'string' ? req.body.reply.trim().slice(0, 500) : '';
    if (!replyText) {
      return res.status(400).json({ success: false, message: 'Reply text cannot be empty' });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('reviews')
      .select('id, seller_id, reviewer_id, service_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr || !existing) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    if (existing.seller_id !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the seller can reply to this review' });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('reviews')
      .update({
        seller_reply: replyText,
        seller_replied_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select('*, reviewer:users!reviewer_id(id, name, avatar_url, avatar_public_id, department, year_of_study), service:services!service_id(id, title, category)')
      .single();

    if (updateErr) {
      if (updateErr.code === '42703' || String(updateErr.message || '').includes('seller_reply')) {
        return res.status(503).json({
          success: false,
          code: 'MIGRATION_REQUIRED',
          message: 'Seller replies require running reviews_upgrade_migration.sql in Supabase SQL Editor.',
        });
      }
      throw updateErr;
    }

    createNotification({
      userId: existing.reviewer_id,
      type: 'review_reply',
      title: `💬 ${req.user.name} replied to your review`,
      body: `"${replyText.slice(0, 90)}${replyText.length > 90 ? '…' : ''}"`,
      link: `/services/${existing.service_id}`,
    });

    res.status(200).json({ success: true, review: mapReview(updated) });
  } catch (error) {
    console.error('Seller reply error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
