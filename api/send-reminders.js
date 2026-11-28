import admin from 'firebase-admin';
import { runLeadSweep } from '../src/lib/server/leadSweep.js';
import { sweepFeedbackReminders } from '../src/lib/server/feedbackRequests.js';
import { sendNotification } from '../src/lib/server/emailService.js';
import { NOTIFICATION_TYPE } from '../src/lib/emailConfig.js';
import { SITE } from '../src/data/site.js';

const EMAILJS_SERVICE_ID = 'service_tq7y4u2';
const EMAILJS_TEMPLATE_ID = 'template_wd6f6bw';
const EMAILJS_PUBLIC_KEY = 'kmmr3Ac8anXDDcvyn';

function getDb() {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  return admin.firestore();
}

function dateNDaysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// This function is triggered daily by Vercel Cron (see vercel.json). It does three
// things: it sends a reminder email exactly 7 days before a saved gift date
// (recurring reminders roll forward a year instead of being marked notified,
// since there is no other scheduler in this project), it runs the checkout-lead
// sweep — marking stale checkouts abandoned, purging old unconverted leads and
// emailing the daily summary, and it sends the one-time review nudge to
// customers whose order was delivered a few days ago and who have not reviewed
// yet.
//
// All three jobs share this one cron because Vercel's Hobby plan allows only
// 12 serverless functions per deployment.
export default async function handler(req, res) {
  // This endpoint sends real email to real customers, so it should not be
  // callable by anyone who finds the URL. If `CRON_SECRET` is set in the
  // environment, the caller must present it; without it the endpoint stays
  // open so the Vercel cron keeps working out of the box.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers['x-cron-secret'] !== secret) {
    res.status(401).json({ ok: false, error: 'Not authorised.' });
    return;
  }

  try {
    const db = getDb();

    // ── The checkout-lead sweep ──────────────────────────────────────────
    let sweep = null;
    try {
      sweep = await runLeadSweep(db);
    } catch (err) {
      // The sweep must never stop the reminders.
      console.error('The lead sweep failed:', err);
    }

    // ── The one-time review nudge ───────────────────────────────────────
    let reviews = null;
    try {
      reviews = await sweepFeedbackReminders(db, {
        sendReminder: async (request, order, link) => {
          const firstName = String(request.customerName || '').trim().split(' ')[0] || 'there';
          const result = await sendNotification(db, {
            key: `feedback_reminder_${request.orderId}`,
            type: NOTIFICATION_TYPE.ORDER_FEEDBACK_REQUEST,
            to: request.customerEmail,
            subject: 'A gentle nudge about your Subwikha\'s Hub order 💝',
            html: `<p>Hi ${firstName},</p><p>We would still love to hear what you thought of your gift. It takes less than a minute, and every word goes straight to the people who made it.</p><p><a href="${link}">Share your feedback</a></p><p>Thank you for shopping with Subwikha's Hub — Where Memories Become Gifts.</p>`,
            text: `Hi ${firstName},\n\nWe would still love to hear what you thought of your gift. It takes less than a minute.\n\nShare your feedback: ${link}\n\nThank you for shopping with Subwikha's Hub — Where Memories Become Gifts.`,
            orderId: request.orderId,
            useCustomerTemplate: true,
          });
          if (!result.sent) {
            throw new Error(result.error || result.reason || 'The reminder could not be delivered.');
          }
        },
      });
    } catch (err) {
      // The review nudge must never stop the gift reminders.
      console.error('The feedback reminder sweep failed:', err);
    }

    const snap = await db.collection('reminders').where('notified', '==', false).get();

    const targetDate = dateNDaysFromNow(7);
    const targetMonthDay = targetDate.slice(5);

    let sent = 0;
    for (const docSnap of snap.docs) {
      const r = docSnap.data();
      const isMatch = r.recurringYearly ? r.date.slice(5) === targetMonthDay : r.date === targetDate;
      if (!isMatch) continue;

      await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            name: r.name,
            email: r.email,
            subject: `Reminder: ${r.occasion} is coming up!`,
            message: `Hi ${r.name}, just a friendly reminder that ${r.occasion} is coming up on ${r.date}. Visit Subwikha's Hub for the perfect handcrafted gift: ${SITE.url}/shop`,
          },
        }),
      });

      if (r.recurringYearly) {
        const next = new Date(r.date);
        next.setFullYear(next.getFullYear() + 1);
        await docSnap.ref.update({ date: next.toISOString().slice(0, 10) });
      } else {
        await docSnap.ref.update({ notified: true });
      }
      sent++;
    }

    res.status(200).json({ ok: true, sent, sweep, reviews });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
