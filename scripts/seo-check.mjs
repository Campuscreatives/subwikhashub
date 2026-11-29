// Post-build SEO validation — runs against the BUILT output in dist/.
//
// The prerender (scripts/prerender.mjs) validates each page as it writes it.
// This script validates the result of the build as a whole, which catches a
// different set of problems:
//
//   • files that exist in one place but not the other (a page in the sitemap
//     that was never written, a page written but left out of the sitemap);
//   • internal links that point at a page or file that does not exist;
//   • metadata that was duplicated or left at the default;
//   • a robots.txt / llms.txt / sitemap.xml that is missing, empty or built
//     from the wrong domain;
//   • private routes that leaked into a public discovery file;
//   • JSON-LD that is not valid JSON, or the same schema object twice.
//
// Usage:  node scripts/seo-check.mjs [--live https://subwikha.campuscreatives.in]
// Exit code 1 = hard errors (the build should not be published), 0 = warnings only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml, textOf } from './xml.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const liveArg = process.argv.indexOf('--live');
const LIVE = liveArg > -1 ? process.argv[liveArg + 1] : null;

if (!fs.existsSync(dist)) {
  console.error('seo-check: dist/ not found — run `npm run build` first.');
  process.exit(1);
}

const errors = [];
const warnings = [];
const notes = [];

const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ── helpers ──────────────────────────────────────────────────────────────
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** The production domain every canonical / og:url / sitemap entry must use. */
const PROD_HOST = 'https://subwikha.campuscreatives.in';

/**
 * The domains the site has moved away from. Nothing in the built output may
 * point at one of them — a single leftover canonical or sitemap entry is
 * enough to send Google back to the old address.
 */
const OLD_HOSTS = [
  'https://subwikhahub.vercel.app',
  'https://subwikhashub.vercel.app',
  'https://subwikha.vercel.app',
];

const PRIVATE_PREFIXES = ['/admin', '/checkout', '/order-success', '/track-order', '/wishlist', '/feedback', '/api/'];

// ── 1. the discovery files must exist and be non-empty ───────────────────
const requiredFiles = ['sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', '404.html', 'app.html'];
for (const f of requiredFiles) {
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) fail(`missing build output: ${f}`);
  else if (fs.statSync(p).size < 40) fail(`${f} is suspiciously small (${fs.statSync(p).size} bytes)`);
}

// ── 2. every built HTML page: metadata, schema, images, links ───────────
const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
const routeOf = (f) => {
  const rel = path.relative(dist, f).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404';
  if (rel === 'app.html') return '/app-shell';
  return '/' + rel.replace(/index\.html$/, '');
};

const seenTitles = new Map();
const seenDescriptions = new Map();
const seenCanonicals = new Map();
const builtRoutes = new Set();
const publicPages = [];

for (const file of htmlFiles) {
  const src = fs.readFileSync(file, 'utf8');
  const route = routeOf(file);
  const isPrivate = PRIVATE_PREFIXES.some((p) => route.startsWith(p));
  const isErrorPage = route === '/404';
  if (!isPrivate && !isErrorPage) publicPages.push({ file, route, src });

  // The SPA shell is not a page — it is the empty container the client-only
  // routes (checkout, admin, track-order) boot into. It deliberately has no
  // description or canonical, so the page checks do not apply to it.
  const isShell = route === '/app-shell';
  if (isShell) continue;

  // ── title ──
  const title = (/<title[^>]*>([\s\S]*?)<\/title>/.exec(src) || [])[1]?.trim();
  if (!title) {
    fail(`${route}: no <title>`);
  } else {
    if (title.length < 25 || title.length > 95) warn(`${route}: title is ${title.length} chars ("${title.slice(0, 60)}…")`);
    if (seenTitles.has(title)) fail(`${route}: duplicate <title> — also on ${seenTitles.get(title)}`);
    else seenTitles.set(title, route);
  }

  // ── description ──
  const desc = (/<meta[^>]+name="description"[^>]+content="([^"]*)"/.exec(src) || [])[1];
  if (!desc) {
    fail(`${route}: no meta description`);
  } else {
    if (desc.length < 70 || desc.length > 320) warn(`${route}: description is ${desc.length} chars`);
    if (seenDescriptions.has(desc)) fail(`${route}: duplicate meta description — also on ${seenDescriptions.get(desc)}`);
    else seenDescriptions.set(desc, route);
  }

  // ── canonical ──
  const canonical = (/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/.exec(src) || [])[1];
  if (!canonical) {
    fail(`${route}: no canonical link`);
  } else {
    if (!canonical.startsWith(PROD_HOST)) fail(`${route}: canonical points at another host — ${canonical}`);
    if (seenCanonicals.has(canonical)) fail(`${route}: duplicate canonical — also on ${seenCanonicals.get(canonical)}`);
    else seenCanonicals.set(canonical, route);
    if (canonical.replace(/\/$/, '') !== PROD_HOST.replace(/\/$/, '') && !canonical.startsWith(PROD_HOST)) {
      fail(`${route}: canonical is outside the production domain — ${canonical}`);
    }
  }

  // ── robots meta: public pages must not be noindex ──
  // The 404 page is the opposite case: it is an ERROR page, so it must be
  // noindex (there is nothing there to index, and it must never compete with
  // a real page in the search results).
  const robotsMeta = (/<meta[^>]+name="robots"[^>]+content="([^"]*)"/.exec(src) || [])[1];
  if (isErrorPage) {
    if (!robotsMeta || !/noindex/i.test(robotsMeta)) {
      fail(`${route}: the 404 page must carry a noindex robots directive`);
    }
  } else if (!isPrivate && robotsMeta && /noindex/i.test(robotsMeta)) {
    fail(`${route}: public page carries a noindex robots directive ("${robotsMeta}")`);
  }

  // ── Open Graph ──
  for (const prop of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    if (!new RegExp(`property="${prop}"`).test(src)) fail(`${route}: missing ${prop}`);
  }
  if (!/name="twitter:card"/.test(src)) fail(`${route}: missing twitter:card`);

  // ── JSON-LD ──
  const blocks = [...src.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  const fingerprints = new Set();
  blocks.forEach((m, i) => {
    let parsed;
    try {
      parsed = JSON.parse(m[1].replace(/\\u003c/g, '<'));
    } catch (err) {
      fail(`${route}: JSON-LD block #${i} is not valid JSON — ${err.message}`);
      return;
    }
    const types = (parsed['@graph'] || [parsed]).map((o) => o['@type']).join(',');
    // The whole object, not a prefix — two pages legitimately share a schema
    // TYPE, and only an identical object is a duplicate.
    const fp = JSON.stringify(parsed);
    if (fingerprints.has(fp)) fail(`${route}: duplicate JSON-LD object (${types})`);
    fingerprints.add(fp);
    if (!parsed['@context'] && !(parsed['@graph'] || []).length) {
      warn(`${route}: JSON-LD block #${i} has no @context`);
    }
  });

  // ── images need alt text ──
  for (const m of src.matchAll(/<img\b[^>]*>/g)) {
    const alt = /alt="([^"]*)"/.exec(m[0]);
    if (!alt) fail(`${route}: <img> without an alt attribute — ${m[0].slice(0, 80)}`);
  }

  // ── internal links must resolve to something real ──
  for (const m of src.matchAll(/href="(\/[^"#?]*)"/g)) {
    const href = m[1];
    if (href === '/' || href.startsWith('/assets/') || href.startsWith('/images/') || href.startsWith('/fonts/')) {
      if (href !== '/' && !fs.existsSync(path.join(dist, href.replace(/^\//, '')))) {
        fail(`${route}: link to a missing file — ${href}`);
      }
      continue;
    }
    if (href.startsWith('/api/')) continue;
    builtRoutes.add(href.replace(/\/$/, '') || '/');
  }
}

// ── 3. every internal link target must be a built page or a known route ──
const KNOWN_ROUTES = new Set(['/checkout', '/order-success', '/track-order', '/wishlist', '/feedback', '/admin', '/admin/login', '/admin/orders', '/admin/leads', '/admin/delivery', '/admin/feedback', '/admin/settings', '/admin/products', '/admin/gallery', '/admin/analytics']);
for (const href of builtRoutes) {
  const asFile = path.join(dist, href.replace(/^\//, ''), 'index.html');
  const asRoot = path.join(dist, href.replace(/^\//, ''));
  if (!fs.existsSync(asFile) && !fs.existsSync(asRoot) && !KNOWN_ROUTES.has(href)) {
    fail(`internal link points at a page that was never built — ${href}`);
  }
}

// ── 4. sitemap: only public, canonical, real URLs ────────────────────────
const sitemapPath = path.join(dist, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');

  // Parse it. A sitemap that is not well-formed XML is worth nothing — a
  // single unescaped "&" in a product name once made Google reject the whole
  // file with "xmlParseEntityRef: no name", and every URL in it went
  // unread. The build now stops before this point, but the built file is
  // checked here too, because this is the file Google actually fetches.
  let locs = [];
  try {
    const parsed = parseXml(xml, { source: 'dist/sitemap.xml' });
    locs = textOf(parsed, 'loc');
  } catch (err) {
    fail(err.message);
  }

  if (!locs.length) fail('sitemap.xml has no <loc> entries');
  const seenLocs = new Set();
  for (const loc of locs) {
    if (!loc.startsWith(PROD_HOST)) fail(`sitemap.xml has a non-production URL — ${loc}`);
    if (seenLocs.has(loc)) fail(`sitemap.xml has a duplicate URL — ${loc}`);
    seenLocs.add(loc);
    const p = loc.replace(PROD_HOST, '') || '/';
    if (PRIVATE_PREFIXES.some((x) => p.startsWith(x))) fail(`sitemap.xml exposes a private route — ${p}`);
    const built = fs.existsSync(path.join(dist, p.replace(/^\//, ''), 'index.html'));
    if (!built) fail(`sitemap.xml lists a page that was not built — ${p}`);
  }
  // Every public page should be listed.
  for (const { route } of publicPages) {
    if (route === '/404' || route === '/app-shell') continue;
    const loc = `${PROD_HOST}${route === '/' ? '/' : route.replace(/\/$/, '')}`;
    if (!seenLocs.has(loc) && !seenLocs.has(loc + '/')) {
      warn(`sitemap.xml is missing a public page — ${route}`);
    }
  }
}

// ── 5. robots.txt: the private paths must be disallowed, and it must not
//      accidentally disallow the whole site ────────────────────────────────
const robotsPath = path.join(dist, 'robots.txt');
if (fs.existsSync(robotsPath)) {
  const txt = fs.readFileSync(robotsPath, 'utf8');
  if (!/Sitemap:\s*https?:\/\//.test(txt)) fail('robots.txt has no Sitemap: line');
  if (/Disallow:\s*\/\s*$/m.test(txt)) fail('robots.txt disallows the whole site');
  for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) {
    if (!new RegExp(`User-agent:\\s*${bot}`, 'i').test(txt)) warn(`robots.txt has no explicit group for ${bot}`);
  }
  for (const p of ['/admin', '/checkout', '/order-success']) {
    if (!txt.includes(`Disallow: ${p}`)) fail(`robots.txt does not disallow ${p}`);
  }
}

// ── 6. llms.txt: it must describe the business and point at real pages ──
const llmsPath = path.join(dist, 'llms.txt');
if (fs.existsSync(llmsPath)) {
  const txt = fs.readFileSync(llmsPath, 'utf8');
  if (txt.length < 300) warn('llms.txt is very short');
  if (!/##\s*(Key pages|Products)/i.test(txt)) warn('llms.txt has no key-pages or products section');
  for (const m of txt.matchAll(/\]\((https?:\/\/[^)]+)\)/g)) {
    const url = m[1];
    if (!url.startsWith(PROD_HOST)) continue;
    const p = url.replace(PROD_HOST, '') || '/';
    if (!fs.existsSync(path.join(dist, p.replace(/^\//, ''), 'index.html')) && !KNOWN_ROUTES.has(p)) {
      fail(`llms.txt links to a page that was not built — ${p}`);
    }
  }
}

// ── 7. no leftover references to the domains we moved away from ──────────
// A single canonical, sitemap entry or og:url pointing at the old address is
// enough to keep Google showing the old URL, so this is a hard error.
for (const file of walk(dist)) {
  const src = fs.readFileSync(file, 'utf8');
  for (const old of OLD_HOSTS) {
    if (src.includes(old)) {
      fail(`${path.relative(dist, file)} still points at ${old}`);
      break;
    }
  }
}

// ── 8. optional: check the LIVE site ────────────────────────────────────
if (LIVE) {
  notes.push(`checking the live site at ${LIVE}`);
  for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
    try {
      const res = await fetch(`${LIVE}/${f}`, { redirect: 'follow' });
      if (!res.ok) fail(`live ${f} returned ${res.status}`);
      else notes.push(`live ${f}: ${res.status}`);
    } catch (err) {
      fail(`live ${f} could not be fetched — ${err.message}`);
    }
  }
  try {
    const res = await fetch(`${LIVE}/this-page-does-not-exist-seo-check`, { redirect: 'manual' });
    if (res.status === 200) fail('a nonsense URL returned 200 instead of 404');
    else notes.push(`live 404 behaviour: ${res.status}`);
  } catch (err) {
    warn(`could not test the live 404 behaviour — ${err.message}`);
  }

  // The canonical on the LIVE page must already be the official domain —
  // otherwise Google is still being told the old address is the real one.
  for (const p of ['/', '/shop']) {
    try {
      const res = await fetch(`${LIVE}${p}`, { redirect: 'follow' });
      const html = await res.text();
      const canonical = (/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/.exec(html) || [])[1];
      if (!canonical) fail(`live ${p} has no canonical`);
      else if (!canonical.startsWith(PROD_HOST)) fail(`live ${p} canonical is ${canonical}, not ${PROD_HOST}`);
      else notes.push(`live ${p} canonical: ${canonical}`);
    } catch (err) {
      fail(`live ${p} could not be fetched — ${err.message}`);
    }
  }
}

// ── 9. optional: check that the OLD domain redirects to the new one ─────
// The old Vercel hostname must send a permanent redirect to the official
// domain, with the path preserved.
if (OLD_HOSTS.length && process.argv.includes('--check-redirect')) {
  for (const old of OLD_HOSTS) {
    try {
      const res = await fetch(`${old}/shop`, { redirect: 'manual' });
      const location = res.headers.get('location') || '';
      if (res.status >= 300 && res.status < 400) {
        if (!location.startsWith(PROD_HOST)) {
          fail(`${old} redirects to ${location || '(no location)'}, not ${PROD_HOST}`);
        } else {
          notes.push(`${old} → ${res.status} ${location}`);
        }
      } else {
        fail(`${old} did not redirect — it returned ${res.status}`);
      }
    } catch (err) {
      fail(`could not check the redirect for ${old} — ${err.message}`);
    }
  }
}

// ── report ───────────────────────────────────────────────────────────────
console.log(`\nseo-check: ${publicPages.length} public pages, ${htmlFiles.length} HTML files in dist/`);
notes.forEach((n) => console.log(`  · ${n}`));
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
}
if (errors.length) {
  console.log(`\nERRORS (${errors.length}):`);
  errors.forEach((e) => console.log(`  ✖ ${e}`));
  console.log('\nseo-check: FAILED — fix these before publishing.\n');
  process.exit(1);
}
console.log('\nseo-check: all checks passed.\n');
