// Audits EVERY product in the catalogue against its own built page.
//
//   npm run check:products
//
// For each product it checks the built HTML of /product/<slug> and confirms
// that the Product schema on that page says what the catalogue says:
//
//   • exactly one Product schema (two would be a duplicate)
//   • the name, description, sku, category and image match the catalogue
//   • the price matches - and for a product with size variants, the low and
//     high prices match the variants rather than one of them
//   • the currency is INR and the availability follows the stock flag
//   • the canonical is the product's own URL
//   • the title and the meta description are unique across the catalogue
//
// It also lists what is MISSING for each product, so the gaps are visible
// rather than silently absent.
//
// The catalogue it compares against is the one the BUILD used, not the static
// one in src/data/products.js. When the owner edits a product in the admin
// panel, the edited version is what the site shows and what the build
// prerenders - so that is what the built page must match. The build writes the
// catalogue it used to dist/build-catalogue.json, and this reads it from
// there; without that file it falls back to the static catalogue.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products, categories } from '../src/data/products.js';
import { priceOf, goodImages } from '../src/data/site.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE_URL = 'https://subwikha.campuscreatives.in';

if (!fs.existsSync(dist)) {
  console.error('check-products: dist/ not found - run "npm run build" first.');
  process.exit(1);
}

// The catalogue this build used.
let catalogue = products;
let catalogueSource = 'the static catalogue (src/data/products.js)';
const catalogueFile = path.join(dist, 'build-catalogue.json');
if (fs.existsSync(catalogueFile)) {
  try {
    const built = JSON.parse(fs.readFileSync(catalogueFile, 'utf8'));
    if (Array.isArray(built.products) && built.products.length) {
      catalogue = built.products;
      catalogueSource = `the catalogue this build used (${built.source}, ${built.firestoreCount} from Firestore)`;
    }
  } catch (err) {
    console.error(`check-products: could not read ${catalogueFile} (${err.message}) - using the static catalogue.`);
  }
}

const problems = [];
const gaps = [];
const titles = new Map();
const descriptions = new Map();

const labelFor = (slug) => categories.find(c => c.id === slug)?.label || slug;

// An image is either a file in the site (/images/x.webp) or an absolute URL
// (an admin's Cloudinary photo). Both end up absolute in the schema.
const absoluteImage = (src) => (/^https?:\/\//i.test(src) ? src : `${SITE_URL}${src}`);

for (const p of catalogue) {
  const file = path.join(dist, 'product', p.slug, 'index.html');
  const where = `product/${p.slug}`;

  if (!fs.existsSync(file)) {
    problems.push(`${where}: no built page`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');

  // ── The schema blocks on the page ──────────────────────────────────────
  const blocks = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      blocks.push(JSON.parse(m[1]));
    } catch (err) {
      problems.push(`${where}: invalid JSON-LD (${err.message})`);
    }
  }
  const productNodes = blocks
    .flatMap((b) => (b['@graph'] ? b['@graph'] : [b]))
    .filter((n) => {
      const t = n['@type'];
      return Array.isArray(t) ? t.includes('Product') : t === 'Product';
    });

  if (productNodes.length === 0) {
    problems.push(`${where}: no Product schema`);
    continue;
  }
  if (productNodes.length > 1) {
    problems.push(`${where}: ${productNodes.length} Product schemas on one page (must be exactly 1)`);
  }
  const schema = productNodes[0];

  // ── Does it match the catalogue? ───────────────────────────────────────
  if (schema.name !== p.name) problems.push(`${where}: schema name "${schema.name}" ≠ catalogue "${p.name}"`);
  if (schema.sku !== p.slug) problems.push(`${where}: schema sku "${schema.sku}" ≠ slug "${p.slug}"`);
  if (schema.category !== labelFor(p.category)) {
    problems.push(`${where}: schema category "${schema.category}" ≠ "${labelFor(p.category)}"`);
  }
  const expectedDesc = (p.description || '').trim();
  if ((schema.description || '').trim() !== expectedDesc) {
    problems.push(`${where}: the schema description does not match the catalogue description`);
  }

  // The schema carries the images that actually exist. A product whose photo
  // has not been uploaded yet (see MISSING_IMAGES) is listed as a gap below
  // and simply has no `image` in its schema - pointing a search engine at a
  // file that is not there would be worse than pointing it at nothing.
  const images = (schema.image || []).map(String);
  const expected = goodImages(p).map(absoluteImage);
  if (expected.length === 0) {
    if (images.length) problems.push(`${where}: the schema has images but the product has none that exist`);
  } else {
    for (const exp of expected) {
      if (!images.includes(exp)) problems.push(`${where}: the schema image does not include ${exp}`);
    }
  }

  const offers = schema.offers || {};
  const { low, high } = priceOf(p);
  if (p.priceVariants?.length) {
    if (offers['@type'] !== 'AggregateOffer') {
      problems.push(`${where}: a product with ${p.priceVariants.length} size variants should use an AggregateOffer, not ${offers['@type']}`);
    }
    if (Number(offers.lowPrice) !== low) problems.push(`${where}: lowPrice ${offers.lowPrice} ≠ catalogue ${low}`);
    if (Number(offers.highPrice) !== high) problems.push(`${where}: highPrice ${offers.highPrice} ≠ catalogue ${high}`);
    if (Number(offers.offerCount) !== p.priceVariants.length) {
      problems.push(`${where}: offerCount ${offers.offerCount} ≠ ${p.priceVariants.length} variants`);
    }
  } else {
    if (offers['@type'] !== 'Offer') problems.push(`${where}: expected an Offer, found ${offers['@type']}`);
    if (Number(offers.price) !== low) problems.push(`${where}: price ${offers.price} ≠ catalogue ${low}`);
  }
  if (offers.priceCurrency !== 'INR') problems.push(`${where}: priceCurrency is ${offers.priceCurrency}, not INR`);
  if (offers.itemCondition !== 'https://schema.org/NewCondition') problems.push(`${where}: unexpected itemCondition`);
  if (offers.url !== `${SITE_URL}/product/${p.slug}`) problems.push(`${where}: the offer points at ${offers.url}`);

  const expectedAvailability = p.inStock === false
    ? 'https://schema.org/OutOfStock'
    : 'https://schema.org/InStock';
  if (offers.availability !== expectedAvailability) {
    problems.push(`${where}: availability ${offers.availability} ≠ ${expectedAvailability} (inStock: ${p.inStock !== false})`);
  }

  const canonical = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
  if (!canonical || canonical[1] !== `${SITE_URL}/product/${p.slug}`) {
    problems.push(`${where}: the canonical is ${canonical ? canonical[1] : 'missing'}`);
  }

  // ── Unique title and description ───────────────────────────────────────
  const title = (/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1];
  const desc = (/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html) || [])[1];
  if (!title) problems.push(`${where}: no title`);
  else if (titles.has(title)) problems.push(`${where}: the title is the same as ${titles.get(title)}`);
  else titles.set(title, where);
  if (!desc) problems.push(`${where}: no meta description`);
  else if (descriptions.has(desc)) problems.push(`${where}: the meta description is the same as ${descriptions.get(desc)}`);
  else descriptions.set(desc, where);

  // ── What is missing ────────────────────────────────────────────────────
  const missing = [];
  if (!p.description) missing.push('description');
  if (!p.images?.length) missing.push('images');
  // A photo the admin uploaded lives on Cloudinary, so it is already a full
  // URL and there is no file in public/ to look for. Only a local path can be
  // missing.
  else if (!/^https?:\/\//i.test(p.images[0])
    && !fs.existsSync(path.join(root, 'public', p.images[0].replace(/^\//, '')))) {
    missing.push(`image file ${p.images[0]}`);
  }
  if (!p.customOptions?.length && !p.variants?.length && p.customizable) missing.push('customization options');
  if (!p.includes?.length) missing.push('what is included');
  if (!p.deliveryDays) missing.push('making time');
  if (p.inStock === false) missing.push('in stock (currently out of stock)');
  if (missing.length) gaps.push(`${where}: ${missing.join(', ')}`);

  // ── The price on the page itself ───────────────────────────────────────
  const shown = new Set((html.replace(/<[^>]+>/g, ' ').match(/₹[\d,]+/g) || []));
  const lowShown = `₹${low.toLocaleString('en-IN')}`;
  if (!shown.has(lowShown)) problems.push(`${where}: the page never shows ${lowShown}`);
}

console.log(`check-products: ${catalogue.length} products audited against their built pages`);
console.log(`  catalogue: ${catalogueSource}`);
console.log(`  unique titles: ${titles.size}/${catalogue.length} · unique descriptions: ${descriptions.size}/${catalogue.length}`);

if (gaps.length) {
  console.log(`\nProducts with missing information (${gaps.length}):`);
  gaps.forEach((g) => console.log('  ⚠ ' + g));
}

if (problems.length) {
  console.log(`\nProblems (${problems.length}):`);
  problems.forEach((p) => console.log('  ✖ ' + p));
  process.exit(1);
}

console.log('\ncheck-products: every product has its own Product schema, matching the catalogue.');
