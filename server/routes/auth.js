const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { supabase } = require('../config/db');
const { protect } = require('../middleware/auth');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID);
const sendEmail = require('../utils/sendEmail');



// ── Helpers ──────────────────────────────────────────────────

// Map Supabase row id → _id for frontend compatibility
const mapId = (row) => (row ? { ...row, _id: row.id } : null);

// Build the public user object sent in auth responses
const buildUserPayload = (u) => ({
  _id: u.id,
  name: u.name,
  email: u.email,
  avatar: { public_id: u.avatar_public_id || '', url: u.avatar_url || '' },
  department: u.department,
  yearOfStudy: u.year_of_study,
  bio: u.bio,
  skills: u.skills,
  role: u.role,
  rating: u.rating,
  reviewCount: u.review_count,
  isEmailVerified: u.is_email_verified,
  phone: u.phone,
  isPhoneVerified: u.is_phone_verified,
  upiId: u.upi_id || null,
  dob: u.dob,
  gender: u.gender || null,
  idCardImageUrl: u.id_card_image_url,
  idCardStatus: u.id_card_status || 'unsubmitted',
  idCardRejectionReason: u.id_card_rejection_reason || null,
  portfolioUrl: u.portfolio_url || '',
  primarySkillCategory: u.primary_skill_category || '',
  isSellerVerified: u.id_card_status === 'approved' && (u.role === 'both' || u.role === 'seller' || u.role === 'admin'),
  isSuspended: u.is_suspended || false,
  instagramUrl: u.instagram_url,
  facebookUrl: u.facebook_url,
  youtubeUrl: u.youtube_url,
  xUrl: u.x_url,
  platformAgreementAccepted: u.platform_agreement_accepted,
  isOnboardingComplete: u.is_onboarding_complete,
});

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
};

const getPendingCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 minutes
    path: '/',
  };
};

// Temporary in-memory store for pending registrations (keyed by email, 15-min TTL)
// Paired with signed HttpOnly cookie `cosen_pending_reg` so verification works
// both statelessly across server restarts and via email lookup.
const pendingRegistrations = new Map();

const setPendingRegistration = (res, pendingUser) => {
  pendingRegistrations.set(pendingUser.email, pendingUser);
  const pendingToken = jwt.sign({ pendingUser }, process.env.JWT_SECRET, { expiresIn: '15m' });
  res.cookie('cosen_pending_reg', pendingToken, getPendingCookieOptions());
};

const getPendingRegistration = (req) => {
  const pendingToken = req.cookies?.cosen_pending_reg;
  if (pendingToken) {
    try {
      const decoded = jwt.verify(pendingToken, process.env.JWT_SECRET);
      if (decoded?.pendingUser) {
        const mem = pendingRegistrations.get(decoded.pendingUser.email);
        if (mem && mem.otpExpire > Date.now()) {
          return mem;
        }
        return decoded.pendingUser;
      }
    } catch {
      // Cookie expired or invalid — fall through to body email lookup
    }
  }
  const email = req.body?.email?.toLowerCase()?.trim();
  if (email && pendingRegistrations.has(email)) {
    const pending = pendingRegistrations.get(email);
    if (pending.otpExpire > Date.now()) {
      return pending;
    }
    pendingRegistrations.delete(email);
  }
  return null;
};

const clearPendingRegistration = (res, email) => {
  if (email) pendingRegistrations.delete(email);
  const { maxAge, ...clearOpts } = getPendingCookieOptions();
  res.clearCookie('cosen_pending_reg', clearOpts);
};

const sendToken = (user, statusCode, res, message = 'Success') => {
  const token = signToken(user.id);
  res.cookie('cosen_token', token, getCookieOptions());
  const isCapacitor = res.req?.headers?.['x-cosen-platform'] === 'capacitor';
  res.status(statusCode).json({
    success: true,
    message,
    user: buildUserPayload(user),
    ...(isCapacitor ? { token } : {}),
  });
};

// ─────────────────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  const { maxAge, ...clearOpts } = getCookieOptions();
  res.clearCookie('cosen_token', clearOpts);
  clearPendingRegistration(res);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/check-user
// ─────────────────────────────────────────────────────────────
router.post('/check-user', async (req, res) => {
  try {
    const { email, phone } = req.body;
    let emailTaken = false;
    let phoneTaken = false;

    if (email) {
      const { data } = await supabase
        .from('users')
        .select('id, is_email_verified')
        .eq('email', email.toLowerCase().trim())
        .maybeSingle();
      if (data && data.is_email_verified !== false) emailTaken = true;
    }
    if (phone) {
      const { data } = await supabase
        .from('users')
        .select('id, is_email_verified')
        .eq('phone', phone.trim())
        .maybeSingle();
      if (data && data.is_email_verified !== false) phoneTaken = true;
    }

    return res.status(200).json({ success: true, emailTaken, phoneTaken });
  } catch (error) {
    console.error('Check user error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register
// (Approach 1: Holds registration in pending state & sends OTP;
//  user row is ONLY inserted into DB after OTP verification)
// ─────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, department, yearOfStudy, bio, role, gender, phone } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and phone number are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (!/^[^\s@]+@[^\s@]+\.(edu|ac\.in)$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Only university emails are allowed (.edu or .ac.in)',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    // Check if email already in use by a verified user
    const { data: existing } = await supabase
      .from('users')
      .select('id, is_email_verified')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existing && existing.is_email_verified !== false) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
    const otpExpire = Date.now() + 15 * 60 * 1000;

    // All new accounts start as 'student' — Verified Creator (seller) access is granted only after Admin vetting or direct invite
    const dbRole = 'student';

    const pendingUser = {
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      department: department || '',
      year_of_study: yearOfStudy || '',
      bio: bio || '',
      role: dbRole,
      gender: gender || null,
      phone: phone.trim(),
      hashedOtp,
      otpExpire,
    };

    // Store pending registration in signed HttpOnly cookie + memory (NOT in Supabase users table yet)
    setPendingRegistration(res, pendingUser);

    // ✅ Send response IMMEDIATELY — don't block on email delivery
    res.status(201).json({
      success: true,
      pendingVerification: true,
      email: normalizedEmail,
      message: 'Verification OTP sent! Please check your email to verify and create your account.',
    });

    // 🔥 Send OTP email in background (non-blocking)
    const message = `Welcome to Cosen!\n\nYour email verification code is: ${otp}\n\nThis code will expire in 15 minutes.`;
    sendEmail({
      email: normalizedEmail,
      subject: 'Cosen Email Verification - OTP Code',
      message
    }).catch((err) => {
      console.error('Background email send failed. OTP was:', otp, err.message);
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});


// ─────────────────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (error || !user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Block suspended users from logging in
    if (user.is_suspended) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended for violating platform guidelines. Please contact support to appeal.' });
    }

    sendToken(user, 200, res, 'Logged in successfully');
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// ─────────────────────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    const { data: user } = await supabase
      .from('users')
      .select('id, email')
      .eq('email', email?.toLowerCase()?.trim())
      .maybeSingle();

    if (!user) {
      return res.status(200).json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expire = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes

    await supabase
      .from('users')
      .update({ reset_password_token: hashedToken, reset_password_expire: expire })
      .eq('id', user.id);

    const resetUrl = `${process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

    // ✅ Send response immediately — don't block on email
    res.status(200).json({ success: true, message: 'Password reset link sent to your email.' });

    // 🔥 Send email in background
    sendEmail({
      email: user.email,
      subject: 'Cosen - Password Reset Link (valid for 5 minutes)',
      message: `You requested a password reset for your Cosen account.\n\nClick this link to reset your password:\n${resetUrl}\n\n⚠️ This link is valid for only 5 minutes.\n\nIf you did not request this, please ignore this email.`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;">
          <h2 style="color:#0A2540;margin-bottom:8px;">Reset your Cosen password</h2>
          <p style="color:#425466;">Click the button below to set a new password for your account.</p>
          <a href="${resetUrl}" style="display:inline-block;margin:20px 0;padding:12px 28px;background:#635BFF;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a>
          <p style="color:#F87171;font-size:13px;">⚠️ This link expires in <strong>5 minutes</strong>. After that you will need to request a new one.</p>
          <p style="color:#8898AA;font-size:12px;margin-top:16px;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `
    }).catch((err) => {
      console.error('Background forgot-password email failed:', err.message);
      // Rollback token silently since response already sent
      supabase
        .from('users')
        .update({ reset_password_token: null, reset_password_expire: null })
        .eq('id', user.id)
        .then(() => console.log('Reset token rolled back due to email failure.'));
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});


// ─────────────────────────────────────────────────────────────
// POST /api/auth/reset-password/:token
// ─────────────────────────────────────────────────────────────
router.post('/reset-password/:token', async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('reset_password_token', hashedToken)
      .gt('reset_password_expire', new Date().toISOString())
      .maybeSingle();

    if (!user) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    const { password } = req.body;
    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update({
        password: hashedPassword,
        reset_password_token: null,
        reset_password_expire: null,
      })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    sendToken(updatedUser, 200, res, 'Password reset successful. You are now logged in.');
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/google
// ─────────────────────────────────────────────────────────────
router.post('/google', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Google ID token is required' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    if (!email || !/^[^\s@]+@[^\s@]+\.(edu|ac\.in)$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Only university emails are allowed (.edu or .ac.in)',
      });
    }

    let { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    if (!user) {
      // Create new user via Google
      const { data: newUser, error } = await supabase
        .from('users')
        .insert({
          name: name,
          email: email.toLowerCase(),
          password: '', // oauth users don't need a local password right now
          avatar_url: picture || '',
          is_email_verified: true,
          is_onboarding_complete: false
        })
        .select()
        .single();

      if (error) throw error;
      user = newUser;
    }

    sendToken(user, 200, res, 'Google Login successful');
  } catch (error) {
    console.error('Google Auth error:', error);
    res.status(500).json({ success: false, message: 'Server error during Google Authentication.' });
  }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/auth/onboarding
// ─────────────────────────────────────────────────────────────
router.put('/onboarding', protect, async (req, res) => {
  try {
    const {
      dob,
      department,
      yearOfStudy,
      idCardImageUrl,
      avatarUrl,
      instagramUrl,
      facebookUrl,
      youtubeUrl,
      xUrl,
      platformAgreementAccepted
    } = req.body;

    if (!platformAgreementAccepted) {
      return res.status(400).json({ success: false, message: 'You must accept the platform agreement.' });
    }

    if (!dob) {
      return res.status(400).json({ success: false, message: 'Date of Birth is required.' });
    }

    // Profile photo is mandatory for sellers and both
    const { data: currentUser } = await supabase
      .from('users')
      .select('role, id_card_status')
      .eq('id', req.user._id)
      .single();

    if ((currentUser?.role === 'seller' || currentUser?.role === 'both') && !avatarUrl) {
      return res.status(400).json({ success: false, message: 'A profile photo is required for sellers. Please upload one.' });
    }


    const updateData = {
      dob,
      department: department || '',
      year_of_study: yearOfStudy || '',
      instagram_url: instagramUrl || '',
      facebook_url: facebookUrl || '',
      youtube_url: youtubeUrl || '',
      x_url: xUrl || '',
      platform_agreement_accepted: true,
      is_onboarding_complete: true,
    };

    if (avatarUrl) {
      updateData.avatar_url = avatarUrl;
    }

    if (idCardImageUrl) {
      updateData.id_card_image_url = idCardImageUrl;
      if (currentUser?.id_card_status !== 'approved') {
        updateData.id_card_status = 'pending';
      }
    } else if (!currentUser?.id_card_status) {
      updateData.id_card_status = 'unsubmitted';
    }

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', req.user._id)
      .select()
      .single();

    if (error) throw error;

    res.status(200).json({
      success: true,
      message: 'Profile completed successfully!',
      user: buildUserPayload(updatedUser)
    });
  } catch (error) {
    console.error('Onboarding error:', error);
    res.status(500).json({ success: false, message: 'Server error during onboarding.' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/verify-otp
// (Approach 1: Verifies OTP from pending registration and ONLY THEN
//  inserts the user row into Supabase with is_email_verified: true)
// ─────────────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP is required' });
    }

    const isTestBypass = process.env.NODE_ENV === 'test' && otp.toString() === '123456';
    const hashedOtp = crypto.createHash('sha256').update(otp.toString()).digest('hex');

    // 1. Primary Flow (Approach 1): Pending registration in cookie / memory
    const pending = getPendingRegistration(req);
    if (pending) {
      const isValidOtp = isTestBypass || (pending.hashedOtp === hashedOtp && Date.now() < pending.otpExpire);
      if (!isValidOtp) {
        return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
      }

      // Ensure email wasn't claimed by a verified account in the meantime
      const { data: existing } = await supabase
        .from('users')
        .select('id, is_email_verified')
        .eq('email', pending.email)
        .maybeSingle();

      if (existing) {
        if (existing.is_email_verified !== false) {
          clearPendingRegistration(res, pending.email);
          return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
        }
        // Clean up any legacy unverified ghost row from before Approach 1
        await supabase.from('users').delete().eq('id', existing.id);
      }

      // Now insert the verified user into Supabase users table
      const { data: newUser, error: insertError } = await supabase
        .from('users')
        .insert({
          name: pending.name,
          email: pending.email,
          password: pending.password,
          department: pending.department || '',
          year_of_study: pending.year_of_study || '',
          bio: pending.bio || '',
          role: pending.role,
          gender: pending.gender || null,
          phone: pending.phone,
          is_phone_verified: false,
          is_email_verified: true,
          is_onboarding_complete: false,
          email_verification_token: null,
          email_verification_expire: null,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      clearPendingRegistration(res, pending.email);
      return sendToken(
        newUser,
        200,
        res,
        isTestBypass ? 'Email verified successfully! (test mode)' : 'Email verified successfully!'
      );
    }

    // 2. Fallback Flow: Legacy unverified user who already has a cosen_token cookie
    const token = req.cookies?.cosen_token;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification session expired. Please sign up again.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign up again.' });
    }

    if (isTestBypass) {
      const { data: updatedUser, error } = await supabase
        .from('users')
        .update({
          is_email_verified: true,
          email_verification_token: null,
          email_verification_expire: null,
        })
        .eq('id', decoded.id)
        .select()
        .single();

      if (error) throw error;

      return res.status(200).json({
        success: true,
        message: 'Email verified successfully! (test mode)',
        user: buildUserPayload(updatedUser),
      });
    }

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('id', decoded.id)
      .eq('email_verification_token', hashedOtp)
      .gt('email_verification_expire', new Date().toISOString())
      .maybeSingle();

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update({
        is_email_verified: true,
        email_verification_token: null,
        email_verification_expire: null,
      })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      user: buildUserPayload(updatedUser),
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error during OTP verification' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/resend-otp
// ─────────────────────────────────────────────────────────────
router.post('/resend-otp', async (req, res) => {
  try {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    // 1. Primary Flow (Approach 1): Pending registration
    const pending = getPendingRegistration(req);
    if (pending) {
      const updatedPending = {
        ...pending,
        hashedOtp,
        otpExpire: Date.now() + 15 * 60 * 1000,
      };
      setPendingRegistration(res, updatedPending);

      const message = `Welcome to Cosen!\n\nYour new email verification code is: ${otp}\n\nThis code will expire in 15 minutes.`;

      res.status(200).json({ success: true, message: 'A new OTP has been sent to your email.' });

      sendEmail({
        email: pending.email,
        subject: 'Cosen Email Verification - New OTP Code',
        message,
      }).catch((err) => {
        console.error('Background resend-otp email failed. OTP was:', otp, err.message);
      });
      return;
    }

    // 2. Fallback Flow: Legacy unverified user with cosen_token
    const token = req.cookies?.cosen_token;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification session expired. Please sign up again.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign up again.' });
    }

    const { data: user } = await supabase
      .from('users')
      .select('id, email, is_email_verified')
      .eq('id', decoded.id)
      .single();

    if (!user || user.is_email_verified) {
      return res.status(400).json({ success: false, message: 'User already verified or not found.' });
    }

    const authExpire = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await supabase
      .from('users')
      .update({
        email_verification_token: hashedOtp,
        email_verification_expire: authExpire,
      })
      .eq('id', user.id);

    const message = `Welcome to Cosen!\n\nYour new email verification code is: ${otp}\n\nThis code will expire in 15 minutes.`;

    res.status(200).json({ success: true, message: 'A new OTP has been sent to your email.' });

    sendEmail({
      email: user.email,
      subject: 'Cosen Email Verification - New OTP Code',
      message,
    }).catch((err) => {
      console.error('Background resend-otp email failed. OTP was:', otp, err.message);
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during OTP resend.' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/send-phone-otp
// ─────────────────────────────────────────────────────────────
router.post('/send-phone-otp', protect, async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }

    // Check if phone is already verified by another user
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('phone', phone)
      .eq('is_phone_verified', true)
      .neq('id', req.user._id)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ success: false, message: 'This phone number is already registered.' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
    const expire = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes exactly

    // Update DB
    await supabase
      .from('users')
      .update({
        phone: phone,
        phone_otp_token: hashedOtp,
        phone_otp_expire: expire,
      })
      .eq('id', req.user._id);

    // Send WhatsApp OTP via Meta API
    const sendWhatsAppOtp = require('../utils/sendWhatsAppOtp');
    await sendWhatsAppOtp(phone, otp);

    res.status(200).json({ success: true, message: 'OTP sent successfully!' });
  } catch (error) {
    console.error('Send Phone OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/verify-phone-otp
// ─────────────────────────────────────────────────────────────
router.post('/verify-phone-otp', protect, async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP is required' });
    }

    // ── TEST MODE PHONE OTP BYPASS ──
    if (process.env.NODE_ENV === 'test' && otp.toString() === '123456') {
      await supabase
        .from('users')
        .update({
          is_phone_verified: true,
          phone_otp_token: null,
          phone_otp_expire: null,
        })
        .eq('id', req.user._id);

      return res.status(200).json({ success: true, message: 'Phone number verified successfully! (test mode)' });
    }

    const hashedOtp = crypto.createHash('sha256').update(otp.toString()).digest('hex');


    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('id', req.user._id)
      .eq('phone_otp_token', hashedOtp)
      .gt('phone_otp_expire', new Date().toISOString())
      .maybeSingle();

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    await supabase
      .from('users')
      .update({
        is_phone_verified: true,
        phone_otp_token: null,
        phone_otp_expire: null,
      })
      .eq('id', req.user._id);

    res.status(200).json({ success: true, message: 'Phone number verified successfully!' });
  } catch (error) {
    console.error('Verify Phone OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error during phone verification.' });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/auth/socket-token — Short-lived signed ticket for Socket.io handshake
// Works across cross-domain deployments (e.g. Vercel frontend ↔ Render API)
// ─────────────────────────────────────────────────────────────
router.get('/socket-token', protect, (req, res) => {
  const socketToken = jwt.sign(
    { id: req.user._id, purpose: 'socket' },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );
  res.status(200).json({ success: true, token: socketToken });
});

module.exports = router;
