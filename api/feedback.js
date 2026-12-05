// Every feedback and review endpoint, in ONE serverless function.
//
// Why one file: Vercel's Hobby plan allows 12 serverless functions per
// deployment and this project is already close to the limit, so the whole
// feedback API lives here.
//
// The action is in the query string, not in the path - `/api/feedback?action=…`
// - so there is exactly one route and no catch-all routing to depend on.
//
//   POST   ?action=submit                       → a customer submits
//   GET    ?action=public                       → approved reviews (public)
//   GET    ?action=summary                      → rating summary + featured
//   GET    ?action=verify&token=…               → what a feedback link is for
//
//   GET    ?action=admin.list                   → all reviews + stats   (admin)
//   GET    ?action=admin.requests               → the invitation log    (admin)
//   GET    ?action=admin.settings               → settings              (admin)
//   PATCH  ?action=admin.settings               (admin)
//   GET    ?action=admin.export                 → CSV                   (admin)
//   POST   ?action=admin.reminders              → run the nudge now     (admin)
//   POST   ?action=admin.request&orderId=…      → invite a customer     (admin)
//   POST   ?action=admin.resend&orderId=…       → re-issue a link       (admin)
//   GET    ?action=admin.get&ref=…              → one review            (admin)
//   PATCH  ?action=admin.status&ref=…&status=…  (admin)
//   PATCH  ?action=admin.featured&ref=…         (admin)
//   PATCH  ?action=admin.reply&ref=…            (admin)
//   PATCH  ?action=admin.notes&ref=…            (admin)
//   DELETE ?action=admin.delete&ref=…           (admin)
//
// Rules that hold everywhere in here:
//   • only APPROVED reviews are ever returned to the public;
//   • the browser's copy of an order id or a customer name is never trusted
//     when a token is present - the server's own copy wins;
//   • a customer can review an order once, and only with a valid token;
//   • nothing internal (notes, phone, email, a pending review) leaks into a
//     public response.
import { getDb } from '../src/lib/server/orderCreation.js';
import { isFirebaseConfigError } from '../src/lib/server/firebaseAdmin.js';
import { requireAdmin } from '../src/lib/server/adminAuth.js';
import { sendNotification, sendFeedbackRequest } from '../src/lib/server/emailService.js';
import { renderFeedbackEmail } from '../src/lib/server/emailTemplates.js';
import { NOTIFICATION_TYPE } from '../src/lib/emailConfig.js';
import { SITE } from '../src/data/site.js';
import {
  FEEDBACK_STATUS,
  FEEDBACK_STATUS_ORDER,
  PUBLISHED_FEEDBACK_STATUS,
  feedbackCategoryConfig,
  generateFeedbackReference,
} from '../src/lib/feedback.js';
import {
  checkRequest,
  createFeedbackRequest,
  feedbackUrl,
  findRequestByToken,
  getFeedbackSettings,
  markRequestSubmitted,
  setFeedbackSettings,
  sweepFeedbackReminders,
} from '../src/lib/server/feedbackRequests.js';

const COLLECTION = 'feedbacks';
const REQUESTS_COLLECTION = 'feedbackRequests';
const MAX_MESSAGE_LENGTH = 4000;
const MAX_NAME_LENGTH = 80;
const MAX_ATTACHMENTS = 4;

// ── Rate limiting ─────────────────────────────────────────────────────────
// A tiny in-memory limiter: at most a handful of submissions per IP per hour.
// Serverless instances are short-lived, so this is best-effort - it stops a
// bored script, not a determined one.
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 6;
const rateLimit = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const hits = (rateLimit.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_MAX) {
    rateLimit.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateLimit.set(ip, hits);
  if (rateLimit.size > 5000) rateLimit.clear();
  return false;
}

// ── Sanitising ────────────────────────────────────────────────────────────
// Strips control characters (anything the browser would not render) without
// a control-character regex, which keeps the line readable and the linter
// happy. Newlines and tabs are kept - they are meaningful in a message.
function stripControl(value) {
  const text = (value || '').toString();
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || code === 9 || code === 13) { out += text[i]; continue; }
    if (code < 32 || code === 127) continue;
    out += text[i];
  }
  return out;
}

function clean(value, max = MAX_MESSAGE_LENGTH) {
  return stripControl(value).trim().slice(0, max);
}

function isValidPhone(phone) {
  return /^\d{10}$/.test((phone || '').trim());
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim());
}

function ratingOrNull(value) {
  const n = parseInt(value, 10);
  return n >= 1 && n <= 5 ? n : null;
}

function toMillis(value) {
  if (!value) return null;
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

function toIso(value) {
  const ms = toMillis(value);
  return ms ? new Date(ms).toISOString() : null;
}

/** The public shape of an approved review - no phone, no email, no notes. */
function publicReview(doc) {
  const d = doc.data ? doc.data() : doc;
  // Fall back to details.productQuality so product feedback (which may not
  // have an overall rating) still shows stars on the card and in the average.
  const effectiveRating = d.rating || parseInt(d.details?.productQuality, 10) || null;
  return {
    reference: d.feedback_reference || doc.id,
    name: d.is_anonymous ? 'Anonymous' : (d.customer_name || 'A customer'),
    rating: effectiveRating,
    productQualityRating: d.product_quality_rating || null,
    packagingRating: d.packaging_rating || null,
    deliveryRating: d.delivery_rating || null,
    message: d.feedback_message || '',
    images: Array.isArray(d.attachment_urls) ? d.attachment_urls : [],
    recommendation: d.recommendation === true ? true : (d.recommendation === false ? false : null),
    isVerifiedPurchase: d.is_verified_purchase === true,
    isFeatured: d.is_featured === true,
    productName: d.product_name || '',
    productIds: Array.isArray(d.product_ids) ? d.product_ids : (d.product_id ? [d.product_id] : []),
    category: d.feedback_category || '',
    adminReply: d.admin_reply || '',
    createdAt: toIso(d.created_at) || null,
  };
}

/** The admin shape - everything, including what the public never sees. */
function adminReview(doc) {
  const d = doc.data ? doc.data() : doc;
  return {
    reference: d.feedback_reference || doc.id,
    name: d.customer_name || '',
    phone: d.customer_phone || '',
    email: d.customer_email || '',
    category: d.feedback_category || '',
    categoryLabel: d.feedback_type || '',
    rating: d.rating || null,
    productQualityRating: d.product_quality_rating || null,
    packagingRating: d.packaging_rating || null,
    deliveryRating: d.delivery_rating || null,
    message: d.feedback_message || '',
    details: d.details || {},
    recommendation: d.recommendation ?? null,
    images: Array.isArray(d.attachment_urls) ? d.attachment_urls : [],
    productId: d.product_id || null,
    productIds: Array.isArray(d.product_ids) ? d.product_ids : [],
    productName: d.product_name || '',
    orderId: d.order_id || null,
    isVerifiedPurchase: d.is_verified_purchase === true,
    isFeatured: d.is_featured === true,
    isAnonymous: d.is_anonymous === true,
    status: d.status || FEEDBACK_STATUS.NEW,
    adminReply: d.admin_reply || '',
    internalNotes: d.internal_notes || '',
    sourcePage: d.source_page || '',
    createdAt: toIso(d.created_at) || null,
    updatedAt: toIso(d.updated_at) || null,
  };
}

function csvCell(value) {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  return '"' + s.replace(/"/g, '""') + '"';
}

// ── The handler ───────────────────────────────────────────────────────────
export default async function handler(req, res) {
  const action = String((req.query && req.query.action) || '').trim();
  const query = req.query || {};
  const body = req.body || {};

  try {
    // ── Public routes ─────────────────────────────────────────────────────
    if (action === 'submit' && req.method === 'POST') {
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
      if (rateLimited(ip)) {
        res.status(429).json({ ok: false, error: 'You have sent several messages already. Please try again later.' });
        return;
      }
      const db = getDb();
      await handleSubmit({ db, res, body });
      return;
    }

    if (action === 'public' && req.method === 'GET') {
      const db = getDb();
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      await handlePublicList({ db, res, query });
      return;
    }

    if (action === 'summary' && req.method === 'GET') {
      const db = getDb();
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      await handleSummary({ db, res, query });
      return;
    }

    if (action === 'verify' && req.method === 'GET') {
      const db = getDb();
      await handleVerify({ db, res, token: query.token });
      return;
    }

    // ── Admin routes ──────────────────────────────────────────────────────
    if (action.startsWith('admin.')) {
      const adminUser = await requireAdmin(req);
      if (!adminUser) {
        res.status(401).json({ ok: false, error: 'Not authorised.' });
        return;
      }
      const db = getDb();
      await handleAdmin({ db, req, res, action: action.slice('admin.'.length), query, body });
      return;
    }

    res.status(404).json({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    // A missing or mangled service account is a configuration problem, not
    // something the customer did. Say so in the log, and give them something
    // useful instead of a dead end.
    if (isFirebaseConfigError(err)) {
      console.error('feedback api: the Firebase service account is not configured correctly -', err.message);
      res.status(503).json({
        ok: false,
        error: 'We are not able to receive messages at the moment. Please try again in a few '
          + 'minutes, or send us a DM on Instagram @subwikhahub - we read every one.',
        unavailable: true,
      });
      return;
    }
    console.error('feedback api failed:', err);
    res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

// ── Submit ────────────────────────────────────────────────────────────────
async function handleSubmit({ db, res, body }) {
  const {
    token, category, name, phone, email, rating,
    productQualityRating, packagingRating, deliveryRating,
    message, productId, productName, productIds, orderId, sourcePage, isAnonymous,
    attachmentUrls, details, recommendation,
  } = body;

  const config = feedbackCategoryConfig(category);
  if (!config) {
    res.status(400).json({ ok: false, error: 'Please choose a feedback category.' });
    return;
  }

  // ── A token turns this into a review of a real order ───────────────────
  let request = null;
  if (token) {
    request = await findRequestByToken(db, token);
    const state = checkRequest(request);
    if (!state.valid) {
      res.status(400).json({ ok: false, error: state.reason });
      return;
    }
  }

  const anonymous = isAnonymous === true && config.allowAnonymous !== false;
  const cleanName = clean(name, MAX_NAME_LENGTH);
  const cleanPhone = clean(phone, 20);
  const typedEmail = clean(email, MAX_NAME_LENGTH);
  const cleanMessage = clean(message, MAX_MESSAGE_LENGTH);

  // With a token, the SERVER's copy of the customer and the order wins - the
  // browser cannot name a different order, a different person or a different
  // address to reply to.
  const finalOrderId = request ? request.orderId : (clean(orderId, 120) || null);
  const finalName = request ? (request.customerName || cleanName) : cleanName;
  const finalEmail = request ? (request.customerEmail || typedEmail) : typedEmail;
  const finalProductIds = request
    ? (request.productIds || [])
    : (Array.isArray(productIds) && productIds.length
      ? productIds.map(p => clean(p, 120)).filter(Boolean)
      : (clean(productId, 120) ? [clean(productId, 120)] : []));

  // ── Validation ─────────────────────────────────────────────────────────
  if (!anonymous && !finalName) {
    res.status(400).json({ ok: false, error: 'Please tell us your name.' });
    return;
  }
  if (cleanPhone && !isValidPhone(cleanPhone)) {
    res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit phone number.' });
    return;
  }
  if (finalEmail && !isValidEmail(finalEmail)) {
    res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    return;
  }

  const overall = ratingOrNull(rating);
  const productQuality = ratingOrNull(productQualityRating);
  const packaging = ratingOrNull(packagingRating);
  const delivery = ratingOrNull(deliveryRating);

  // A review of an order must have an overall rating; plain feedback may not.
  if (request && !overall) {
    res.status(400).json({ ok: false, error: 'Please give us an overall rating.' });
    return;
  }
  if (rating !== undefined && rating !== null && rating !== '' && !overall) {
    res.status(400).json({ ok: false, error: 'Please choose a rating between 1 and 5.' });
    return;
  }

  // The category's own fields, each validated against its own rules.
  const sanitizedDetails = {};
  for (const field of config.fields) {
    const value = clean(details && details[field.key], field.type === 'textarea' ? MAX_MESSAGE_LENGTH : 200);
    if (field.required && !value) {
      res.status(400).json({ ok: false, error: 'Please fill in "' + field.label + '".' });
      return;
    }
    if (field.type === 'rating' && value && !ratingOrNull(value)) {
      sanitizedDetails[field.key] = null;
    } else if (value) {
      sanitizedDetails[field.key] = value;
    }
  }

  // A review may be nothing but stars - that is still a rating. General
  // feedback needs something to say.
  const hasSomething = cleanMessage || Object.keys(sanitizedDetails).length > 0;
  if (!hasSomething && !(request && overall)) {
    res.status(400).json({ ok: false, error: 'Please share a little more with us.' });
    return;
  }

  // Only images already uploaded to our own Cloudinary account are accepted.
  const attachments = (Array.isArray(attachmentUrls) ? attachmentUrls : [])
    .filter(u => typeof u === 'string' && /^https:\/\/res\.cloudinary\.com\//.test(u))
    .slice(0, MAX_ATTACHMENTS);

  // ── Duplicate guard ────────────────────────────────────────────────────
  if (request && request.orderId) {
    const existing = await db.collection(COLLECTION)
      .where('order_id', '==', request.orderId)
      .limit(5)
      .get();
    if (!existing.empty) {
      res.status(409).json({
        ok: false,
        duplicate: true,
        reference: existing.docs[0].data().feedback_reference,
        error: 'You have already reviewed this order.',
      });
      return;
    }
  } else if (cleanPhone) {
    const recent = await db.collection(COLLECTION)
      .where('customer_phone', '==', cleanPhone)
      .limit(5)
      .get();
    const duplicate = recent.docs.find((d) => {
      const data = d.data();
      if (data.feedback_message !== cleanMessage) return false;
      const created = data.created_at && data.created_at.toDate ? data.created_at.toDate() : null;
      return created && Date.now() - created.getTime() < 60 * 60 * 1000;
    });
    if (duplicate) {
      res.status(200).json({ ok: true, duplicate: true, reference: duplicate.data().feedback_reference });
      return;
    }
  }

  // ── Store ──────────────────────────────────────────────────────────────
  const settings = await getFeedbackSettings(db);
  const reference = await generateReference(db);
  const isVerified = Boolean(request);
  const status = (isVerified && settings.autoApproveVerified) ? FEEDBACK_STATUS.APPROVED : FEEDBACK_STATUS.NEW;

  const record = {
    feedback_reference: reference,
    feedback_category: category,
    feedback_type: config.label,
    customer_name: anonymous ? '' : finalName,
    customer_phone: cleanPhone,
    customer_email: finalEmail,
    rating: overall,
    product_quality_rating: productQuality,
    packaging_rating: packaging,
    delivery_rating: delivery,
    feedback_message: cleanMessage,
    details: sanitizedDetails,
    recommendation: recommendation === true ? true : (recommendation === false ? false : null),
    product_id: clean(productId, 120) || (finalProductIds[0] || null),
    product_ids: finalProductIds,
    product_name: clean(productName, MAX_NAME_LENGTH) || ((request && request.productNames && request.productNames[0]) || ''),
    order_id: finalOrderId,
    is_verified_purchase: isVerified,
    is_featured: false,
    is_anonymous: anonymous,
    attachment_urls: attachments,
    source_page: clean(sourcePage, 200) || (isVerified ? 'feedback-request' : 'unknown'),
    status,
    admin_reply: '',
    internal_notes: '',
    created_at: new Date(),
    updated_at: new Date(),
  };

  await db.collection(COLLECTION).doc(reference).set(record);

  // ── The request is now used ────────────────────────────────────────────
  if (request) {
    await markRequestSubmitted(db, request.id).catch((err) => {
      console.error('Could not mark the feedback request as submitted:', err);
    });
    // Link the review to the order, so the admin sees it at a glance.
    await db.collection('orders').doc(request.orderId).set({
      feedback_reference: reference,
      feedback_submitted_at: new Date(),
    }, { merge: true }).catch((err) => {
      console.error('Could not link the review to the order:', err);
    });
  }

  // ── Notifications ─────────────────────────────────────────────────────
  const feedbackEmail = renderFeedbackEmail({
    reference,
    category: config.label,
    rating: overall,
    message: cleanMessage,
    customer: {
      name: anonymous ? 'Anonymous' : finalName,
      email: finalEmail,
      phone: cleanPhone,
    },
    orderId: finalOrderId,
    sourcePage: record.source_page,
  }, { adminUrl: SITE.url + '/admin/feedback' });

  await sendNotification(db, {
    key: 'feedback_' + reference,
    type: NOTIFICATION_TYPE.FEEDBACK_RECEIVED,
    subject: feedbackEmail.subject,
    html: feedbackEmail.html,
    text: feedbackEmail.text,
  });

  if (!anonymous && finalEmail) {
    // A thank-you to the customer. It goes through the same notification
    // service as everything else, so it is logged, retried and never blocks
    // the response the browser is waiting for.
    await sendNotification(db, {
      key: `feedback_thanks_${reference}`,
      type: NOTIFICATION_TYPE.ORDER_FEEDBACK_REQUEST,
      to: finalEmail,
      subject: `Thank you for your feedback 💝 (${reference})`,
      html: `<p>Hi ${finalName},</p><p>Thank you for sharing your experience with Subwikha's Hub! Your feedback helps us make every gift more special.</p><p>Your reference: <strong>${reference}</strong></p><p>With love,<br>Subwikha's Hub - Where Memories Become Gifts</p>`,
      text: `Hi ${finalName},\n\nThank you for sharing your experience with Subwikha's Hub! Your feedback helps us make every gift more special.\n\nYour reference: ${reference}\n\nWith love,\nSubwikha's Hub - Where Memories Become Gifts`,
      useCustomerTemplate: true,
    });
  }

  res.status(200).json({ ok: true, reference, status });
}

// ── Public list ───────────────────────────────────────────────────────────
async function handlePublicList({ db, res, query }) {
  const ratingFilter = ratingOrNull(query.rating);
  const productId = clean(query.productId, 120) || null;
  const sort = query.sort === 'rating' ? 'rating' : 'newest';
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));
  const offset = Math.max(0, parseInt(query.offset, 10) || 0);

  const snap = await db.collection(COLLECTION)
    .where('status', '==', PUBLISHED_FEEDBACK_STATUS)
    .get();

  let reviews = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Only APPROVED reviews were read above; these filters narrow them further.
  reviews = reviews.filter((d) => {
    if (ratingFilter && d.rating !== ratingFilter) return false;
    if (productId) {
      const ids = Array.isArray(d.product_ids) ? d.product_ids : (d.product_id ? [d.product_id] : []);
      if (!ids.includes(productId)) return false;
    }
    return true;
  });

  reviews.sort((a, b) => {
    if (sort === 'rating') {
      const diff = (b.rating || 0) - (a.rating || 0);
      if (diff !== 0) return diff;
    }
    return (toMillis(b.created_at) || 0) - (toMillis(a.created_at) || 0);
  });

  const total = reviews.length;
  const page = reviews.slice(offset, offset + limit);

  res.status(200).json({
    ok: true,
    reviews: page.map(publicReview),
    total,
    hasMore: offset + page.length < total,
    offset,
    limit,
  });
}

// ── Public summary ────────────────────────────────────────────────────────
async function handleSummary({ db, res, query }) {
  const productId = clean(query.productId, 120) || null;

  const snap = await db.collection(COLLECTION)
    .where('status', '==', PUBLISHED_FEEDBACK_STATUS)
    .get();

  let docs = snap.docs.map((d) => d.data());

  if (productId) {
    docs = docs.filter((d) => {
      const ids = Array.isArray(d.product_ids) ? d.product_ids : (d.product_id ? [d.product_id] : []);
      return ids.includes(productId);
    });
  }

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let rated = 0;
  docs.forEach((d) => {
    // Fall back to details.productQuality so product feedback (no overall
    // rating) is still counted in the average and distribution.
    const r = parseInt(d.rating, 10) || parseInt(d.details?.productQuality, 10) || 0;
    if (r >= 1 && r <= 5) {
      distribution[r] += 1;
      sum += r;
      rated += 1;
    }
  });

  const featured = docs
    .filter((d) => d.is_featured === true)
    .sort((a, b) => (toMillis(b.created_at) || 0) - (toMillis(a.created_at) || 0))
    .slice(0, 6)
    .map(publicReview);

  res.status(200).json({
    ok: true,
    averageRating: rated ? Math.round((sum / rated) * 100) / 100 : 0,
    totalReviews: docs.length,
    verifiedCount: docs.filter((d) => d.is_verified_purchase === true).length,
    distribution,
    featured,
  });
}

// ── Verify a token ────────────────────────────────────────────────────────
async function handleVerify({ db, res, token }) {
  if (!token) {
    res.status(400).json({ ok: false, valid: false, error: 'This link is not valid.' });
    return;
  }
  const request = await findRequestByToken(db, token);
  const state = checkRequest(request);
  if (!state.valid) {
    res.status(200).json({ ok: true, valid: false, reason: state.reason });
    return;
  }
  res.status(200).json({
    ok: true,
    valid: true,
    customerName: request.customerName || '',
    orderId: request.orderId || '',
    productIds: request.productIds || [],
    productNames: request.productNames || [],
    expiresAt: toIso(request.expiresAt),
  });
}

// ── Admin ─────────────────────────────────────────────────────────────────
async function handleAdmin({ db, req, res, action, query, body }) {
  const reference = clean(query.ref, 120);

  // ── admin.list ──
  if (action === 'list' && req.method === 'GET') {
    const snap = await db.collection(COLLECTION).get();
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const statusFilter = query.status;
    const ratingFilter = ratingOrNull(query.rating);
    const search = (query.q || '').toString().trim().toLowerCase();

    const reviews = all.filter((d) => {
      if (statusFilter && statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (ratingFilter && d.rating !== ratingFilter) return false;
      if (search) {
        const haystack = ((d.feedback_reference || '') + ' ' + (d.customer_name || '') + ' ' + (d.order_id || '')).toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    reviews.sort((a, b) => (toMillis(b.created_at) || 0) - (toMillis(a.created_at) || 0));

    const rated = all.filter((d) => d.rating >= 1 && d.rating <= 5);
    const sum = rated.reduce((s, d) => s + d.rating, 0);

    res.status(200).json({
      ok: true,
      reviews: reviews.map(adminReview),
      stats: {
        total: all.length,
        averageRating: rated.length ? Math.round((sum / rated.length) * 100) / 100 : 0,
        pending: all.filter((d) => d.status === FEEDBACK_STATUS.NEW || d.status === FEEDBACK_STATUS.UNDER_REVIEW || d.status === FEEDBACK_STATUS.IN_PROGRESS).length,
        approved: all.filter((d) => d.status === FEEDBACK_STATUS.APPROVED).length,
        rejected: all.filter((d) => d.status === FEEDBACK_STATUS.REJECTED).length,
        featured: all.filter((d) => d.is_featured === true).length,
        verified: all.filter((d) => d.is_verified_purchase === true).length,
      },
      statuses: FEEDBACK_STATUS_ORDER,
    });
    return;
  }

  // ── admin.requests ──
  if (action === 'requests' && req.method === 'GET') {
    const snap = await db.collection(REQUESTS_COLLECTION).get();
    const requests = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (toMillis(b.sentAt) || 0) - (toMillis(a.sentAt) || 0));
    res.status(200).json({
      ok: true,
      requests: requests.map((r) => ({
        orderId: r.orderId,
        customerName: r.customerName || '',
        customerEmail: r.customerEmail || '',
        status: r.status,
        channel: r.channel,
        attempts: r.attempts || 1,
        lastError: r.lastError || '',
        sentAt: toIso(r.sentAt),
        expiresAt: toIso(r.expiresAt),
        submittedAt: toIso(r.submittedAt),
        reminderSentAt: toIso(r.reminderSentAt),
      })),
    });
    return;
  }

  // ── admin.settings ──
  if (action === 'settings') {
    if (req.method === 'GET') {
      res.status(200).json({ ok: true, settings: await getFeedbackSettings(db) });
      return;
    }
    if (req.method === 'PATCH' || req.method === 'POST') {
      const next = await setFeedbackSettings(db, body);
      res.status(200).json({ ok: true, settings: next });
      return;
    }
  }

  // ── admin.export ──
  if (action === 'export' && req.method === 'GET') {
    const snap = await db.collection(COLLECTION).get();
    const rows = snap.docs
      .map((d) => d.data())
      .sort((a, b) => (toMillis(a.created_at) || 0) - (toMillis(b.created_at) || 0));
    const header = ['Reference', 'Date', 'Category', 'Name', 'Phone', 'Email', 'Order ID', 'Overall', 'Product Quality', 'Packaging', 'Delivery', 'Recommendation', 'Verified', 'Featured', 'Status', 'Product', 'Message'];
    const lines = [header.map(csvCell).join(',')];
    rows.forEach((d) => {
      lines.push([
        d.feedback_reference, toIso(d.created_at), d.feedback_type || d.feedback_category,
        d.customer_name, d.customer_phone, d.customer_email, d.order_id,
        d.rating ?? '', d.product_quality_rating ?? '', d.packaging_rating ?? '', d.delivery_rating ?? '',
        d.recommendation === true ? 'Yes' : (d.recommendation === false ? 'No' : ''),
        d.is_verified_purchase ? 'Yes' : 'No', d.is_featured ? 'Yes' : 'No',
        d.status, d.product_name, d.feedback_message,
      ].map(csvCell).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="feedback-export.csv"');
    res.status(200).send(lines.join('\n') + '\n');
    return;
  }

  // ── admin.reminders - run the one-time nudge now ──
  if (action === 'reminders' && req.method === 'POST') {
    const summary = await sweepFeedbackReminders(db, {
      sendReminder: async (request, order, link) => {
        const firstName = String(request.customerName || '').trim().split(' ')[0] || 'there';
        const result = await sendNotification(db, {
          key: `feedback_reminder_${request.orderId}`,
          type: NOTIFICATION_TYPE.ORDER_FEEDBACK_REQUEST,
          to: request.customerEmail,
          subject: 'A gentle nudge about your Subwikha\'s Hub order 💝',
          html: `<p>Hi ${firstName},</p><p>We would still love to hear what you thought of your gift. It takes less than a minute, and every word goes straight to the people who made it.</p><p><a href="${link}">Share your feedback</a></p><p>Thank you for shopping with Subwikha's Hub - Where Memories Become Gifts.</p>`,
          text: `Hi ${firstName},\n\nWe would still love to hear what you thought of your gift. It takes less than a minute.\n\nShare your feedback: ${link}\n\nThank you for shopping with Subwikha's Hub - Where Memories Become Gifts.`,
          orderId: request.orderId,
          useCustomerTemplate: true,
        });
        if (!result.sent) {
          throw new Error(result.error || result.reason || 'The reminder could not be delivered.');
        }
      },
    });
    res.status(200).json(Object.assign({ ok: true }, summary));
    return;
  }

  // ── admin.request / admin.resend - invite a customer to review ──
  if ((action === 'request' || action === 'resend') && req.method === 'POST') {
    const result = await inviteCustomerToReview(db, body);
    res.status(result.ok ? 200 : (result.status || 400)).json(result);
    return;
  }

  // ── admin.<something> - one review ──
  if (!reference) {
    res.status(400).json({ ok: false, error: 'Which review?' });
    return;
  }

  if (action === 'status' && (req.method === 'PATCH' || req.method === 'POST')) {
    const status = String((body && body.status) || query.status || '').toUpperCase();
    if (!Object.values(FEEDBACK_STATUS).includes(status)) {
      res.status(400).json({ ok: false, error: 'Unknown status.' });
      return;
    }
    await db.collection(COLLECTION).doc(reference).set({ status, updated_at: new Date() }, { merge: true });
    res.status(200).json({ ok: true, reference, status });
    return;
  }

  if (action === 'featured' && (req.method === 'PATCH' || req.method === 'POST')) {
    const isFeatured = Boolean(body && body.isFeatured);
    await db.collection(COLLECTION).doc(reference).set({ is_featured: isFeatured, updated_at: new Date() }, { merge: true });
    res.status(200).json({ ok: true, reference, isFeatured });
    return;
  }

  if (action === 'reply' && (req.method === 'PATCH' || req.method === 'POST')) {
    const reply = clean((body && body.adminReply) || query.reply, 1000);
    await db.collection(COLLECTION).doc(reference).set({ admin_reply: reply, updated_at: new Date() }, { merge: true });
    res.status(200).json({ ok: true, reference, adminReply: reply });
    return;
  }

  if (action === 'notes' && (req.method === 'PATCH' || req.method === 'POST')) {
    const notes = clean((body && body.internalNotes) || query.notes, 1000);
    await db.collection(COLLECTION).doc(reference).set({ internal_notes: notes, updated_at: new Date() }, { merge: true });
    res.status(200).json({ ok: true, reference, internalNotes: notes });
    return;
  }

  if (action === 'get' && req.method === 'GET') {
    const snap = await db.collection(COLLECTION).doc(reference).get();
    if (!snap.exists) {
      res.status(404).json({ ok: false, error: 'That feedback no longer exists.' });
      return;
    }
    let request = null;
    const orderId = snap.data().order_id;
    if (orderId) {
      const reqSnap = await db.collection(REQUESTS_COLLECTION).doc(orderId).get();
      if (reqSnap.exists) request = { id: reqSnap.id, ...reqSnap.data() };
    }
    res.status(200).json({ ok: true, review: adminReview(snap), request });
    return;
  }

  if (action === 'delete' && req.method === 'DELETE') {
    await db.collection(COLLECTION).doc(reference).delete();
    res.status(200).json({ ok: true, reference, deleted: true });
    return;
  }

  res.status(404).json({ ok: false, error: 'Unknown admin action.' });
}

/**
 * Creates the feedback request for an order and emails the customer a link
 * that only works for them.
 *
 * The raw token lives in the email and nowhere else - the database only ever
 * holds its SHA-256 hash. Sending it again rotates the token, so the old link
 * stops working.
 */
async function inviteCustomerToReview(db, { orderId }) {
  const id = String(orderId || '').slice(0, 120);
  if (!id) return { ok: false, status: 400, error: 'Which order?' };

  const snap = await db.collection('orders').doc(id).get();
  if (!snap.exists) return { ok: false, status: 404, error: 'That order no longer exists.' };

  const order = snap.data();
  const to = String((order.customer && order.customer.email) || '').trim();
  if (!to) {
    return { ok: false, status: 400, error: 'This order has no email address - send the form by hand instead.' };
  }
  if (order.status !== 'delivered') {
    return {
      ok: false,
      status: 409,
      error: 'The review invitation goes out after the order is marked delivered.',
    };
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const single = items.length === 1 ? items[0] : null;

  const { token, expiresAt, attempts } = await createFeedbackRequest(db, {
    order: Object.assign({}, order, { orderId: id }),
  });

  const firstName = String(order.customer.name || '').trim().split(' ')[0] || '';
  const link = feedbackUrl(token);
  const productName = single ? single.name : (items.length ? items.length + ' gifts' : '');

  // The first invitation for an order is keyed on the order id, so a repeated
  // trigger sends exactly one email. A deliberate re-send gets its own key,
  // and really does go out again.
  const key = attempts > 1 ? `feedback_request_${id}_r${attempts}` : `feedback_request_${id}`;

  const result = await sendFeedbackRequest(db, {
    to,
    name: firstName,
    orderId: id,
    productName,
    feedbackUrl: link,
    key,
  });

  const sent = Boolean(result.sent);

  await db.collection(REQUESTS_COLLECTION).doc(id).set({
    lastError: sent ? null : (result.error || result.reason || 'The customer email could not be delivered'),
    deliveryStatus: sent ? 'SENT' : 'FAILED',
  }, { merge: true });

  return {
    ok: true,
    sent,
    to,
    orderId: id,
    // The personal link, returned to the ADMIN only. The raw token is never
    // stored - only its hash - so this is the one and only time the link
    // exists in a form that can be copied. If it is lost, re-send to make a
    // new one (which retires the old link).
    link,
    expiresAt: toIso(expiresAt),
    error: sent ? undefined : (result.error || result.reason || 'The customer email could not be delivered - check the notification settings.'),
  };
}

// A reference that is not already taken.
async function generateReference(db) {
  for (let i = 0; i < 5; i++) {
    const reference = generateFeedbackReference();
    const snap = await db.collection(COLLECTION).doc(reference).get();
    if (!snap.exists) return reference;
  }
  return 'FB-' + Date.now().toString(36).toUpperCase();
}
