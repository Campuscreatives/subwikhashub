// Checks the BUILT output for JSON-LD that says the same thing twice, or says
// it two different ways.
//
// check-schema.mjs already checks that every page has one canonical, one H1
// and valid structured data. This checks the things that only show up when
// you look at the whole site at once:
//
//   1. the same JSON-LD block on one page twice (prerender AND React both
//      writing it);
//   2. the same @id DEFINED twice on one page - two entities claiming to be
//      the same thing;
//   3. the same @id defined with DIFFERENT properties on two different pages,
//      which is what a search engine complains about when it merges two
//      descriptions of one thing;
//   4. a url or image in the JSON-LD that is relative, or points somewhere
//      other than the production domain.
//
// A site-wide entity (the Organization, the store, the website, the founder)
// IS defined on several pages - that is how the pages connect to it - so a
// repeat with identical properties is correct, and only a repeat with
// DIFFERENT properties is a problem.
//
// Usage:  node scripts/check-schema-ids.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE_URL = 'https://subwikha.campuscreatives.in';

if (!fs.existsSync(dist)) {
  console.error('check-ids: dist/ does not exist - run "npm run build" first.');
  process.exit(1);
}

const htmlFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) htmlFiles.push(p);
  }
})(dist);

const problems = [];
const warnings = [];
const globalDefs = new Map();   // @id -> { props, pages:Set }
const typeCount = new Map();
let blocks = 0;

/** The nodes that DEFINE an entity: they carry both an @id and an @type. */
function definitions(node, out = []) {
  if (Array.isArray(node)) { node.forEach((n) => definitions(n, out)); return out; }
  if (node && typeof node === 'object') {
    if (node['@id'] && node['@type']) out.push(node);
    Object.values(node).forEach((v) => definitions(v, out));
  }
  return out;
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(dist, file).replace(/\\/g, '/');
  const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  const seenBlocks = new Set();
  const seenHere = new Map();

  for (const [, raw] of scripts) {
    blocks++;

    let obj;
    try {
      obj = JSON.parse(raw);
    } catch (err) {
      problems.push(`${rel}: invalid JSON-LD (${err.message})`);
      continue;
    }

    // 1. the same block twice on one page
    const key = JSON.stringify(obj).replace(/\s+/g, ' ');
    if (seenBlocks.has(key)) problems.push(`${rel}: the same JSON-LD block appears twice`);
    seenBlocks.add(key);

    // 2 + 3. one entity, one description
    for (const def of definitions(obj)) {
      const id = def['@id'];
      // @context is a document-level directive, not a property of the entity.
      const { '@context': _ctx, ...props } = def;
      const propsJson = JSON.stringify(props);

      if (seenHere.has(id)) {
        problems.push(`${rel}: @id "${id}" is defined twice on this page`);
      }
      seenHere.set(id, propsJson);

      const prev = globalDefs.get(id);
      if (prev && prev.propsJson !== propsJson) {
        problems.push(`${rel}: @id "${id}" is described differently here than on ${[...prev.pages][0]}`);
      }
      if (!prev) globalDefs.set(id, { propsJson, pages: new Set([rel]) });
      else prev.pages.add(rel);
    }

    // 4. every machine-readable address is absolute and on the production domain
    const checkUrls = (node) => {
      if (Array.isArray(node)) return node.forEach(checkUrls);
      if (!node || typeof node !== 'object') return;
      for (const [k, v] of Object.entries(node)) {
        if (['url', 'mainEntityOfPage', 'contentUrl', 'sameAs'].includes(k) && typeof v === 'string') {
          // sameAs points at a social profile on another site - that is the
          // whole point of it - so only the site's own urls are checked.
          if (k === 'sameAs') {
            if (!/^https?:\/\//i.test(v)) problems.push(`${rel}: sameAs is not an absolute URL: ${v}`);
          } else if (!v.startsWith(SITE_URL)) {
            problems.push(`${rel}: "${k}" is not on ${SITE_URL}: ${v}`);
          }
        }
        if (k === 'image' && typeof v === 'string' && !/^https?:\/\//i.test(v)) {
          problems.push(`${rel}: the image URL is not absolute: ${v}`);
        }
        if (k === '@id' && typeof v === 'string' && !v.startsWith(SITE_URL)) {
          problems.push(`${rel}: the @id is not on ${SITE_URL}: ${v}`);
        }
        checkUrls(v);
      }
    };
    checkUrls(obj);

    const list = obj['@graph'] ? [obj, ...obj['@graph']] : [obj];
    for (const n of list) {
      if (!n['@type']) continue;
      for (const t of (Array.isArray(n['@type']) ? n['@type'] : [n['@type']])) {
        typeCount.set(t, (typeCount.get(t) || 0) + 1);
      }
    }
  }

  // Exactly one canonical - except the SPA shell, which deliberately has none.
  const canonicals = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)];
  if (rel !== 'app.html' && canonicals.length !== 1) {
    problems.push(`${rel}: ${canonicals.length} canonical tags`);
  }
}

// A product with no photograph still gets a Product schema, but Google needs
// an image before it will show a product result.
const noImage = [...globalDefs.entries()].filter(([id, v]) => id.includes('/product/') && !propsHasImage(v.propsJson));
if (noImage.length) {
  for (const [id] of noImage) warnings.push(`${id.replace(SITE_URL, '')}: no image - Google needs one for a product result`);
}

function propsHasImage(propsJson) {
  return /"image":/.test(propsJson);
}

console.log(`check-ids: ${htmlFiles.length} built pages, ${blocks} JSON-LD blocks, ${globalDefs.size} distinct entities`);
console.log('check-ids: schema types - ' + [...typeCount.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([t, n]) => `${t} (${n})`)
  .join(', '));

if (warnings.length) {
  console.log('\nWarnings:');
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
}

if (problems.length) {
  console.log(`\nProblems (${problems.length}):`);
  [...new Set(problems)].slice(0, 40).forEach((p) => console.log(`  ✖ ${p}`));
  process.exit(1);
}

console.log('\ncheck-ids: no duplicated JSON-LD, no entity described two ways, every url absolute and on the production domain.');
