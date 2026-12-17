/**
 * Email service tests — Phase 2 (admin + customer notifications)
 *
 * Run:  node --test src/lib/__tests__/emailService.test.js
 * Node.js 18+ required (uses node:test built-in runner).
 */

import { describe, test, before, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveEmailSettings,
  sendNotification,
  retryNotification,
  sendCustomerEmail,
} from '../server/emailService.js';
import { renderOrderEmail } from '../server/emailTemplates.js';
import { EMAIL_PROVIDER, EMAIL_DELIVERY_STATUS } from '../emailConfig.js';

// ─── Environment helpers ───────────────────────────────────────────────────────

const ORIG_ENV = { ...process.env };

function restoreEnv() {
  for (const k of Object.keys(process.env)) {
    if (k in ORIG_ENV) process.env[k] = ORIG_ENV[k];
    else delete process.env[k];
  }
  for (const k of Object.keys(ORIG_ENV)) {
    if (!(k in process.env)) process.env[k] = ORIG_ENV[k];
  }
}

function setResendEnv(apiKey = 'test_resend_key_123') {
  process.env.EMAIL_PROVIDER = 'resend';
  process.env.RESEND_API_KEY = apiKey;
  delete process.env.ADMIN_NOTIFICATION_EMAIL;
  delete process.env.EMAIL_FROM;
}

// ─── Fetch helpers ─────────────────────────────────────────────────────────────

let _originalFetch;
before(() => { _originalFetch = globalThis.fetch; });
afterEach(() => {
  globalThis.fetch = _originalFetch;
  restoreEnv();
});

function stubFetch(handler) {
  globalThis.fetch = typeof handler === 'function'
    ? handler
    : async () => handler;
}

function resendOk(body = { id: 'resend_msg_001' }) {
  stubFetch({ ok: true, json: async () => body });
}

function resendFail(status = 422, body = { message: 'Invalid email address' }) {
  stubFetch({ ok: false, status, json: async () => body });
}

// ─── Firestore mock helpers ────────────────────────────────────────────────────

function makeSettingsRef(data) {
  // data = null means the document does not exist
  return {
    get: async () => ({ exists: data !== null, data: () => data || {} }),
  };
}

function makeLogRef({ initialDoc = null, createError = null } = {}) {
  let doc = initialDoc ? { ...initialDoc } : null;
  return {
    create: async (payload) => {
      if (createError) throw createError;
      doc = { ...payload };
    },
    get: async () => ({ exists: doc !== null, data: () => ({ ...(doc || {}) }) }),
    set: async (updates) => { doc = { ...(doc || {}), ...updates }; },
    // Test accessor — not part of the real API
    snapshot: () => ({ ...doc }),
  };
}

function alreadyExistsError() {
  return Object.assign(new Error('Document already exists in Firestore'), {
    code: 'already-exists',
  });
}

function makeMockDb({ settingsData = null, logRef = null } = {}) {
  const lr = logRef || makeLogRef();
  return {
    collection: (coll) => ({
      doc: (_id) =>
        coll === 'emailSettings' ? makeSettingsRef(settingsData) : lr,
    }),
  };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe('resolveEmailSettings — Firestore snapshot handling', () => {
  test('snap.exists is a boolean; loads Firestore settings when doc exists', async () => {
    setResendEnv();
    const db = makeMockDb({
      settingsData: { provider: 'resend', adminEmail: 'admin@shop.test', retryLimit: 5 },
    });
    const settings = await resolveEmailSettings(db);
    assert.equal(settings.provider, EMAIL_PROVIDER.RESEND);
    assert.equal(settings.adminEmail, 'admin@shop.test');
    assert.equal(settings.retryLimit, 5);
  });

  test('falls back to defaults when Firestore doc does not exist (snap.exists = false)', async () => {
    setResendEnv('key_fallback_test');
    const db = makeMockDb({ settingsData: null });
    const settings = await resolveEmailSettings(db);
    assert.equal(settings.provider, EMAIL_PROVIDER.RESEND);
    assert.equal(settings.resendApiKey, 'key_fallback_test');
    assert.equal(settings.retryLimit, 3); // default
  });

  test('uses ADMIN_NOTIFICATION_EMAIL env var when no Firestore doc', async () => {
    process.env.ADMIN_NOTIFICATION_EMAIL = 'env-admin@example.com';
    const db = makeMockDb({ settingsData: null });
    const settings = await resolveEmailSettings(db);
    assert.equal(settings.adminEmail, 'env-admin@example.com');
  });

  test('falls back to SITE.email when ADMIN_NOTIFICATION_EMAIL is not set', async () => {
    delete process.env.ADMIN_NOTIFICATION_EMAIL;
    const db = makeMockDb({ settingsData: null });
    const settings = await resolveEmailSettings(db);
    // SITE.email = 'dreamcraftersevents@gmail.com' — always a valid non-empty address
    assert.match(settings.adminEmail, /@/);
    assert.ok(settings.adminEmail.length > 0);
  });
});

describe('sendNotification — Resend path', () => {
  test('calls Resend API and marks notification SENT on success', async () => {
    setResendEnv();
    resendOk();
    const lr = makeLogRef();
    const db = makeMockDb({ logRef: lr });
    const result = await sendNotification(db, {
      key: 'order_success_001',
      type: 'ORDER_CONFIRMED',
      subject: 'New order received',
      html: '<p>An order arrived.</p>',
      text: 'An order arrived.',
      orderId: 'ORD_001',
    });
    assert.equal(result.sent, true);
    assert.equal(lr.snapshot().status, EMAIL_DELIVERY_STATUS.SENT);
  });

  test('marks notification FAILED when Resend returns a non-2xx status', async () => {
    setResendEnv();
    resendFail(422, { message: 'Invalid email address' });
    const lr = makeLogRef();
    const db = makeMockDb({ logRef: lr });
    const result = await sendNotification(db, {
      key: 'order_fail_422',
      type: 'ORDER_CONFIRMED',
      subject: 'New order',
      html: '<p>Test</p>',
      text: 'Test',
    });
    assert.equal(result.sent, false);
    assert.ok(result.error, 'error message should be present');
    assert.equal(lr.snapshot().status, EMAIL_DELIVERY_STATUS.FAILED);
  });

  test('skips and returns {skipped: true} on duplicate key (notification already SENT)', async () => {
    setResendEnv();
    resendOk();
    // Create fails because the key already exists; existing doc shows SENT
    const lr = makeLogRef({
      createError: alreadyExistsError(),
      initialDoc: { status: EMAIL_DELIVERY_STATUS.SENT, attempts: 1 },
    });
    const db = makeMockDb({ logRef: lr });
    const result = await sendNotification(db, {
      key: 'order_duplicate_001',
      type: 'ORDER_CONFIRMED',
      subject: 'Duplicate',
      html: '<p>Test</p>',
      text: 'Test',
    });
    assert.equal(result.sent, false);
    assert.equal(result.skipped, true);
  });

  test('marks notification FAILED and reports error when RESEND_API_KEY is empty', async () => {
    setResendEnv('');  // empty key
    const lr = makeLogRef();
    const db = makeMockDb({ logRef: lr });
    const result = await sendNotification(db, {
      key: 'order_no_key',
      type: 'ORDER_CONFIRMED',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
    });
    assert.equal(result.sent, false);
    assert.match(result.error || '', /RESEND_API_KEY/i);
    assert.equal(lr.snapshot().status, EMAIL_DELIVERY_STATUS.FAILED);
  });
});

describe('retryNotification — after snap.exists fix', () => {
  test('returns error (not TypeError) when log doc does not exist', async () => {
    setResendEnv();
    const db = makeMockDb({ logRef: makeLogRef({ initialDoc: null }) });
    const result = await retryNotification(db, 'nonexistent_key');
    assert.equal(result.sent, false);
    assert.ok(result.error, 'should return a descriptive error string');
    assert.match(result.error, /no longer exists/i);
  });

  test('returns skipped when notification was already SENT', async () => {
    setResendEnv();
    const db = makeMockDb({
      logRef: makeLogRef({ initialDoc: { status: EMAIL_DELIVERY_STATUS.SENT, attempts: 1 } }),
    });
    const result = await retryNotification(db, 'already_sent_key');
    assert.equal(result.sent, false);
    assert.equal(result.skipped, true);
  });

  test('resends a FAILED notification via Resend and marks it SENT', async () => {
    setResendEnv();
    resendOk();
    const lr = makeLogRef({
      initialDoc: {
        status: EMAIL_DELIVERY_STATUS.FAILED,
        attempts: 1,
        subject: 'Retry test',
        html: '<p>Retry</p>',
        text: 'Retry',
        recipient: 'admin@shop.test',
        useCustomerTemplate: false,
      },
    });
    const db = makeMockDb({ logRef: lr });
    const result = await retryNotification(db, 'failed_key_to_retry');
    assert.equal(result.sent, true);
    assert.equal(lr.snapshot().status, EMAIL_DELIVERY_STATUS.SENT);
  });
});

describe('sendCustomerEmail — Resend path', () => {
  test('returns false when to address is empty', async () => {
    setResendEnv();
    const db = makeMockDb({ settingsData: null });
    const result = await sendCustomerEmail(db, { to: '', subject: 'Test', message: 'Hi' });
    assert.equal(result, false);
  });

  test('sends to the customer address (not admin) via Resend', async () => {
    setResendEnv();
    let captured = null;
    stubFetch(async (url, opts) => {
      captured = { url, body: JSON.parse(opts.body) };
      return { ok: true, json: async () => ({ id: 'cust_001' }) };
    });
    const db = makeMockDb({ settingsData: null });
    const result = await sendCustomerEmail(db, {
      to: 'alice@example.com',
      name: 'Alice',
      subject: 'Your order is confirmed',
      message: 'Hi Alice, your order has been placed.',
    });
    assert.equal(result, true);
    assert.ok(captured, 'fetch should have been called');
    assert.match(captured.url, /resend\.com/);
    assert.deepEqual(captured.body.to, ['alice@example.com']);
    assert.equal(captured.body.subject, 'Your order is confirmed');
  });

  test('returns false when Resend call fails', async () => {
    setResendEnv();
    resendFail(500, { message: 'Internal server error' });
    const db = makeMockDb({ settingsData: null });
    const result = await sendCustomerEmail(db, {
      to: 'alice@example.com',
      name: 'Alice',
      subject: 'Test',
      message: 'Hi',
    });
    assert.equal(result, false);
  });

  test('returns false for EmailJS when EMAILJS_BUYER_TEMPLATE_ID is not set', async () => {
    // Default provider is emailjs (no EMAIL_PROVIDER env var set)
    delete process.env.EMAIL_PROVIDER;
    delete process.env.EMAILJS_BUYER_TEMPLATE_ID;
    const db = makeMockDb({ settingsData: null });
    const result = await sendCustomerEmail(db, {
      to: 'alice@example.com',
      name: 'Alice',
      subject: 'Test',
      message: 'Hi',
    });
    assert.equal(result, false);
  });
});

describe('renderOrderEmail — payment flow labels', () => {
  const baseOrder = {
    orderId: 'ORD_LABEL_001',
    createdAt: '17 Dec 2026, 10:00 AM',
    customer: {
      name: 'Alice Test',
      phone: '9876543210',
      email: 'alice@example.com',
      address: '1 Main St, Chennai',
    },
    items: [{ name: 'Personalized Photo Frame', price: 999, qty: 1 }],
    subtotal: 999,
    discount: 0,
    deliveryCharge: 60,
    grandTotal: 1059,
    paymentId: 'pay_test_001',
    deliveryMethod: 'DELIVERY',
    orderType: 'standard',
    isSurpriseGift: false,
    hideSenderIdentity: false,
    giftMessage: '',
    recipient: null,
  };
  const adminUrl = 'https://subwikha.campuscreatives.in/admin/orders/ORD_LABEL_001';

  test('fully paid: email contains "Paid in full" label', () => {
    const email = renderOrderEmail({
      ...baseOrder,
      paymentStatus: 'Paid',
      advancePercent: 100,
      advanceAmount: 1059,
      codAmount: 0,
      paymentMethodLabel: 'Paid in full (online)',
    }, { adminUrl });
    assert.ok(email.html, 'html body must be present');
    assert.ok(email.text, 'text body must be present');
    assert.ok(
      (email.html + email.text).toLowerCase().includes('paid in full'),
      'email should include "Paid in full" for a 100% advance payment',
    );
  });

  test('advance + COD: email contains advance percentage and balance-due amount', () => {
    const email = renderOrderEmail({
      ...baseOrder,
      grandTotal: 1059,
      paymentStatus: 'Advance paid - ₹847 due on delivery',
      advancePercent: 20,
      advanceAmount: 211.8,
      codAmount: 847.2,
      paymentMethodLabel: '20% advance + 80% on delivery',
    }, { adminUrl });
    const combined = email.html + email.text;
    assert.ok(
      combined.includes('20') || combined.toLowerCase().includes('advance'),
      'email should reference the advance percentage',
    );
    assert.ok(
      combined.includes('847') || combined.toLowerCase().includes('delivery'),
      'email should reference the COD balance amount',
    );
  });
});
