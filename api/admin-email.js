import { getDb } from '../src/lib/server/orderCreation.js';
import {
  sendNotification,
  resolveEmailSettings,
  retryNotification,
} from '../src/lib/server/emailService.js';
import { renderTestEmail } from '../src/lib/server/emailTemplates.js';
import { requireAdmin } from '../src/lib/server/adminAuth.js';
import { NOTIFICATION_TYPE } from '../src/lib/emailConfig.js';

/**
 * The admin panel's email actions, in ONE endpoint.
 *
 * Vercel's Hobby plan allows only 12 serverless functions per deployment, and
 * this project was at the edge of that limit — so the two small email
 * endpoints (send a test email / retry a failed one) live here together,
 * picked by an `action` in the body.
 *
 * Both actions are admin-only: the caller sends their Firebase ID token and
 * the server verifies it before doing anything.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const adminUser = await requireAdmin(req);
  if (!adminUser) {
    res.status(401).json({ ok: false, error: 'Not authorised.' });
    return;
  }

  const { action, key } = req.body || {};

  try {
    // ── Retry a notification that failed ─────────────────────────────────
    if (action === 'retry') {
      if (!key) {
        res.status(400).json({ ok: false, error: 'Which notification?' });
        return;
      }
      const db = getDb();
      const result = await retryNotification(db, String(key).slice(0, 200));
      if (result.sent) {
        res.status(200).json({ ok: true, sent: true });
        return;
      }
      res.status(502).json({
        ok: false,
        error: result.error || result.reason || 'The notification could not be re-sent.',
      });
      return;
    }

    // ── Send the test email ──────────────────────────────────────────────
    if (action === 'test' || !action) {
      const db = getDb();
      const settings = await resolveEmailSettings(db);

      if (!settings.adminEmail) {
        res.status(400).json({
          ok: false,
          error: 'No notification address yet — set one (or the ADMIN_NOTIFICATION_EMAIL environment variable) first.',
        });
        return;
      }

      const email = renderTestEmail({ to: settings.adminEmail });
      const result = await sendNotification(db, {
        // A unique key per test, so each test really sends.
        key: `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: NOTIFICATION_TYPE.TEST,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });

      if (result.sent) {
        res.status(200).json({ ok: true, sent: true, to: settings.adminEmail });
        return;
      }
      res.status(502).json({
        ok: false,
        error: result.error || result.reason || 'The email could not be sent. Check the provider settings.',
      });
      return;
    }

    res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    console.error('admin-email failed:', err);
    res.status(500).json({ ok: false, error: 'The request failed.' });
  }
}
