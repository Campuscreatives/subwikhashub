// Ongoing SEO System audit: verifies metadata uniqueness, indexability,
// sitemap coverage, thin-collection guards and cannibalization risk across dist/.
//
//   npm run check:coverage
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products as staticProducts } from '../src/data/products.js';
import { categoryPages, giftPages, blogPosts } from '../src/data/seoContent.js';
import { auditSeoArchitecture } from '../src/lib/seoAutomation.js';
import { parseXml, textOf } from './xml.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

if (!fs.existsSync(dist)) {
  console.error('check-coverage: dist/ not found - run "npm run build" first.');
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

const { errors, warnings, stats } = auditSeoArchitecture(catalogue);

// Verify sitemap includes all products, categories, gifts and blog posts
const sitemapXml = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
const locs = new Set(textOf(parseXml(sitemapXml, { source: 'dist/sitemap.xml' }), 'loc'));
const HOST = 'https://subwikha.campuscreatives.in';

for (const p of catalogue) {
  const url = `${HOST}/product/${p.slug}`;
  if (!locs.has(url)) errors.push(`sitemap missing product: ${url}`);
}
for (const c of categoryPages) {
  const url = `${HOST}/category/${c.slug}`;
  if (!locs.has(url)) errors.push(`sitemap missing category: ${url}`);
}
for (const g of giftPages) {
  const url = `${HOST}/gifts/${g.slug}`;
  if (!locs.has(url)) errors.push(`sitemap missing gift page: ${url}`);
}
for (const b of blogPosts) {
  const url = `${HOST}/blog/${b.slug}`;
  if (!locs.has(url)) errors.push(`sitemap missing blog guide: ${url}`);
}

// Check for exact H1 duplicates across public pages (cannibalization guard)
const seenH1 = new Map();
function walkHtml(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full);
    else if (e.name === 'index.html') {
      const rel = '/' + path.relative(dist, full).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\/$/, '');
      const html = fs.readFileSync(full, 'utf8');
      const m = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
      if (m) {
        const h1 = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (seenH1.has(h1)) {
          errors.push(`${rel || '/'}: duplicate H1 "${h1}" with ${seenH1.get(h1)}`);
        } else {
          seenH1.set(h1, rel || '/');
        }
      }
      if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) {
        errors.push(`${rel || '/'}: public built route carries noindex`);
      }
    }
  }
}
walkHtml(dist);

console.log(`check-coverage: ${locs.size} indexed URLs in sitemap.xml`);
console.log(`  catalogue: ${stats.inStockProducts}/${stats.totalProducts} in-stock products`);
console.log(`  collections: ${stats.categoryPages} categories · ${stats.giftPages} occasion/budget/recipient pages · ${blogPosts.length} guides`);

if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.forEach((w) => console.log('  ⚠ ' + w));
}
if (errors.length) {
  console.log(`\nERRORS (${errors.length}):`);
  errors.forEach((e) => console.log('  ✖ ' + e));
  process.exit(1);
}

console.log('\ncheck-coverage: zero thin collections, zero duplicate H1s, 100% indexable sitemap coverage.');
