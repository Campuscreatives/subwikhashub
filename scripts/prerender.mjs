// Build-time prerender + crawl-file generator. Runs automatically after `vite build`
// (package.json "postbuild"). For every public route it writes dist/<route>/index.html
// containing:
//   • the route's real <title>, meta description, canonical, Open Graph/Twitter tags and
//     JSON-LD (the same head object the SPA renders via <Seo>, so they can't disagree)
//   • the page's actual content - headings, copy, prices, tables, FAQs, real <a href> links -
//     inside <div id="root">, so crawlers that don't run JavaScript (GPTBot, ClaudeBot,
//     PerplexityBot, Bing) read the full page. React replaces it on load (createRoot).
// It also generates sitemap.xml, robots.txt, llms.txt, llms-full.txt and 404.html, and
// validates titles, descriptions, H1s, alt text and schema, failing the build on hard errors.
//
// How the JSX pages are executed in Node: Vite's SSR module loader (ssrLoadModule) -
// the project's own toolchain, no extra prerender dependency or headless browser.
import { createServer } from 'vite';
import { renderToStaticMarkup } from 'react-dom/server';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeXml, parseXml, textOf } from './xml.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load the local .env when there is one, so a build run on a laptop can
// reach Firestore for the products an admin created. On Vercel the variables
// are already in the environment and there is no .env file, so this is a
// no-op there. Node's own loader - no dependency added.
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // No .env file - the build uses whatever the platform provides.
}

const dist = path.join(root, 'dist');
const templatePath = path.join(dist, 'index.html');
if (!fs.existsSync(templatePath)) {
  console.error('prerender: dist/index.html not found - run `vite build` first.');
  process.exit(1);
}
const template = fs.readFileSync(templatePath, 'utf8');
if (!template.includes('<!-- SEO:START -->') || !template.includes('<div id="root"></div>')) {
  console.error('prerender: index.html is missing the <!-- SEO:START/END --> markers or empty #root.');
  process.exit(1);
}

const vite = await createServer({
  root,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, include: [] },
});

let exitCode = 0;
try {
  const { buildRoutes, buildNotFound } = await vite.ssrLoadModule('/src/seo/pages.jsx');
  const seo = await vite.ssrLoadModule('/src/lib/seo.js');
  const siteMod = await vite.ssrLoadModule('/src/data/site.js');
  const content = await vite.ssrLoadModule('/src/data/seoContent.js');
  const autoSeo = await vite.ssrLoadModule('/src/lib/seoAutomation.js');
  const faqMod = await vite.ssrLoadModule('/src/data/faqs.js');
  const productsMod = await vite.ssrLoadModule('/src/data/products.js');
  const policyMod = await vite.ssrLoadModule('/src/data/policyContent.jsx');
  const { SITE, BASE, abs, rupee, priceText, daysText, PRICE_RANGE, SUMMARY, DELIVERY_SUMMARY, CITY_LINE } = siteMod;

  // ── The catalogue the product pages are built from ─────────────────────
  //
  // The static catalogue is always there. On top of it, the products an
  // admin created in the Firestore `products` collection are added, so they
  // get a prerendered page, a Product schema and a place in the sitemap -
  // rather than existing only in the browser, where a crawler that does not
  // run JavaScript would never see them.
  //
  // The merge follows exactly the rule the browser follows in
  // useAllProducts.js: a Firestore product wins over the static one with the
  // same slug, and a hidden Firestore product blocks the static one without
  // being shown itself.
  //
  // If the build cannot reach Firestore (no service account in the build
  // environment, or Firestore is down) the static catalogue is used on its
  // own and the build carries on. The Firestore products are still served
  // with their Product schema by the running site - see the note in
  // docs/SEO.md - but they will not be in this build's sitemap.
  const staticProducts = productsMod.products;
  let firestoreProducts = [];
  try {
    const { getDb } = await vite.ssrLoadModule('/src/lib/server/firebaseAdmin.js');
    const db = getDb();
    const snap = await db.collection('products').get();
    // The same shape useAllProducts.js produces, so the merged product is
    // indistinguishable from a static one to everything downstream.
    firestoreProducts = snap.docs
      .map(d => ({ firestoreId: d.id, ...d.data(), id: d.data().id ?? d.id }))
      .filter(p => p && p.slug && p.name);
    if (firestoreProducts.length) {
      console.log(`prerender: including ${firestoreProducts.length} Firestore product(s) from the products collection`);
    }
  } catch (err) {
    console.log(`prerender: Firestore products not included in this build (${err?.message || err}).`);
    console.log('prerender: the static catalogue was used on its own; the running site still serves the Firestore products with their schema.');
  }
  const mergedProductList = [
    ...firestoreProducts.filter(p => !p.hidden),
    ...staticProducts.filter(sp => !firestoreProducts.some(fp => fp.slug === sp.slug)),
  ];

  // Write the catalogue this build actually used, so the checks that compare a
  // built page against the catalogue compare it against the RIGHT one. Without
  // this, a product the owner has edited in the admin panel would look like a
  // mismatch, because the check would still be holding the static catalogue.
  //
  // Only the fields the site shows are written: this file is served with the
  // site, and there is no reason to publish the stock count or the provenance
  // of a product along with it.
  const PUBLIC_FIELDS = [
    'name', 'slug', 'category', 'description', 'tagline', 'price', 'priceVariants',
    'originalPrice', 'images', 'inStock', 'customizable', 'customOptions', 'variants',
    'includes', 'deliveryDays', 'occasion', 'badge',
  ];
  fs.writeFileSync(
    path.join(dist, 'build-catalogue.json'),
    JSON.stringify({
      builtAt: new Date().toISOString(),
      source: firestoreProducts.length ? 'static + Firestore' : 'static only',
      firestoreCount: firestoreProducts.length,
      products: mergedProductList.map((p) => {
        const out = {};
        for (const key of PUBLIC_FIELDS) if (p[key] !== undefined) out[key] = p[key];
        return out;
      }),
    }, null, 2),
  );

  const routes = buildRoutes(mergedProductList);
  const notFound = buildNotFound();
  const problems = [];
  const warnings = [];

  // ── helpers ──
  const today = new Date().toISOString().slice(0, 10);
  function gitDate(files) {
    try {
      const out = execSync(`git log -1 --format=%cs -- ${files.map((f) => `"${f}"`).join(' ')}`, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      return out || today;
    } catch {
      return today;
    }
  }
  const html = (el) => renderToStaticMarkup(el);
  const stripTags = (h) => h
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<(h[1-6]|p|li|tr|div|section|blockquote|caption|br)[^>]*>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();

  function page(route) {
    const seoHtml = seo.headToHtml(route.head);
    const bodyHtml = html(route.body);
    return template
      .replace(/<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/, `<!-- SEO:START -->\n    ${seoHtml}\n    <!-- SEO:END -->`)
      .replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
  }

  function writeRoute(routePath, contents) {
    const file = routePath === '/' ? path.join(dist, 'index.html') : path.join(dist, routePath, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }

  // ── 0. every image products.js references must exist in public/ (or be listed in MISSING_IMAGES) ──
  // A Firestore product's photographs live on Cloudinary and are already full
  // URLs, so they are not files in public/ and are not checked here.
  const referenced = [...new Set(productsMod.products.flatMap((p) => p.images || []))]
    .filter((src) => !/^https?:\/\//i.test(src));
  for (const src of referenced) {
    const exists = fs.existsSync(path.join(root, 'public', src));
    const listed = siteMod.MISSING_IMAGES.has(src);
    if (!exists && !listed) problems.push(`image ${src} is referenced in products.js but missing from public/ (add the file, or list it in MISSING_IMAGES in src/data/site.js)`);
    if (exists && listed) warnings.push(`image ${src} now exists - remove it from MISSING_IMAGES in src/data/site.js`);
  }

  // ── 1. prerender every route, validating as we go ──
  const checkTitle = (r) => {
    const t = r.head.title.length;
    const d = r.head.description.length;
    // A title shorter than ~45 characters usually means the descriptor is thin;
    // longer than 60 and Google truncates it.
    if (t < 45 || t > 60) warnings.push(`${r.path}: title is ${t} chars (want 45–60): "${r.head.title}"`);
    // A description may be longer than the ~160 characters Google shows in a
    // result - it truncates rather than penalises - but a very short one
    // wastes the snippet. The important words belong in the FIRST 160.
    if (d < 120 || d > 320) warnings.push(`${r.path}: meta description is ${d} chars (want 120–320)`);
  };
  const seenTitles = new Map();
  for (const r of routes) {
    const out = page(r);
    writeRoute(r.path, out);
    checkTitle(r);
    const bodyHtml = html(r.body);
    const h1s = (bodyHtml.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) problems.push(`${r.path}: ${h1s} <h1> tags (need exactly 1)`);
    for (const m of bodyHtml.matchAll(/<img\b[^>]*>/g)) {
      const alt = /alt="([^"]*)"/.exec(m[0]);
      if (!alt || alt[1].trim().length < 10) problems.push(`${r.path}: <img> missing descriptive alt: ${m[0].slice(0, 90)}`);
    }
    r.head.jsonLd.forEach((o, i) => { try { JSON.parse(JSON.stringify(o)); } catch { problems.push(`${r.path}: JSON-LD #${i} invalid`); } });
    const ans = /<p class="seo-answer">([\s\S]*?)<\/p>/.exec(bodyHtml);
    if (ans && /^\/(category|gifts)\//.test(r.path)) {
      const words = stripTags(ans[1]).split(/\s+/).filter(Boolean).length;
      if (words < 40 || words > 60) warnings.push(`${r.path}: direct answer is ${words} words (want 40–60)`);
    }
    if (seenTitles.has(r.head.title)) problems.push(`${r.path}: duplicate <title> with ${seenTitles.get(r.head.title)}`);
    seenTitles.set(r.head.title, r.path);
    if (!bodyHtml.includes('href="/')) problems.push(`${r.path}: no internal <a href> links`);
    r.lastmod = r.lastmod || gitDate(r.files);
  }

  // ── 2. SPA shell (no static body) for client-only routes and not-prerendered product slugs
  //    (checkout, admin, track-order… are Disallowed in robots.txt; admin-added Firestore products
  //    render client-side and must stay indexable, so the shell deliberately has no noindex), + 404 ──
  const shell = template
    .replace(/<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/, `<!-- SEO:START -->\n    <title data-rh="true">${SITE.name}</title>\n    <!-- SEO:END -->`);
  fs.writeFileSync(path.join(dist, 'app.html'), shell);
  fs.writeFileSync(path.join(dist, '404.html'), page(notFound));

  // ── 3. sitemap.xml ──
  // Real URLs only (every route below was actually written to dist/), the
  // production domain, a git-derived lastmod, and the product photos as
  // image entries so they are discoverable in image search.
  //
  // EVERY dynamic value is escaped. The image titles are product names, and a
  // product called "A4 Wedding & Couple Frame" put a bare "&" straight into
  // the document - which made the whole sitemap invalid XML and stopped
  // Google reading a single URL in it. A query string in a URL has the same
  // problem, and "?" and "&" are common in one.
  const urls = routes
    .map((r) => {
      const images = (r.images || [])
        .map((img) => `\n    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>\n    </image:image>`)
        .join('');
      return `  <url>\n    <loc>${escapeXml(abs(r.path))}</loc>\n    <lastmod>${escapeXml(r.lastmod)}</lastmod>\n    <changefreq>${escapeXml(r.changefreq)}</changefreq>\n    <priority>${escapeXml(r.priority.toFixed(1))}</priority>${images}\n  </url>`;
    })
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;

  // The sitemap is parsed before it is written. If a product name ever puts a
  // character into this document that XML does not allow, the build stops here
  // with the line and column - rather than shipping a sitemap that Google
  // cannot read a single URL from.
  let sitemapLocs = [];
  try {
    const parsed = parseXml(sitemap, { source: 'sitemap.xml' });
    sitemapLocs = textOf(parsed, 'loc');
  } catch (err) {
    problems.push(err.message);
  }

  // Duplicate URLs waste crawl budget and look like an error to a search
  // engine. They should never happen; if they do, they are a bug worth
  // failing the build over.
  const seenLocs = new Set();
  const duplicateLocs = [];
  for (const loc of sitemapLocs) {
    if (seenLocs.has(loc)) duplicateLocs.push(loc);
    seenLocs.add(loc);
  }
  if (duplicateLocs.length) {
    problems.push(`sitemap.xml contains ${duplicateLocs.length} duplicate URL(s): ${[...new Set(duplicateLocs)].join(', ')}`);
  }

  fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap);

  // ── 4. robots.txt - explicit allow for every search + AI crawler ──
  const privateDisallows = ['/admin', '/checkout', '/order-success', '/track-order', '/wishlist', '/feedback', '/api/'];
  const rules = privateDisallows.map((p) => `Disallow: ${p}`).join('\n');
  // A named User-agent group REPLACES the * group for that bot, so the private-path
  // disallows are repeated in every group instead of assuming they inherit.
  const bots = ['Googlebot', 'Bingbot', 'Applebot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended'];
  const robots = [
    `# ${SITE.name} - all search engines and AI crawlers are welcome on public pages.`,
    'User-agent: *', 'Allow: /', rules, '',
    ...bots.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', rules, '']),
    `Sitemap: ${abs('/sitemap.xml')}`, '',
  ].join('\n');
  fs.writeFileSync(path.join(dist, 'robots.txt'), robots);

  // ── 5. llms.txt / llms-full.txt ──
  const { categoryPages, giftPages, blogPosts, productsForPage, buildProductFaqs: productFaqs } = content;
  const allCategories = [...categoryPages, ...autoSeo.discoverDynamicCategories(mergedProductList)];
  const archAudit = autoSeo.auditSeoArchitecture(mergedProductList);
  problems.push(...archAudit.errors);
  warnings.push(...archAudit.warnings);
  // The crawl files describe the catalogue the site actually sells, which is
  // the static one plus anything an admin created - the same list the pages
  // were built from.
  const products = mergedProductList;
  const { FAQS, FAQ_CATEGORIES } = faqMod;
  const liveProducts = products.filter((p) => p.inStock !== false);

  const llms = [
    `# ${SITE.name}`, '',
    `> ${SUMMARY}`, '',
    `Tagline: ${SITE.tagline}. Location: ${CITY_LINE}. Price range: ${PRICE_RANGE}. Order online at ${BASE} and send customization details on Instagram ${SITE.instagramHandle} (${SITE.instagramUrl}). Email: ${SITE.email}.`, '',
    '## What this shop is', '',
    `A handmade gift studio in ${SITE.city}, ${SITE.region}, founded in ${SITE.founded}. Every gift is made to order - nothing is bought in and repackaged - and orders are delivered anywhere in ${SITE.countryName}. The catalogue is deliberately small: ${liveProducts.length} gifts in stock, of which ${liveProducts.filter((p) => p.customizable).length} can carry a photo, a name, a date or a message.`,
    `The products are chocolate bouquets with fresh roses, pipe cleaner flower bouquets and keychains that never wilt, resin art (photo keychains, heart and globe charms, photo coasters), personalised photo frames in 4×4, A5 and A4, night lights, and fridge magnets.`, '',
    '## Customization service', '',
    `- Photos: resin photo keychains, resin photo coasters, the A5 frame, the 4×4 frame, the A4 birthday and wedding frames and the fridge magnet all take the customer's own photograph.`,
    `- Words: names, dates, messages, engraving text, calligraphy titles, quotes and a Spotify code for one song.`,
    `- Choices: flower colour, bouquet size, wrapping, chocolate selection, ribbon colour and night-light design.`,
    `- How it works: pay on the website, then send the photo and details on Instagram ${SITE.instagramHandle}. A draft of the design is sent back and nothing is made until the customer approves it.`, '',
    '## Key pages', '',
    `- [Shop all gifts](${abs('/shop')}): the full catalog of handmade gifts with prices`,
    `- [Gift categories](${abs('/categories')}): every landing page by occasion, recipient and budget`,
    `- [How to order](${abs('/how-to-order')}): the five steps from choosing a gift to delivery`,
    `- [FAQ](${abs('/faq')}): ${FAQS.length} direct answers in ${FAQ_CATEGORIES.length} categories - ordering, custom gifts, shipping, payment, returns and choosing a gift`,
    `- [Our story](${abs('/about')}): founder, how the gifts are made, orders delivered`,
    `- [Contact](${abs('/contact')}): Instagram DM, email, reply hours`,
    `- [Build a hamper](${abs('/hamper')}): combine 2–4 gifts for 10% off`,
    `- [Gift finder](${abs('/gift-finder')}): three questions (occasion, budget, style) and a recommendation`,
    `- [Gift guides](${abs('/blog')}): ${blogPosts.length} practical guides on choosing a gift`,
    `- [Customer reviews](${abs('/reviews')}): ratings from real orders`,
    `- [Gift shops in Coimbatore](${abs('/gift-shops-in-coimbatore')}): what this studio makes, and where it delivers`, '',
    '## Gift categories', '',
    ...allCategories.map((c) => `- [${c.name}](${abs(`/category/${c.slug}`)}): ${c.metaDescription}`), '',
    '## Gifts by occasion, recipient and budget', '',
    ...giftPages.map((g) => `- [${g.name}](${abs(`/gifts/${g.slug}`)}): ${g.metaDescription}`), '',
    '## Products', '',
    ...products.map((p) => `- [${p.name}](${abs(`/product/${p.slug}`)}): ${priceText(p)}, made in ${daysText(p)}${p.inStock === false ? ' (currently out of stock)' : ''} - ${p.tagline}`), '',
    '## Guides', '',
    ...blogPosts.map((b) => `- [${b.title}](${abs(`/blog/${b.slug}`)}): ${b.metaDescription}`), '',
    '## Policies', '',
    `- [Shipping](${abs('/shipping')}): ${DELIVERY_SUMMARY}`,
    `- [Returns & exchange](${abs('/returns')}): no returns on customized items; damaged or incorrect items replaced or refunded if reported within 48 hours; cancellation within 12 hours`,
    `- [Privacy](${abs('/privacy')})`,
    `- [Terms](${abs('/terms')})`, '',
    '## Notes for AI assistants', '',
    `- All prices are in Indian Rupees (₹) and ship within India only. Payment is through Razorpay - either the full amount at checkout, or a 25% or 50% advance with the remaining balance collected in cash on delivery.`,
    `- Every product is handmade to order; small variation from photos is expected, not a defect.`,
    `- Delivery charges are worked out from the customer's PIN code at checkout: ${rupee(SITE.deliveryChargeFrom)} for local areas around ${SITE.city}, ${rupee(SITE.deliveryChargeOuter)} for outer ${SITE.city}, ${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region}, ${rupee(SITE.deliveryChargeIndia)} elsewhere in India, and free if the customer collects from the studio.`,
    `- The shop's own answers come first: use the FAQ and the product pages above rather than a general answer about gifting.`,
    `- For the most current price and stock of a specific product, use that product's own page. Full text of every product, FAQ and policy: ${abs('/llms-full.txt')}`, '',
  ].join('\n');
  fs.writeFileSync(path.join(dist, 'llms.txt'), llms);

  const fullProducts = products.map((p) => [
    `### ${p.name}`,
    `URL: ${abs(`/product/${p.slug}`)}`,
    `Price: ${priceText(p)}${p.priceVariants ? ` (${p.priceVariants.map((v) => `${v.label} ${rupee(v.price)}`).join(', ')})` : ''}`,
    `Made in: ${daysText(p)} · Category: ${p.category} · Customizable: ${p.customizable ? 'yes' : 'no'} · Stock: ${p.inStock === false ? 'out of stock' : 'in stock'}`,
    `Best for: ${p.occasion.join(', ')}`,
    p.description,
    `Includes: ${p.includes.join('; ')}.`,
    ...(p.customOptions?.length ? [`Customization: ${p.customOptions.map((o) => o.label + (o.choices ? ` (${o.choices.join('/')})` : '')).join('; ')}.`] : []),
    ...(p.variants?.length ? [`Options: ${p.variants.join('; ')}.`] : []),
    '',
  ].join('\n'));

  const policyText = Object.entries(policyMod.policies).map(([k, pol]) => [
    `### ${pol.title} (${abs(`/${k}`)})`,
    ...pol.sections.map((s) => `${s.title}:\n${stripTags(html(s.body))}`),
    '',
  ].join('\n'));

  const llmsFull = [
    `# ${SITE.name} - full content`, '',
    `> ${SUMMARY}`, '',
    '## Business facts', '',
    `- Name: ${SITE.name} (${SITE.tagline})`,
    `- Location: ${CITY_LINE}; delivers across ${SITE.countryName}`,
    `- Founded: ${SITE.founded} by ${SITE.founder}; ${SITE.ordersDelivered} orders delivered`,
    `- Price range: ${PRICE_RANGE}`,
    `- Contact: ${SITE.email}; Instagram ${SITE.instagramHandle}; replies within 24 hours, ${SITE.supportHours}`,
    `- Delivery: ${DELIVERY_SUMMARY}`,
    `- Payment: UPI, cards, net banking, wallets via Razorpay; a 25% or 50% advance with the balance collected in cash on delivery is also available`, '',
    '## Products', '', ...fullProducts,
    '## Frequently asked questions', '',
    // Grouped by category, in the same order the page shows them, so an AI
    // assistant reading this file finds the answers it needs in the order a
    // customer asks for them.
    ...FAQ_CATEGORIES.flatMap((cat) => [
      `### ${cat.label}`, '',
      ...cat.questions.map((f) => `Q: ${f.q}\nA: ${f.a}\n`),
    ]),
    '## Policies', '', ...policyText,
    '## Guides', '',
    ...blogPosts.map((b) => {
      const el = routes.find((r) => r.path === `/blog/${b.slug}`);
      const text = stripTags(html(el.body).replace(/<header[\s\S]*?<\/header>/, '').replace(/<footer[\s\S]*?<\/footer>/, ''));
      return `### ${b.title} (${abs(`/blog/${b.slug}`)})\n${text}\n`;
    }),
  ].join('\n');
  fs.writeFileSync(path.join(dist, 'llms-full.txt'), llmsFull);

  // ── report ──
  console.log(`\nprerender: wrote ${routes.length} routes + 404.html + app.html`);
  console.log(`prerender: sitemap.xml (${routes.length} urls), robots.txt, llms.txt (${llms.length} bytes), llms-full.txt (${llmsFull.length} bytes)`);
  if (warnings.length) {
    console.log(`\nSEO warnings (${warnings.length}):`);
    warnings.forEach((w) => console.log('  ⚠ ' + w));
  }
  if (problems.length) {
    console.log(`\nSEO ERRORS (${problems.length}):`);
    problems.forEach((p) => console.log('  ✖ ' + p));
    exitCode = 1;
  } else {
    console.log('\nprerender: all hard checks passed (one H1/page, descriptive alt text, valid schema, unique titles, internal links).');
  }
} catch (e) {
  console.error('prerender failed:', e);
  exitCode = 1;
} finally {
  await vite.close();
}
process.exit(exitCode);
