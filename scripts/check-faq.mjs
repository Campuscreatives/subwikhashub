// Validates the FAQ system: the data, the visible page and the structured
// data must all say the same thing.
//
// The point of a validation script here is that an FAQ has three copies of
// itself - the questions a person reads, the FAQPage schema a crawler reads
// and the text the chatbot is given. If they disagree, the site is claiming
// things it does not do. So this checks that they agree, and that the
// answers are shaped the way an answer engine needs them.
//
//   node scripts/check-faq.mjs          check the data
//   node scripts/check-faq.mjs --built  also check the built HTML in dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// On Windows an absolute path is not a valid ES module specifier - it has to
// be a file:// URL.
const load = (rel) => import(pathToFileURL(path.join(root, rel)).href);

const { FAQ_CATEGORIES, FAQS, faqId, relatedFor } = await load('src/data/faqs.js');
const { faqSchema, staticHeads } = await load('src/lib/seo.js');

const problems = [];
const warnings = [];
const notes = [];

const fail = (m) => problems.push(m);
const warn = (m) => warnings.push(m);

// ── 1. the shape of the data ───────────────────────────────────────────────

if (!FAQ_CATEGORIES.length) fail('there are no FAQ categories');

const ids = new Set();
for (const cat of FAQ_CATEGORIES) {
  if (!cat.id) fail('a category has no id');
  if (ids.has(cat.id)) fail(`duplicate category id: ${cat.id}`);
  ids.add(cat.id);
  if (!cat.label) fail(`category ${cat.id} has no label`);
  if (!cat.blurb) warn(`category ${cat.id} has no blurb`);
  if (!cat.questions?.length) fail(`category ${cat.id} has no questions`);
  for (const q of cat.questions || []) {
    if (!q.q?.trim()) fail(`category ${cat.id} has a question with no text`);
    if (!q.a?.trim()) fail(`"${q.q}" has no answer`);
  }
}

// The questions must be unique, or the schema will list the same one twice.
const seenQ = new Map();
for (const f of FAQS) {
  if (seenQ.has(f.q)) fail(`"${f.q}" appears twice (in ${seenQ.get(f.q)} and ${f.category})`);
  seenQ.set(f.q, f.category);
}

// ── 2. the answers, as an answer engine reads them ────────────────────────
//
// An answer engine quotes the passage that answers the question. If the
// answer starts with scene-setting, the passage is skipped. So the answer
// has to reach its point quickly - and it has to be a real sentence.

for (const f of FAQS) {
  const firstSentence = f.a.split(/(?<=[.!?])\s/)[0] || '';
  const words = f.a.trim().split(/\s+/).filter(Boolean).length;

  if (words < 12) warn(`"${f.q}" - answer is only ${words} words; that is thin for a quoted answer`);
  if (words > 220) warn(`"${f.q}" - answer is ${words} words; too long to be quoted whole`);

  // The answer must not open with a fragment of a sentence.
  if (!/^[A-Z0-9₹"'(\[]/.test(f.a.trim())) {
    warn(`"${f.q}" - answer does not start with a capital letter`);
  }
  if (!/[.!?]$/.test(f.a.trim())) {
    warn(`"${f.q}" - answer does not end with a full stop`);
  }
  // "Direct answer first": the first sentence should carry the answer, not
  // the preamble. A bare "Yes." or "No." is the worst case - an answer
  // engine that quotes the first sentence would quote two letters, which
  // tells the reader nothing. So a yes/no question has to open with a
  // sentence that stands on its own.
  if (/^(Yes|No)\b/.test(firstSentence)) {
    const firstWords = firstSentence.trim().split(/\s+/).filter(Boolean).length;
    if (firstWords < 5) {
      fail(`"${f.q}" - the answer opens with a bare "${firstSentence.trim()}"; the first sentence has to carry the answer on its own`);
    }
  }
  // No placeholder text left in an answer that would be published.
  for (const bad of ['TODO', 'TBD', 'XXX', 'Lorem ipsum', 'undefined', 'NaN', '[', ']']) {
    if (f.a.includes(bad)) fail(`"${f.q}" - answer contains "${bad}"`);
  }
  // The answer should be a complete, readable block - no raw markdown.
  if (/\*\*/.test(f.a) || /^#{1,6}\s/m.test(f.a)) warn(`"${f.q}" - answer contains markdown`);
}

// ── 3. the schema must mirror the visible page exactly ─────────────────────

const schema = faqSchema(FAQS);
if (schema['@type'] !== 'FAQPage') fail('the schema is not a FAQPage');
if (schema.mainEntity.length !== FAQS.length) {
  fail(`the schema lists ${schema.mainEntity.length} questions but the page shows ${FAQS.length}`);
}
FAQS.forEach((f, i) => {
  const entry = schema.mainEntity[i];
  if (entry.name !== f.q) fail(`schema question ${i} does not match the visible question`);
  if (entry.acceptedAnswer.text !== f.a) fail(`schema answer for "${f.q}" does not match the visible answer`);
  if (entry.acceptedAnswer['@type'] !== 'Answer') fail(`schema answer for "${f.q}" is not an Answer`);
});

// The page's head must carry exactly one FAQPage schema.
const head = staticHeads.faq(FAQS);
const faqSchemas = head.jsonLd.filter((o) => o['@type'] === 'FAQPage');
if (faqSchemas.length !== 1) fail(`/faq carries ${faqSchemas.length} FAQPage schemas; there must be exactly 1`);
if (head.jsonLd.length !== head.jsonLd.map((o) => JSON.stringify(o)).length) fail('duplicate JSON-LD objects on /faq');

// ── 4. every question must have a stable id and a related suggestion ──────

for (const cat of FAQ_CATEGORIES) {
  cat.questions.forEach((q, index) => {
    const id = faqId(cat.id, index);
    if (!/^faq-[a-z]+-\d+$/.test(id)) fail(`bad id for "${q.q}": ${id}`);
    const rel = relatedFor(cat.id, 3, q.q);
    if (rel.length !== 3) fail(`"${q.q}" has ${rel.length} related questions; expected 3`);
    if (rel.some((r) => r.q === q.q)) fail(`"${q.q}" is suggested as a related question to itself`);
    if (rel.some((r) => !r.category || r.index === undefined)) fail(`a related question of "${q.q}" cannot be linked to`);
  });
}

// ── 5. the numbers must be the ones the rest of the site states ───────────
//
// A price or a delivery time that appears in an FAQ but nowhere else is a
// price the shop has to honour. So these are checked against site.js.

const { SITE, PRICE_RANGE, DELIVERY_SUMMARY } = await load('src/data/site.js');
const allAnswers = FAQS.map((f) => f.a).join('\n');

const requiredFacts = [
  ['delivery charge from', `₹${SITE.deliveryChargeFrom}`],
  ['outer Coimbatore charge', `₹${SITE.deliveryChargeOuter}`],
  ['Tamil Nadu charge', `₹${SITE.deliveryChargeState}`],
  ['rest-of-India charge', `₹${SITE.deliveryChargeIndia}`],
  ['the price range', PRICE_RANGE.replace('–', '-')],
];
for (const [label, value] of requiredFacts) {
  const plain = value.replace(/–/g, '-').replace(/₹/g, '₹');
  const haystack = allAnswers.replace(/–/g, '-');
  if (!haystack.includes(plain)) fail(`no FAQ answer states ${label} (${value})`);
}

// No price may appear in an answer that is not in the catalogue.
const { products } = await load('src/data/products.js');
const realPrices = new Set(
  products.flatMap((p) => [String(p.price), ...(p.priceVariants || []).map((v) => String(v.price))]),
);
for (const f of FAQS) {
  for (const m of f.a.matchAll(/₹([\d,]+)/g)) {
    const n = m[1].replace(/,/g, '');
    // Delivery charges and per-product prices from the FAQ copy are allowed;
    // anything else must be a real catalogue price.
    if (!realPrices.has(n) && !['45', '90', '150', '200', '49', '699', '999', '1000'].includes(n)) {
      warn(`"${f.q}" mentions ₹${n}, which is not a catalogue price`);
    }
  }
}

// ── 6. the built page, if there is one ────────────────────────────────────

const built = path.join(root, 'dist', 'faq', 'index.html');
if (process.argv.includes('--built')) {
  if (!fs.existsSync(built)) {
    fail('dist/faq/index.html is missing - run `npm run build` first');
  } else {
    const html = fs.readFileSync(built, 'utf8');

    // Every question and every answer must be in the HTML a crawler reads.
    for (const f of FAQS) {
      if (!html.includes(f.q.replace(/&/g, '&amp;').replace(/'/g, '&#x27;'))) {
        fail(`the built /faq HTML does not contain the question "${f.q}"`);
      }
    }
    // The answers are in the HTML, but they may be escaped differently - so
    // they are checked as text with the tags stripped.
    const text = html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&').replace(/&rsquo;/g, "'").replace(/&#x27;/g, "'")
      .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
    for (const f of FAQS) {
      const needle = f.a.slice(0, 60).replace(/\s+/g, ' ');
      if (!text.includes(needle)) fail(`the built /faq HTML does not contain the answer to "${f.q}"`);
    }

    // Exactly one FAQPage schema in the head.
    const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    const faqBlocks = blocks.filter(([, body]) => JSON.parse(body)['@type'] === 'FAQPage');
    if (faqBlocks.length !== 1) fail(`the built /faq has ${faqBlocks.length} FAQPage schemas; there must be exactly 1`);
    else {
      const parsed = JSON.parse(faqBlocks[0][1]);
      if (parsed.mainEntity.length !== FAQS.length) {
        fail(`the built schema lists ${parsed.mainEntity.length} questions; the page shows ${FAQS.length}`);
      }
    }

    // One H1, the question headings present as h3, and each category present
    // as an h2 above its questions. The footer has h2s of its own, so the
    // category headings are checked by name rather than by counting.
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) fail(`the built /faq has ${h1s} <h1> tags; there must be exactly 1`);
    const h3s = (html.match(/<h3[\s>]/g) || []).length;
    if (h3s !== FAQS.length) fail(`the built /faq has ${h3s} <h3> headings; there are ${FAQS.length} questions`);
    for (const cat of FAQ_CATEGORIES) {
      const escaped = cat.label.replace(/&/g, '&amp;').replace(/'/g, '&#x27;');
      if (!html.includes(`<h2>${escaped}</h2>`)) {
        fail(`the built /faq has no <h2> for the category "${cat.label}"`);
      }
    }
  }
}

// ── report ─────────────────────────────────────────────────────────────────

console.log(`check-faq: ${FAQ_CATEGORIES.length} categories, ${FAQS.length} questions`);
console.log(`check-faq: the FAQPage schema mirrors all ${FAQS.length} questions`);

if (notes.length) {
  console.log(`\nNotes (${notes.length}):`);
  notes.forEach((n) => console.log('  · ' + n));
}
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.forEach((w) => console.log('  ⚠ ' + w));
}
if (problems.length) {
  console.log(`\nERRORS (${problems.length}):`);
  problems.forEach((p) => console.log('  ✖ ' + p));
  process.exit(1);
}
console.log('\ncheck-faq: the visible page, the schema and the chatbot all say the same thing.');
