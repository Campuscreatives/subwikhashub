// Server-only: the feedback REQUEST lifecycle.
//
// A "feedback request" is the invitation we send a customer after their order
// is delivered, and the token that proves the invitation belongs to them.
//
// The security model:
//   • the raw token is generated once, put in the email link, and NEVER stored;
//   • only its SHA-256 hash is written to the database, so a leaked database
//     cannot be turned back into working links;
//   • a token expires (default 30 days) and can be revoked by the admin;
//   • one request per order (the document id IS the order id), so a customer
//     can never be asked twice by the same mechanism;
//   • "resend" rotates the token - the old link stops working, a new one is
//     emailed. That is the only way to resend without storing the raw token.
//
// Lives in src/lib/server/ so it is never pulled into the browser bundle.
import crypto from 'node:crypto';
import admin from 'firebase-admin';
import {
  DEFAULT_FEEDBACK_SETTINGS,
  FEEDBACK_CHANNEL,
  FEEDBACK_REQUESTS_COLLECTION,
  FEEDBACK_REQUEST_STATUS,
  FEEDBACK_SETTINGS_COLLECTION,
  FEEDBACK_SETTINGS_DOC,
} from '../feedback.js';
import { SITE } from '../../data/site.js';

/** A fresh, unguessable token. Shown to the customer once, in the link. */
export function generateFeedbackToken() {
  return crypto.randomBytes(32).toString('base64url');
}

/** What we actually store: a one-way hash of the token. */
export function hashFeedbackToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

/** The link the customer opens. */
export function feedbackUrl(token) {
  return `${SITE.url}/feedback?token=${encodeURIComponent(token)}`;
}

/** The admin-editable settings, merged over the defaults. */
export async function getFeedbackSettings(db) {
  let saved = {};
  try {
    const snap = await db.collection(FEEDBACK_SETTINGS_COLLECTION).doc(FEEDBACK_SETTINGS_DOC).get();
    if (snap.exists()) saved = snap.data() || {};
  } catch (err) {
    console.error('Could not read the feedback settings:', err);
  }
  return {
    ...DEFAULT_FEEDBACK_SETTINGS,
    ...saved,
    reminderDays: Math.max(0, Math.min(60, parseInt(saved.reminderDays, 10) || DEFAULT_FEEDBACK_SETTINGS.reminderDays)),
    tokenExpiryDays: Math.max(1, Math.min(365, parseInt(saved.tokenExpiryDays, 10) || DEFAULT_FEEDBACK_SETTINGS.tokenExpiryDays)),
    remindersEnabled: saved.remindersEnabled !== false,
    autoApproveVerified: saved.autoApproveVerified !== false,
  };
}

export async function setFeedbackSettings(db, patch) {
  const current = await getFeedbackSettings(db);
  const next = {
    ...current,
    ...(patch.remindersEnabled !== undefined ? { remindersEnabled: Boolean(patch.remindersEnabled) } : {}),
    ...(patch.autoApproveVerified !== undefined ? { autoApproveVerified: Boolean(patch.autoApproveVerified) } : {}),
    ...(patch.reminderDays !== undefined ? { reminderDays: Math.max(0, Math.min(60, parseInt(patch.reminderDays, 10) || 0)) } : {}),
    ...(patch.tokenExpiryDays !== undefined ? { tokenExpiryDays: Math.max(1, Math.min(365, parseInt(patch.tokenExpiryDays, 10) || 30)) } : {}),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await db.collection(FEEDBACK_SETTINGS_COLLECTION).doc(FEEDBACK_SETTINGS_DOC).set(next, { merge: true });
  return next;
}

/**
 * Creates (or re-arms) the request for an order.
 *
 * `token` is the RAW token - it goes into the email link and is hashed here.
 * The raw value is never written to the database.
 */
export async function createFeedbackRequest(db, { order, token, channel = FEEDBACK_CHANNEL.EMAIL }) {
  const settings = await getFeedbackSettings(db);
  const raw = token || generateFeedbackToken();
  const expiresAt = new Date(Date.now() + settings.tokenExpiryDays * 24 * 60 * 60 * 1000);
  const now = admin.firestore.FieldValue.serverTimestamp();

  // Re-issuing a request ROTATES the token: the old link stops working and a
  // new one is emailed. That is the only way to re-send without ever storing
  // the raw token.
  const existingSnap = await db.collection(FEEDBACK_REQUESTS_COLLECTION).doc(order.orderId).get();
  const previous = existingSnap.exists ? existingSnap.data() : {};
  const attempts = (previous.attempts || 0) + 1;

  const items = Array.isArray(order.items) ? order.items : [];
  const record = {
    orderId: order.orderId,
    customerName: order.customer?.name || '',
    customerEmail: order.customer?.email || '',
    customerPhone: order.customer?.phone || '',
    productIds: items.map(i => i.slug).filter(Boolean),
    productNames: items.map(i => i.name).filter(Boolean),
    tokenHash: hashFeedbackToken(raw),
    status: FEEDBACK_REQUEST_STATUS.SENT,
    channel,
    deliveryStatus: 'SENT',
    attempts,
    lastError: null,
    sentAt: now,
    expiresAt,
    submittedAt: null,
    reminderSentAt: null,
    createdAt: previous.createdAt || now,
    updatedAt: now,
  };

  // The document id is the order id - one request per order, ever.
  await db.collection(FEEDBACK_REQUESTS_COLLECTION).doc(order.orderId).set(record, { merge: true });

  return { requestId: order.orderId, token: raw, expiresAt, settings, attempts };
}

/** The request a raw token belongs to, or null. */
export async function findRequestByToken(db, rawToken) {
  if (!rawToken) return null;
  const hash = hashFeedbackToken(rawToken);
  const snap = await db.collection(FEEDBACK_REQUESTS_COLLECTION)
    .where('tokenHash', '==', hash)
    .limit(1)
    .get();
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

/**
 * Checks a token and says whether it may still be used.
 *
 * Returns `{ valid: true, request }` or `{ valid: false, reason }`.
 */
export function checkRequest(request, now = Date.now()) {
  if (!request) return { valid: false, reason: 'This link is not valid.' };
  if (request.status === FEEDBACK_REQUEST_STATUS.REVOKED) {
    return { valid: false, reason: 'This feedback link has been withdrawn.' };
  }
  if (request.status === FEEDBACK_REQUEST_STATUS.SUBMITTED) {
    return { valid: false, reason: 'You have already reviewed this order.' };
  }
  const expires = request.expiresAt?.toDate?.() || (request.expiresAt ? new Date(request.expiresAt) : null);
  if (expires && expires.getTime() < now) {
    return { valid: false, reason: 'This link has expired - please contact us and we will send a new one.' };
  }
  return { valid: true, request };
}

/** Marks a request as used by the customer. */
export async function markRequestSubmitted(db, requestId) {
  await db.collection(FEEDBACK_REQUESTS_COLLECTION).doc(requestId).set({
    status: FEEDBACK_REQUEST_STATUS.SUBMITTED,
    submittedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });
}

/**
 * The one-time reminder.
 *
 * A customer who has not reviewed gets ONE email, `reminderDays` after the
 * order was delivered - never for a cancelled or undelivered order, never
 * twice, and never once they have already reviewed.
 *
 * Runs from the daily cron (api/send-reminders.js), not from a timer that
 * dies with the serverless instance.
 */
export async function sweepFeedbackReminders(db, { sendReminder } = {}) {
  const settings = await getFeedbackSettings(db);
  if (!settings.remindersEnabled || settings.reminderDays <= 0) {
    return { remindersSent: 0, skipped: 0, disabled: true };
  }

  const now = Date.now();
  const cutoff = now - settings.reminderDays * 24 * 60 * 60 * 1000;

  const requestsSnap = await db.collection(FEEDBACK_REQUESTS_COLLECTION).get();
  const requests = requestsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const pending = requests.filter((r) => (
    !r.submittedAt
    && !r.reminderSentAt
    && r.status === FEEDBACK_REQUEST_STATUS.SENT
    && r.customerEmail
  ));
  if (!pending.length) return { remindersSent: 0, skipped: 0 };

  let sent = 0;
  let skipped = 0;

  for (const request of pending) {
    // The order must still be delivered (and not cancelled) to deserve a nudge.
    let order = null;
    try {
      const snap = await db.collection('orders').doc(request.orderId).get();
      if (snap.exists) order = snap.data();
    } catch (err) {
      console.error('Could not read the order for a reminder:', err);
    }
    if (!order || order.status !== 'delivered') { skipped++; continue; }

    // When was it delivered? The order's delivered stamp, else the last update.
    const deliveredAt = (order.deliveredAt?.toDate?.() || order.updatedAt?.toDate?.() || order.createdAt?.toDate?.());
    const deliveredMs = deliveredAt ? deliveredAt.getTime() : null;
    if (!deliveredMs || deliveredMs > cutoff) { skipped++; continue; }

    // The link has to still work.
    const expires = request.expiresAt?.toDate?.() || (request.expiresAt ? new Date(request.expiresAt) : null);
    if (expires && expires.getTime() < now) { skipped++; continue; }

    // The raw token was never stored, so the reminder carries a FRESH link:
    // the token is rotated here and the new one goes out in the email. The
    // customer's old link stops working, which is exactly what we want -
    // there is only ever one live link per order.
    let link;
    try {
      const { token } = await createFeedbackRequest(db, {
        order: { ...order, orderId: request.orderId },
      });
      link = feedbackUrl(token);
    } catch (err) {
      console.error('Could not rotate the feedback token for the reminder:', err);
      skipped++;
      continue;
    }

    if (sendReminder) {
      try {
        await sendReminder(request, order, link);
        sent++;
      } catch (err) {
        console.error('The feedback reminder failed:', err);
        await db.collection(FEEDBACK_REQUESTS_COLLECTION).doc(request.id).set({
          lastError: String(err?.message || err).slice(0, 300),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
        skipped++;
        continue;
      }
    }

    await db.collection(FEEDBACK_REQUESTS_COLLECTION).doc(request.id).set({
      reminderSentAt: admin.firestore.FieldValue.serverTimestamp(),
      reminderAttempts: (request.reminderAttempts || 0) + 1,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  }

  return { remindersSent: sent, skipped };
}
