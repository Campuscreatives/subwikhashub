// The checkout-lead housekeeping job — server-only.
//
// Lives in src/lib/server/ rather than api/ so it can be called from the
// nightly cron function alongside the gift reminders: Vercel's Hobby plan
// allows only 12 serverless functions per deployment, so the number of api/
// files is kept deliberately small.
//
// It does three things:
//   1. Marks checkouts that have sat untouched for longer than the configured
//      inactivity window as ABANDONED — and only those. A payment that is
//      simply still pending is never called abandoned.
//   2. Deletes the details of leads that never converted once they are older
//      than the retention window, so a customer's details aren't kept forever.
//   3. Sends the daily summary of abandoned checkouts (optional — switchable
//      in the email settings), so the shop knows who to follow up with.
//
// The inactivity window and the retention period are configurable in the
// admin panel (/admin/leads).
import { sweepCheckoutLeads } from './leads.js';
import { sendNotification, resolveEmailSettings } from './emailService.js';
import { renderLeadsSummaryEmail } from './emailTemplates.js';
import { NOTIFICATION_TYPE } from '../emailConfig.js';
import {
  CHECKOUT_STATUS,
  PAYMENT_STATUS,
  CHECKOUT_SETTINGS_COLLECTION,
  CHECKOUT_SETTINGS_DOC,
  DEFAULT_LEAD_SETTINGS,
} from '../checkoutLeads.js';
import { SITE } from '../../data/site.js';

/**
 * Runs the sweep and (optionally) emails the daily summary.
 * Never throws — a failure here must not break the rest of the cron.
 */
export async function runLeadSweep(db) {
  let settings = { ...DEFAULT_LEAD_SETTINGS };
  try {
    const snap = await db.collection(CHECKOUT_SETTINGS_COLLECTION).doc(CHECKOUT_SETTINGS_DOC).get();
    if (snap.exists()) settings = { ...DEFAULT_LEAD_SETTINGS, ...snap.data() };
  } catch (err) {
    console.error('Could not read the lead settings:', err);
  }

  const summary = await sweepCheckoutLeads(db, settings);
  console.log('Lead sweep:', summary);

  // ── The daily abandoned-checkout summary ──────────────────────────────
  // The key includes the date, so one summary goes out per day however often
  // the cron runs.
  try {
    const emailSettings = await resolveEmailSettings(db);
    if (emailSettings.abandonedSummaryEnabled && emailSettings.adminEmail) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const snap = await db.collection('checkoutLeads')
        .where('checkoutStatus', '==', CHECKOUT_STATUS.ABANDONED)
        .limit(100)
        .get();
      const leads = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(l => {
          const at = l.updatedAt?.toDate?.() || l.createdAt?.toDate?.();
          return at && at >= since && l.paymentStatus !== PAYMENT_STATUS.SUCCESS;
        })
        .map(l => ({
          leadId: l.leadId || l.id,
          name: l.customer?.name || '—',
          phone: l.customer?.phone || '',
          value: Number(l.grandTotal) || 0,
        }));

      if (leads.length > 0) {
        const date = new Date().toISOString().slice(0, 10);
        const email = renderLeadsSummaryEmail({
          date,
          leads,
          totalValue: leads.reduce((s, l) => s + l.value, 0),
          window: '24 hours',
        }, { adminUrl: `${SITE.url}/admin/leads` });
        await sendNotification(db, {
          key: `leads_summary_${date}`,
          type: NOTIFICATION_TYPE.LEADS_ABANDONED_SUMMARY,
          subject: email.subject,
          html: email.html,
          text: email.text,
        });
      }
    }
  } catch (err) {
    // A summary problem must never fail the sweep.
    console.error('Could not send the abandoned-checkout summary:', err);
  }

  return summary;
}
