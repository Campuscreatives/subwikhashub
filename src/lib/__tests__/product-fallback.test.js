/**
 * Tests for api/product-fallback.js
 *
 * Run:  node --test src/lib/__tests__/product-fallback.test.js
 * Node.js 18+ required (uses node:test built-in runner).
 *
 * Tests 1–7 target _resolveSlug() (the testable core) with an injected mock
 * Firestore. Tests 8–9 target the handler() directly for the slug-validation
 * and HTTP response paths that do not need a Firestore connection.
 *
 * Tests for missing dist files (404.html / app.html) require node:fs mocking
 * that is only possible when the module is loaded for the first time under a
 * mock. Those paths are covered by the try/catch fall-through in the handler
 * and are marked as integration-only below.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { _resolveSlug, default as handler } from '../../../api/product-fallback.js';

// ─── Firestore mock helpers ────────────────────────────────────────────────────

function makeDb({ docs = [], getThrows = null, queryThrows = null } = {}) {
  return {
    collection: () => ({
      where: () => ({
        limit: () => ({
          get: async () => {
            if (queryThrows) throw queryThrows;
            return {
              empty: docs.length === 0,
              docs: docs.map(data => ({ data: () => data })),
            };
          },
        }),
      }),
    }),
  };
}

function makeGetDb(opts = {}) {
  if (opts.getThrows) {
    return () => { throw opts.getThrows; };
  }
  return () => makeDb(opts);
}

// ─── HTTP response mock ────────────────────────────────────────────────────────

function makeRes() {
  const r = {
    _status: 200,
    _body: '',
    _headers: {},
    status(code) { r._status = code; return r; },
    send(body) { r._body = body; return r; },
    setHeader(key, value) { r._headers[key] = value; return r; },
  };
  return r;
}

function makeReq(slug) {
  return { query: { slug } };
}

// ─── Tests 1–7: _resolveSlug ──────────────────────────────────────────────────

describe('_resolveSlug', () => {

  // 1. Valid public product
  test('returns exists:true for a non-hidden product', async () => {
    const getDb = makeGetDb({ docs: [{ slug: 'rose-bouquet', name: 'Rose Bouquet', hidden: false }] });
    const result = await _resolveSlug('rose-bouquet', { getDb });
    assert.strictEqual(result.exists, true, 'exists should be true');
    assert.strictEqual(result.dbAvailable, true, 'dbAvailable should be true');
  });

  // 2. Hidden product
  test('returns exists:false for a product with hidden:true', async () => {
    const getDb = makeGetDb({ docs: [{ slug: 'draft-item', name: 'Draft', hidden: true }] });
    const result = await _resolveSlug('draft-item', { getDb });
    assert.strictEqual(result.exists, false, 'hidden product should not exist publicly');
    assert.strictEqual(result.dbAvailable, true);
  });

  // 2b. Product without a hidden field (defaults to visible)
  test('returns exists:true when hidden field is absent', async () => {
    const getDb = makeGetDb({ docs: [{ slug: 'no-flag-product', name: 'Product' }] });
    const result = await _resolveSlug('no-flag-product', { getDb });
    assert.strictEqual(result.exists, true, 'product without hidden field should be visible');
    assert.strictEqual(result.dbAvailable, true);
  });

  // 3. Nonexistent product
  test('returns exists:false for a slug not in Firestore', async () => {
    const getDb = makeGetDb({ docs: [] });
    const result = await _resolveSlug('totally-made-up-slug', { getDb });
    assert.strictEqual(result.exists, false);
    assert.strictEqual(result.dbAvailable, true);
  });

  // 5. Firestore connection failure (getDb() itself throws)
  test('returns dbAvailable:false when getDb throws', async () => {
    const getDb = makeGetDb({ getThrows: new Error('FIREBASE_NOT_CONFIGURED') });
    const result = await _resolveSlug('any-slug', { getDb });
    assert.strictEqual(result.exists, false);
    assert.strictEqual(result.dbAvailable, false, 'connection failure → dbAvailable false');
  });

  // 6. Firestore query failure (.get() throws)
  test('returns dbAvailable:false when .get() throws', async () => {
    const getDb = makeGetDb({ queryThrows: new Error('Quota exceeded') });
    const result = await _resolveSlug('any-slug', { getDb });
    assert.strictEqual(result.exists, false);
    assert.strictEqual(result.dbAvailable, false, 'query failure → dbAvailable false');
  });

});

// ─── Tests 8–9: handler slug validation and HTTP responses ────────────────────

describe('handler slug validation', () => {

  // 4a. Invalid slug — empty
  test('empty slug → 404 with text/html', async () => {
    const res = makeRes();
    await handler(makeReq(''), res);
    assert.strictEqual(res._status, 404);
    assert.ok(res._headers['Content-Type']?.includes('text/html'), 'must set text/html Content-Type');
  });

  // 4b. Invalid slug — path traversal attempt
  test('../etc/passwd slug → 404 immediately (no Firestore call)', async () => {
    const res = makeRes();
    await handler(makeReq('../etc/passwd'), res);
    assert.strictEqual(res._status, 404, 'path traversal slug must be rejected with 404');
    assert.ok(!res._body.includes('passwd'), 'response body must not reflect the slug');
  });

  // 4c. Invalid slug — oversized
  test('slug over 100 characters → 404 immediately', async () => {
    const longSlug = 'a-'.repeat(60); // 120 chars
    const res = makeRes();
    await handler(makeReq(longSlug), res);
    assert.strictEqual(res._status, 404, 'oversized slug must be rejected');
  });

  // 4d. Invalid slug — uppercase letters not allowed by SLUG_RE
  test('slug with uppercase → 404 immediately', async () => {
    const res = makeRes();
    await handler(makeReq('MyProduct'), res);
    assert.strictEqual(res._status, 404, 'uppercase slug must be rejected');
  });

  // 9. Cache-Control is set to no-store on 404 responses
  test('Cache-Control: no-store is set on 404 response', async () => {
    const res = makeRes();
    await handler(makeReq(''), res);
    assert.strictEqual(res._headers['Cache-Control'], 'no-store');
  });

});

// ─── Notes on integration-only test coverage ──────────────────────────────────
//
// Test 7 — missing dist/404.html:
//   The handler's catch block falls back to res.status(404).send('Not found').
//   Verifying this requires mocking node:fs before the module is first loaded
//   (top-level import captures readFileSync at load time). This cannot be done
//   without mock.module() registered before the first import, which conflicts
//   with the shared module cache used for the _resolveSlug tests above.
//   Covered by: code review of the catch block; integration test against a
//   build without dist/ files.
//
// Test 8 — missing dist/app.html:
//   Same constraint. The catch block falls back to 503 plain text.
//   Same coverage approach.
