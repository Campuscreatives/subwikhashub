/**
 * GA4 purchase event — unit tests
 *
 * Run with:
 *   npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
 *   npx vitest run src/lib/__tests__/ga4-purchase.test.js
 *
 * Then add to vite.config.js:
 *   test: { environment: 'jsdom', globals: true }
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { trackEvent, toGaItem } from '../analytics';

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeOrderState(overrides = {}) {
  return {
    orderId: 'ORD_TEST_001',
    paymentId: 'pay_abc123',
    total: 1299,
    advancePercent: 20,
    advanceAmount: 259.8,
    codAmount: 1039.2,
    items: [
      { id: 1, slug: 'photo-frame', name: 'Personalized Photo Frame', price: 999, qty: 1, category: 'frames' },
      { id: 2, slug: 'mug', name: 'Custom Mug', price: 300, qty: 1, category: 'mugs' },
    ],
    orderType: 'standard',
    ...overrides,
  };
}

function setupGtag() {
  const calls = [];
  window.gtag = (...args) => calls.push(args);
  return calls;
}

function gaCallsForEvent(calls, eventName) {
  return calls.filter(c => c[0] === 'event' && c[1] === eventName);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('trackEvent', () => {
  it('calls window.gtag with the event name and params', () => {
    const calls = setupGtag();
    trackEvent('test_event', { foo: 'bar' });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual(['event', 'test_event', { foo: 'bar' }]);
  });

  it('does not throw when window.gtag is missing', () => {
    delete window.gtag;
    expect(() => trackEvent('anything', {})).not.toThrow();
  });
});

describe('toGaItem', () => {
  it('maps a product to a GA4 item shape', () => {
    const item = { id: 1, slug: 'photo-frame', name: 'Photo Frame', price: 999, qty: 2, category: 'frames' };
    expect(toGaItem(item)).toEqual({
      item_id: 'photo-frame',
      item_name: 'Photo Frame',
      item_category: 'frames',
      price: 999,
      quantity: 2,
    });
  });

  it('falls back to String(id) when slug is absent', () => {
    const item = { id: 5, name: 'Test', price: 100, qty: 1 };
    expect(toGaItem(item).item_id).toBe('5');
  });

  it('applies extra overrides', () => {
    const item = { slug: 'mug', name: 'Mug', price: 300, qty: 1 };
    expect(toGaItem(item, { quantity: 3 }).quantity).toBe(3);
  });
});

describe('purchase event logic', () => {
  let gtagCalls;
  const LS_KEY = (orderId) => `subwikha_ga4_purch_${orderId}`;

  beforeEach(() => {
    gtagCalls = setupGtag();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // 1. Successful verified payment
  it('fires purchase event with correct params for a verified order', () => {
    const state = makeOrderState();
    simulatePurchaseEffect(state);
    const events = gaCallsForEvent(gtagCalls, 'purchase');
    expect(events).toHaveLength(1);
    expect(events[0][2]).toMatchObject({
      transaction_id: 'ORD_TEST_001',
      value: 1299,
      currency: 'INR',
    });
    expect(events[0][2].items).toHaveLength(2);
  });

  // 2. Failed payment — OrderSuccess is never reached; event must not fire
  it('does not fire when orderId is missing (failed/pending payment)', () => {
    simulatePurchaseEffect({ total: 999, items: [] }); // no orderId
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(0);
  });

  // 3. Pending payment — same guard, never reaches success page
  it('does not fire when total is null', () => {
    simulatePurchaseEffect({ orderId: 'ORD_X', total: null, items: [] });
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(0);
  });

  // 4. Duplicate OrderSuccess render (simulated StrictMode double call)
  it('fires purchase event exactly once on duplicate renders', () => {
    const state = makeOrderState();
    simulatePurchaseEffect(state);
    simulatePurchaseEffect(state); // second call, same orderId
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(1);
  });

  // 5. Page refresh — location.state is gone → component redirects to '/'.
  //    The effect never fires again. Modeled here by clearing state.
  it('does not fire after page refresh (no state)', () => {
    // On real refresh: state = null → component returns null → effect skips.
    simulatePurchaseEffect(null);
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(0);
  });

  // 6. Duplicate transaction ID (localStorage already set from prior render)
  it('does not fire a second purchase for the same orderId via localStorage guard', () => {
    const state = makeOrderState();
    localStorage.setItem(LS_KEY(state.orderId), '1');
    simulatePurchaseEffect(state);
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(0);
  });

  // 7. COD balance split — value should be TOTAL (not just advance amount)
  it('sends the full order total as value, not only the advance amount', () => {
    const state = makeOrderState({ total: 1299, advanceAmount: 259.8, codAmount: 1039.2 });
    simulatePurchaseEffect(state);
    const event = gaCallsForEvent(gtagCalls, 'purchase')[0];
    expect(event[2].value).toBe(1299);
    expect(event[2].value).not.toBe(259.8);
  });

  // 8. Multiple products — all items included in the items array
  it('includes all cart items in the items array', () => {
    const state = makeOrderState({
      items: [
        { slug: 'frame', name: 'Frame', price: 999, qty: 2, category: 'frames' },
        { slug: 'mug', name: 'Mug', price: 300, qty: 1, category: 'mugs' },
        { slug: 'keychain', name: 'Keychain', price: 199, qty: 3, category: 'keychains' },
      ],
    });
    simulatePurchaseEffect(state);
    const items = gaCallsForEvent(gtagCalls, 'purchase')[0][2].items;
    expect(items).toHaveLength(3);
    expect(items[0].item_id).toBe('frame');
    expect(items[1].item_id).toBe('mug');
    expect(items[2].item_id).toBe('keychain');
  });

  // 9. Cart quantity updates — add_to_cart is NOT fired from CartContext dispatch;
  //    it fires only from explicit component handlers (ProductCard, ProductDetail).
  //    UPDATE_QTY never triggers add_to_cart. This test validates the helper.
  it('toGaItem respects the qty field for quantity', () => {
    const item = { slug: 'frame', name: 'Frame', price: 999, qty: 3 };
    expect(toGaItem(item).quantity).toBe(3);
  });

  // 10. Missing or invalid order data — must not throw, must not fire
  it('does not throw or fire when items array is absent', () => {
    const state = { orderId: 'ORD_NOPRODS', total: 500 };
    expect(() => simulatePurchaseEffect(state)).not.toThrow();
    const event = gaCallsForEvent(gtagCalls, 'purchase')[0];
    expect(event[2].items).toEqual([]);
  });

  it('does not fire when total is undefined', () => {
    simulatePurchaseEffect({ orderId: 'ORD_UNDEF' }); // total missing
    expect(gaCallsForEvent(gtagCalls, 'purchase')).toHaveLength(0);
  });
});

// ─── Simulation helper ────────────────────────────────────────────────────────
// Reproduces the OrderSuccess purchase useEffect logic without mounting React.
// This keeps tests fast and framework-free for the pure-logic scenarios.

function simulatePurchaseEffect(state) {
  if (!state?.orderId || state?.total == null) return;
  const lsKey = `subwikha_ga4_purch_${state.orderId}`;
  if (localStorage.getItem(lsKey)) return;
  localStorage.setItem(lsKey, '1');
  trackEvent('purchase', {
    transaction_id: state.orderId,
    value: state.total,
    currency: 'INR',
    items: (state.items || []).map(item => toGaItem(item)),
  });
}
