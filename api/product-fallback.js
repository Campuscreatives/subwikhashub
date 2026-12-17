// Vercel serverless function: handles /product/:slug requests that did not
// match a prerendered static file (i.e. products added to Firestore after the
// last build).
//
// Three outcomes:
//   • slug found in Firestore (and not hidden) → 200 + app.html (SPA shell).
//     React mounts, useAllProducts() fetches the live Firestore catalogue and
//     renders the product page exactly as a prerendered product does.
//   • slug not found, hidden, or invalid → 404 + 404.html.
//   • Firestore unreachable → 503 + Retry-After: 60.
//     Returning 200 when we cannot verify the slug would create a soft-404 for
//     genuinely nonexistent slugs. 503 tells Google "try again later" and is
//     never interpreted as a valid page.
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Slugs are kebab-case product identifiers. Anything else is instantly 404
// without touching Firestore.
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 100;

function readDist(name) {
  return readFileSync(path.join(process.cwd(), 'dist', name), 'utf8');
}

function sendHtml(res, status, html, extra = {}) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  res.status(status).send(html);
}

// Exported for unit testing. Accepts an optional `getDb` override so tests can
// inject a mock Firestore instance without touching production logic.
//
// Returns: { exists: boolean, dbAvailable: boolean }
//   exists      – true when a non-hidden product with this slug was found
//   dbAvailable – false when Firestore could not be reached (error was logged)
export async function _resolveSlug(slug, { getDb } = {}) {
  try {
    let db;
    if (getDb) {
      db = getDb();
    } else {
      const { getDb: realGetDb } = await import('../src/lib/server/firebaseAdmin.js');
      db = realGetDb();
    }

    const snap = await db.collection('products')
      .where('slug', '==', slug)
      .limit(1)
      .get();

    if (snap.empty) return { exists: false, dbAvailable: true };

    const data = snap.docs[0].data();
    // `hidden: true` is the only flag that marks a product as non-public.
    // A product without the field is treated as visible (same rule as
    // useAllProducts.js and prerender.mjs).
    return { exists: data.hidden !== true, dbAvailable: true };
  } catch (err) {
    console.error('[product-fallback] Firestore check failed:', err?.message || err);
    return { exists: false, dbAvailable: false };
  }
}

export default async function handler(req, res) {
  const { slug } = req.query;

  if (
    !slug
    || typeof slug !== 'string'
    || slug.length > MAX_SLUG_LENGTH
    || !SLUG_RE.test(slug)
  ) {
    try {
      sendHtml(res, 404, readDist('404.html'));
    } catch {
      res.status(404).send('Not found');
    }
    return;
  }

  const { exists, dbAvailable } = await _resolveSlug(slug);

  if (!dbAvailable) {
    // Cannot confirm whether the slug is a real product. Returning 200 here
    // would create a soft-404 for nonexistent slugs. 503 + Retry-After is the
    // correct signal: "we exist, try again shortly."
    try {
      sendHtml(res, 503, readDist('503.html'), { 'Retry-After': '60' });
    } catch {
      // 503.html may not exist in the build — fall back to plain text.
      res.setHeader('Retry-After', '60');
      res.status(503).send('Service temporarily unavailable. Please try again in a minute.');
    }
    return;
  }

  if (!exists) {
    try {
      sendHtml(res, 404, readDist('404.html'));
    } catch {
      res.status(404).send('Not found');
    }
    return;
  }

  // Product is public. Serve the SPA shell; React loads the full product data.
  try {
    sendHtml(res, 200, readDist('app.html'));
  } catch {
    res.status(503).send('Service temporarily unavailable');
  }
}
