// Validates the built sitemap the way a search engine would read it.
//
//   node scripts/check-sitemap.mjs [path-to-sitemap.xml]
//
// It parses the document with the strict parser in scripts/xml.mjs, so a bare
// "&" in a product name, an unclosed tag or a stray "<" fails here with the
// line and column - the same way Google Search Console reported it
// ("xmlParseEntityRef: no name") - instead of silently shipping a file that
// no crawler can read a single URL from.
//
// It also checks for duplicate URLs, URLs that are not on the production
// domain, and URLs that point at a page which was never built.
//
// Exit code 1 = the sitemap is not fit to publish.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml, textOf, allElements } from './xml.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const PROD_HOST = 'https://subwikha.campuscreatives.in';

const target = process.argv[2] || path.join(dist, 'sitemap.xml');

if (!fs.existsSync(target)) {
  console.error(`check-sitemap: ${target} not found - run \`npm run build\` first.`);
  process.exit(1);
}

const xml = fs.readFileSync(target, 'utf8');
const errors = [];
const fail = (m) => errors.push(m);

let parsed = null;
try {
  parsed = parseXml(xml, { source: path.basename(target) });
  console.log(`check-sitemap: ${path.basename(target)} is well-formed XML`);
} catch (err) {
  fail(err.message);
}

if (parsed) {
  const locs = textOf(parsed, 'loc');
  const imageLocs = allElements(parsed).filter((el) => el.name === 'image:loc').map((el) => el.text.trim());
  const imageTitles = allElements(parsed).filter((el) => el.name === 'image:title').map((el) => el.text.trim());

  console.log(`  <url> entries:   ${locs.length}`);
  console.log(`  <image:image>:   ${imageLocs.length}`);
  console.log(`  <image:title>:   ${imageTitles.length}`);

  if (!locs.length) fail('the sitemap has no <loc> entries');

  const seen = new Set();
  const duplicates = [];
  for (const loc of locs) {
    if (seen.has(loc)) duplicates.push(loc);
    seen.add(loc);
    if (!loc.startsWith(PROD_HOST)) fail(`not the production domain - ${loc}`);
    const p = loc.replace(PROD_HOST, '') || '/';
    if (!fs.existsSync(path.join(dist, p.replace(/^\//, ''), 'index.html'))) {
      fail(`lists a page that was not built - ${p}`);
    }
  }
  if (duplicates.length) fail(`duplicate URL(s): ${[...new Set(duplicates)].join(', ')}`);

  // The title that caused the original failure, escaped and parsed back.
  const sample = imageTitles.find((t) => t.includes('&'));
  if (sample) console.log(`  escaped title:    ${sample}`);
}

if (errors.length) {
  console.error('\ncheck-sitemap: FAILED');
  errors.forEach((e) => console.error(`  ✖ ${e}`));
  process.exit(1);
}
console.log('\ncheck-sitemap: all checks passed');
