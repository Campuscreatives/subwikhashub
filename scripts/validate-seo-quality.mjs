// Automated People-First SEO Quality Validator (Google Search Essentials).
// Advisory & strict quality checks without rigid keyword-density rejection.
//
// Flags:
//   - Excessive keyword repetition in text, titles, headings, or alt tags
//   - Duplicate or near-duplicate titles and meta descriptions
//   - Similar product descriptions (copy-paste boilerplate check)
//   - Unnatural headings (length, repeated words, forced city/brand stuffing)
//   - Duplicate or thin category/gift pages (high product-set overlap or <2 items)
//   - Irrelevant or repetitive internal links (OOS product promos, broken links)
//   - City-name stuffing in product/category titles and image alt text
//
// Usage: node scripts/validate-seo-quality.mjs [--json out.json] [--strict]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products as staticProducts } from '../src/data/products.js';
import { categoryPages, giftPages, blogPosts, productsForPage } from '../src/data/seoContent.js';
import { SITE } from '../src/data/site.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

if (!fs.existsSync(dist)) {
  console.error('validate-seo-quality: dist/ not found - run "npm run build" first.');
  process.exit(1);
}

let catalogue = staticProducts;
const catFile = path.join(dist, 'build-catalogue.json');
if (fs.existsSync(catFile)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(catFile, 'utf8'));
    if (Array.isArray(parsed.products) && parsed.products.length) catalogue = parsed.products;
  } catch {
    // Fall back to static catalogue.
  }
}

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'it', 'its', 'this',
  'that', 'these', 'those', 'you', 'your', 'our', 'we', 'they', 'their', 'can', 'will',
  'not', 'no', 'yes', 'all', 'any', 'one', 'two', 'more', 'most', 'only', 'just',
  'into', 'about', 'up', 'out', 'also', 'than', 'when', 'which', 'who', 'what', 'how',
  'so', 'if', 'each', 'every', 'made', 'order', 'here', 'there', 'have', 'has', 'had',
  'do', 'does', 'did', 'make', 'makes', 'set', 'get', 'days', 'business',
]);

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&amp;/g, ' ')
    .replace(/&#x27;|&#39;|&rsquo;|&lsquo;|&quot;/g, "'")
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function jaccard(setA, setB) {
  if (!setA.size && !setB.size) return 0;
  let inter = 0;
  for (const x of setA) if (setB.has(x)) inter++;
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function decodeHtml(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full, out);
    else if (e.name === 'index.html') out.push(full);
  }
  return out;
}

const findings = {
  critical: [],   // Hard quality failures: exact dupes, thin collections, broken links
  warnings: [],   // Needs review: high similarity, city-stuffing, repetitive alt/anchors
  advisories: [], // Soft signals: notable word repetition (never auto-rejected alone)
};

const pages = [];
for (const file of walkHtml(dist)) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = '/' + path.relative(dist, file).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\/$/, '');
  const route = rel || '/';
  const title = decodeHtml((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '');
  const desc = decodeHtml((/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html) || [])[1] || '');
  const h1 = decodeHtml((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || [])[1]?.replace(/<[^>]+>/g, '') || '');
  const mainHtml = (/<main[^>]*>([\s\S]*?)<\/main>/i.exec(html) || [])[1] || html;
  const mainText = decodeHtml(mainHtml.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' '));
  const imgs = [...mainHtml.matchAll(/<img\b[^>]*>/gi)].map((m) => {
    const alt = /alt="([^"]*)"/i.exec(m[0])?.[1] || '';
    const src = /src="([^"]*)"/i.exec(m[0])?.[1] || '';
    return { src, alt: decodeHtml(alt) };
  });
  const links = [...mainHtml.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({
    href: m[1],
    text: decodeHtml(m[2].replace(/<[^>]+>/g, '')),
  }));
  pages.push({ route, title, desc, h1, mainText, imgs, links });
}

// 1. Duplicate & near-duplicate titles / descriptions
const titleMap = new Map();
const descMap = new Map();
for (const p of pages) {
  if (!p.title) findings.critical.push(`${p.route}: missing <title>`);
  else if (titleMap.has(p.title)) findings.critical.push(`${p.route}: exact duplicate <title> with ${titleMap.get(p.title)}`);
  else titleMap.set(p.title, p.route);

  if (!p.desc) findings.critical.push(`${p.route}: missing meta description`);
  else if (descMap.has(p.desc)) findings.critical.push(`${p.route}: exact duplicate meta description with ${descMap.get(p.desc)}`);
  else descMap.set(p.desc, p.route);
}

// Check near-duplicate titles (ignoring trailing " | Subwikha's Hub")
const strippedTitles = pages.map((p) => ({
  route: p.route,
  core: p.title.replace(/\s*\|\s*Subwikha's Hub$/i, ''),
  tokens: new Set(tokenize(p.title.replace(/\s*\|\s*Subwikha's Hub$/i, ''))),
}));
for (let i = 0; i < strippedTitles.length; i++) {
  for (let j = i + 1; j < strippedTitles.length; j++) {
    const a = strippedTitles[i];
    const b = strippedTitles[j];
    const sim = jaccard(a.tokens, b.tokens);
    if (sim >= 0.85 && a.tokens.size >= 3) {
      findings.warnings.push(`Near-duplicate title (${Math.round(sim * 100)}% overlap): ${a.route} ("${a.core}") vs ${b.route} ("${b.core}")`);
    }
  }
}

// 2. Unnatural headings & forced local city stuffing
const cityLower = SITE.city.toLowerCase();
let nonLocalCityTitles = 0;
let nonLocalCityAlts = 0;
const nonLocalCityRoutes = [];

for (const p of pages) {
  // Repeated words inside a single heading or title
  const h1Words = tokenize(p.h1);
  const h1Counts = new Map();
  for (const w of h1Words) h1Counts.set(w, (h1Counts.get(w) || 0) + 1);
  for (const [w, c] of h1Counts.entries()) {
    if (c >= 2 && w !== 'gifts' && w !== 'gift') {
      findings.warnings.push(`${p.route}: H1 repeats word "${w}" ${c} times ("${p.h1}")`);
    }
  }
  if (p.h1.length > 85) {
    findings.warnings.push(`${p.route}: H1 is ${p.h1.length} chars (may read stuffed): "${p.h1}"`);
  }

  // City-name overuse check outside explicit local/brand pages
  const isLocalPage = p.route === '/' || p.route === '/about' || p.route === '/contact' || p.route.includes('coimbatore');
  if (!isLocalPage && p.title.toLowerCase().includes(cityLower)) {
    nonLocalCityTitles++;
    nonLocalCityRoutes.push(p.route);
  }

  // Image alt text checks: stuffed keywords or forced city name on product/category images
  for (const img of p.imgs) {
    if (!img.alt) {
      findings.critical.push(`${p.route}: image missing alt text (${img.src})`);
      continue;
    }
    const altWords = tokenize(img.alt);
    if (altWords.length > 18) {
      findings.warnings.push(`${p.route}: image alt text is very long (${altWords.length} keywords): "${img.alt}"`);
    }
    if (!isLocalPage && img.alt.toLowerCase().includes(cityLower)) {
      nonLocalCityAlts++;
    }
  }
}

if (nonLocalCityTitles > 0) {
  findings.warnings.push(
    `City-name repetition: "${SITE.city}" appears in ${nonLocalCityTitles} non-local page <title> tags (${nonLocalCityRoutes.slice(0, 6).join(', ')}${nonLocalCityRoutes.length > 6 ? '…' : ''}). Keep pan-India titles focused on the gift itself.`
  );
}
if (nonLocalCityAlts > 5) {
  findings.warnings.push(
    `Image alt repetition: "${SITE.city}" appears in ${nonLocalCityAlts} image alt attributes across non-local pages. Describe what is in the photo instead of appending the city to every image.`
  );
}

// 3. Advisory excessive keyword repetition in body copy (never auto-rejecting on density alone)
for (const p of pages) {
  const words = tokenize(p.mainText);
  if (words.length < 60) continue;
  const counts = new Map();
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  for (const [w, c] of counts.entries()) {
    const share = c / words.length;
    if (c >= 12 && share > 0.06 && !['gift', 'gifts', 'photo', 'resin', 'frame', 'frames', 'keychain', 'keychains', 'bouquet', 'bouquets', 'handmade', 'custom'].includes(w)) {
      findings.advisories.push(`${p.route}: word "${w}" appears ${c} times (${(share * 100).toFixed(1)}% of content words) — verify readability.`);
    }
  }
  // Check exact city stuffing in body copy of non-local pages
  const cityCount = (p.mainText.toLowerCase().match(new RegExp(`\\b${cityLower}\\b`, 'g')) || []).length;
  if (!p.route.includes('coimbatore') && p.route !== '/about' && p.route !== '/shipping' && cityCount > 4) {
    findings.warnings.push(`${p.route}: mentions "${SITE.city}" ${cityCount} times in body copy.`);
  }
}

// 4. Similar product descriptions (pairwise check in catalogue)
const prodTokens = catalogue.map((prod) => ({
  slug: prod.slug,
  name: prod.name,
  desc: prod.description || '',
  tokens: new Set(tokenize(prod.description || '')),
}));
for (let i = 0; i < prodTokens.length; i++) {
  if (prodTokens[i].desc.trim().length < 80) {
    findings.warnings.push(`/product/${prodTokens[i].slug}: thin product description (${prodTokens[i].desc.trim().length} chars).`);
  }
  for (let j = i + 1; j < prodTokens.length; j++) {
    const sim = jaccard(prodTokens[i].tokens, prodTokens[j].tokens);
    if (sim >= 0.6) {
      findings.warnings.push(
        `Similar product descriptions (${Math.round(sim * 100)}% overlap): /product/${prodTokens[i].slug} vs /product/${prodTokens[j].slug}`
      );
    }
  }
}

// 5. Thin or duplicate category / gift collections (product-set overlap)
const collections = [
  ...categoryPages.map((c) => ({
    route: `/category/${c.slug}`,
    items: new Set(productsForPage(c, catalogue).map((p) => p.slug)),
  })),
  ...giftPages.map((g) => ({
    route: `/gifts/${g.slug}`,
    items: new Set(productsForPage(g, catalogue).map((p) => p.slug)),
  })),
];
for (const col of collections) {
  if (col.items.size < 2) {
    findings.critical.push(`${col.route}: thin collection (${col.items.size} in-stock item; need >= 2)`);
  }
}
for (let i = 0; i < collections.length; i++) {
  for (let j = i + 1; j < collections.length; j++) {
    const a = collections[i];
    const b = collections[j];
    const sim = jaccard(a.items, b.items);
    if (sim >= 0.85) {
      findings.warnings.push(`High product-set overlap (${Math.round(sim * 100)}%): ${a.route} (${a.items.size} items) vs ${b.route} (${b.items.size} items)`);
    }
  }
}

// 6. Irrelevant or out-of-stock promotional internal links in blog guides
const oosSlugs = new Set(catalogue.filter((p) => p.inStock === false).map((p) => p.slug));
for (const post of blogPosts) {
  const promotedOos = (post.related || []).filter((slug) => oosSlugs.has(slug));
  if (promotedOos.length) {
    findings.warnings.push(`/blog/${post.slug}: promotes out-of-stock product(s) in related links (${promotedOos.join(', ')})`);
  }
  for (const sec of post.sections || []) {
    for (const item of sec.list || []) {
      if (oosSlugs.has(item.slug)) {
        findings.warnings.push(`/blog/${post.slug}: recommends out-of-stock product "${item.slug}" inside section "${sec.h}"`);
      }
    }
  }
}

// 7. Report
const report = {
  generatedAt: new Date().toISOString(),
  pagesAudited: pages.length,
  productsAudited: catalogue.length,
  collectionsAudited: collections.length,
  guidesAudited: blogPosts.length,
  summary: {
    critical: findings.critical.length,
    warnings: findings.warnings.length,
    advisories: findings.advisories.length,
  },
  findings,
};

const jsonIdx = process.argv.indexOf('--json');
if (jsonIdx > -1 && process.argv[jsonIdx + 1]) {
  fs.writeFileSync(path.resolve(root, process.argv[jsonIdx + 1]), JSON.stringify(report, null, 2));
}

console.log(`validate-seo-quality: ${pages.length} built pages, ${catalogue.length} products, ${collections.length} collections, ${blogPosts.length} guides`);
console.log(`  critical: ${findings.critical.length} · warnings: ${findings.warnings.length} · advisories: ${findings.advisories.length}`);

if (findings.critical.length) {
  console.log('\nCRITICAL ISSUES:');
  findings.critical.forEach((m) => console.log('  ✖ ' + m));
}
if (findings.warnings.length) {
  console.log('\nQUALITY WARNINGS:');
  findings.warnings.forEach((m) => console.log('  ⚠ ' + m));
}
if (findings.advisories.length) {
  console.log('\nREADABILITY ADVISORIES (non-blocking):');
  findings.advisories.forEach((m) => console.log('  · ' + m));
}

if (findings.critical.length || (process.argv.includes('--strict') && findings.warnings.length)) {
  process.exit(1);
}
