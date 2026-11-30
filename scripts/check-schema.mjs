// Validates every piece of JSON-LD in the BUILT site.
//
// The prerender already writes the schema and checks that it parses; this
// checks the things that parse but are still wrong:
//
//   • a schema with no @type, or no @context
//   • an empty string where a value should be (an empty "description" is a
//     hint to a search engine that the page says nothing)
//   • a Product with no offers, an Offer with no price, a price that is not a
//     number, an availability that is not a schema.org URL
//   • two schemas on one page with the same @id (a duplicate entity)
//   • a price in the schema that disagrees with the price on the page
//   • a canonical that points somewhere other than the page's own URL
//
// It reads dist/ — the real built HTML — because that is what a crawler sees.
//
//   npm run check:schema
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE_URL = 'https://subwikha.campuscreatives.in';

if (!fs.existsSync(dist)) {
  console.error('check-schema: dist/ not found — run "npm run build" first.');
  process.exit(1);
}

const problems = [];
const warnings = [];
let files = 0;
let schemas = 0;

/** Every JSON-LD block in a file, parsed. */
function jsonLdIn(html) {
  const out = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    let parsed;
    try {
      parsed = JSON.parse(m[1]);
    } catch (err) {
      problems.push(`invalid JSON-LD: ${err.message}`);
      continue;
    }
    out.push(parsed);
  }
  return out;
}

/** Every node in a schema, including those inside @graph. */
function nodesOf(schema) {
  if (Array.isArray(schema)) return schema.flatMap(nodesOf);
  if (schema && typeof schema === 'object') {
    // A wrapper that only holds a @graph is not an entity in itself — its
    // children are.
    const here = schema['@type'] ? [schema] : [];
    if (Array.isArray(schema['@graph'])) here.push(...schema['@graph'].flatMap(nodesOf));
    return here;
  }
  return [];
}

const PRICE_RE = /^₹[\d,]+$/;

/** The prices shown on the page, e.g. "₹499" or "₹299–₹699". */
function visiblePrices(html) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const found = new Set();
  const re = /₹[\d,]+/g;
  let m;
  while ((m = re.exec(text))) found.add(m[0]);
  return found;
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets') continue;
      walk(full);
    } else if (entry.name === 'index.html') {
      checkFile(full);
    }
  }
}

function checkFile(file) {
  files++;
  const html = fs.readFileSync(file, 'utf8');
  // Windows paths use backslashes; the URLs use slashes, and the trailing
  // slash a directory carries is not part of the URL.
  const rel = path.relative(dist, file).split(path.sep).join('/').replace(/index\.html$/, '').replace(/\/$/, '') || '/';
  const blocks = jsonLdIn(html);

  if (!blocks.length) {
    problems.push(`${rel}: no JSON-LD at all`);
    return;
  }

  const ids = new Map();
  const prices = visiblePrices(html);

  for (const block of blocks) {
    schemas++;
    const nodes = nodesOf(block);
    for (const node of nodes) {
      const type = node['@type'];
      const label = `${rel} [${Array.isArray(type) ? type.join('/') : type || 'no @type'}]`;

      if (!type) problems.push(`${label}: no @type`);
      if (block['@context'] !== 'https://schema.org' && !node['@context']) {
        problems.push(`${label}: no @context of https://schema.org`);
      }
      if (node['@id']) {
        if (ids.has(node['@id'])) {
          problems.push(`${label}: duplicate @id "${node['@id']}" on this page`);
        }
        ids.set(node['@id'], label);
      }

      // No empty values anywhere — an empty string is worse than a missing
      // one, because it claims the page says something when it says nothing.
      for (const [key, value] of Object.entries(node)) {
        if (typeof value === 'string' && value.trim() === '') {
          problems.push(`${label}: "${key}" is empty`);
        }
        if (Array.isArray(value) && value.length === 0) {
          problems.push(`${label}: "${key}" is an empty list`);
        }
      }

      const types = Array.isArray(type) ? type : [type];

      if (types.includes('Product')) {
        if (!node.name) problems.push(`${label}: a Product needs a name`);
        if (!node.image || !node.image.length) {
          warnings.push(`${label}: no image — Google needs one for a product result`);
        }
        if (!node.offers) problems.push(`${label}: a Product needs an offer`);
      }

      if (types.includes('Offer')) {
        if (node.price === undefined) problems.push(`${label}: an Offer needs a price`);
        else if (isNaN(Number(node.price))) problems.push(`${label}: the price "${node.price}" is not a number`);
        if (node.priceCurrency !== 'INR') problems.push(`${label}: the price currency should be INR`);
        if (!node.availability || !/^https:\/\/schema\.org\//.test(node.availability)) {
          problems.push(`${label}: the availability must be a schema.org URL`);
        }
      }

      if (types.includes('AggregateOffer')) {
        if (isNaN(Number(node.lowPrice)) || isNaN(Number(node.highPrice))) {
          problems.push(`${label}: an AggregateOffer needs a numeric lowPrice and highPrice`);
        }
        if (Number(node.lowPrice) > Number(node.highPrice)) {
          problems.push(`${label}: lowPrice is above highPrice`);
        }
      }

      if (types.includes('BreadcrumbList')) {
        const items = node.itemListElement || [];
        if (!items.length) problems.push(`${label}: a breadcrumb with no items`);
        items.forEach((it, i) => {
          if (it.position !== i + 1) problems.push(`${label}: item ${i + 1} has position ${it.position}`);
          if (!it.name) problems.push(`${label}: item ${i + 1} has no name`);
          if (!it.item || !String(it.item).startsWith(SITE_URL)) {
            problems.push(`${label}: item ${i + 1} does not point at ${SITE_URL}`);
          }
        });
      }

      if (types.includes('FAQPage')) {
        const main = node.mainEntity || [];
        if (!main.length) problems.push(`${label}: an FAQPage needs questions`);
        main.forEach((q) => {
          if (!q.name || !q.acceptedAnswer || !q.acceptedAnswer.text) {
            problems.push(`${label}: a question is missing its answer`);
          }
        });
      }

      if (types.includes('Organization') || types.includes('LocalBusiness') || types.includes('OnlineStore')) {
        if (!node.name) problems.push(`${label}: needs a name`);
        if (!node.url || !String(node.url).startsWith(SITE_URL)) {
          problems.push(`${label}: the url must be on ${SITE_URL}`);
        }
      }
    }
  }

  // The price in the schema must be one the page actually shows.
  for (const block of blocks) {
    for (const node of nodesOf(block)) {
      const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      if (!types.includes('Offer') && !types.includes('AggregateOffer')) continue;
      const shown = [node.price, node.lowPrice, node.highPrice].filter((v) => v !== undefined);
      for (const value of shown) {
        const formatted = `₹${Number(value).toLocaleString('en-IN')}`;
        if (prices.size && !prices.has(formatted)) {
          warnings.push(`${rel}: the schema says ${formatted}, which does not appear on the page`);
        }
      }
    }
  }

  // The canonical must be the page's own URL.
  const canonical = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
  if (!canonical) {
    problems.push(`${rel}: no canonical link`);
  } else if (canonical[1] !== (rel === '/' ? `${SITE_URL}/` : `${SITE_URL}/${rel}`)) {
    problems.push(`${rel}: the canonical points at ${canonical[1]} instead of itself`);
  }

  // One H1 per page — the same rule the prerender applies.
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) problems.push(`${rel}: ${h1s} <h1> tags (need exactly 1)`);
}

walk(dist);

console.log(`check-schema: ${files} built pages, ${schemas} JSON-LD blocks`);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.forEach((w) => console.log('  ⚠ ' + w));
}
if (problems.length) {
  console.log(`\nSchema problems (${problems.length}):`);
  problems.forEach((p) => console.log('  ✖ ' + p));
  process.exit(1);
}
console.log('\ncheck-schema: every page has one canonical, one H1 and valid structured data.');
