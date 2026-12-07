// Maintainable SEO Automation & Dynamic Category System.
// Plain ES module (no browser APIs) so both the React SPA and scripts/prerender.mjs
// or validation scripts can use the exact same rules.
import { categories } from '../data/products.js';
import { SITE, rupee, priceOf } from '../data/site.js';
import { categoryPages, giftPages, listStats, productsForPage } from '../data/seoContent.js';

const SUFFIX = ` | ${SITE.name}`;

function fitText(options, min, max) {
  return (
    options.find((s) => s.length >= min && s.length <= max)
    || [...options].sort((a, b) => Math.abs(a.length - (min + max) / 2) - Math.abs(b.length - (min + max) / 2))[0]
  );
}

/**
 * Generates unique SEO metadata, H1, answer box, buying details and FAQs for a
 * newly introduced product category that has at least 2 genuine in-stock items.
 */
export function buildAutoCategory(slug, label, matchFn, catalogue) {
  const list = catalogue.filter((p) => p.inStock !== false && matchFn(p));
  if (list.length < 2) return null;

  const stats = listStats(list);
  const titleOptions = [
    `Handmade ${label} Online in India${SUFFIX}`,
    `Buy ${label} in ${SITE.city}${SUFFIX}`,
    `Custom ${label} Online${SUFFIX}`,
    `${label} Gifts${SUFFIX}`,
  ];
  const descOptions = [
    `Shop ${list.length} handmade ${label.toLowerCase()} from ${SITE.name} in ${SITE.city}, priced ${stats.range}. Made to order in ${stats.days} business days and delivered across India.`,
    `Order ${label.toLowerCase()} handmade to order in ${SITE.city} (${stats.range}). Ready in ${stats.days} business days with secure Razorpay checkout and pan-India delivery.`,
  ];

  const customizableCount = list.filter((p) => p.customizable).length;
  const sampleNames = list.slice(0, 3).map((p) => `${p.name} (${rupee(priceOf(p).low)})`).join(', ');

  return {
    slug,
    name: label,
    h1: `Handmade ${label} - Made to Order in ${SITE.city}`,
    metaTitle: fitText(titleOptions, 45, 60),
    metaDescription: fitText(descOptions, 120, 160),
    match: matchFn,
    answer: (s) =>
      `${s.n} handmade ${label.toLowerCase()} are available at ${SITE.name}, priced ${s.range}. Popular options include ${sampleNames}. Every piece is crafted to order in ${SITE.city} in ${s.days} business days and couriered across ${SITE.countryName} in about ${SITE.transitTime}.`,
    details: [
      {
        h: `What is in our ${label.toLowerCase()} collection`,
        items: list.map((p) => `${p.name} (${rupee(priceOf(p).low)}) — ${p.tagline || p.description?.slice(0, 90)}`),
      },
      {
        h: 'Customization and delivery',
        items: [
          customizableCount > 0
            ? `${customizableCount} of ${list.length} gifts in this collection can be customized with your photo, text or colour preference.`
            : `All ${list.length} gifts in this collection are made to order in ${SITE.city}.`,
          `Making time is ${stats.days} business days, followed by ${SITE.transitTime} courier delivery across ${SITE.countryName}.`,
        ],
      },
    ],
    faqs: [
      {
        q: `How much do ${label.toLowerCase()} cost at ${SITE.name}?`,
        a: `Prices in our ${label.toLowerCase()} collection range from ${stats.range}, with PIN-code delivery starting at ${rupee(SITE.deliveryChargeFrom)} in local ${SITE.city} areas or free studio collection.`,
      },
      {
        q: `How long do ${label.toLowerCase()} take to make and deliver?`,
        a: `Each item takes ${stats.days} business days to craft in ${SITE.city}, plus about ${SITE.transitTime} for courier delivery across ${SITE.countryName}.`,
      },
    ],
    isDynamic: true,
  };
}

/**
 * Discovers any new product category in `catalogue` that isn't already represented by
 * an authored landing page in `categoryPages`, and returns an auto-generated page
 * object only when it holds >= 2 in-stock products (avoiding thin 1-item pages).
 */
export function discoverDynamicCategories(catalogue) {
  const coveredSlugs = new Set(categoryPages.map((c) => c.slug));
  const coveredProductCategories = new Set();
  for (const c of categoryPages) {
    for (const p of catalogue) {
      if (p.inStock !== false && c.match(p)) {
        coveredProductCategories.add(p.category);
      }
    }
  }

  const seenCats = new Map();
  for (const p of catalogue) {
    if (p.inStock === false || !p.category) continue;
    if (coveredProductCategories.has(p.category)) continue;
    const slug = String(p.category).toLowerCase().trim();
    if (coveredSlugs.has(slug)) continue;
    seenCats.set(slug, (seenCats.get(slug) || 0) + 1);
  }

  const dynamic = [];
  for (const [catId, count] of seenCats.entries()) {
    if (count < 2) continue;
    const catObj = categories.find((c) => c.id === catId);
    const label = catObj?.label || catId.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
    const built = buildAutoCategory(catId, label, (p) => p.category === catId, catalogue);
    if (built) dynamic.push(built);
  }
  return dynamic;
}

/**
 * Resolves either a curated category page or a genuine dynamic category page.
 */
export function resolveCategoryPage(slug, catalogue) {
  const curated = categoryPages.find((c) => c.slug === slug);
  if (curated) return curated;
  const dynamic = discoverDynamicCategories(catalogue);
  return dynamic.find((c) => c.slug === slug) || null;
}

/**
 * Checks for thin collections, duplicate titles/descriptions, and orphan products.
 * Returns { errors, warnings, stats }.
 */
export function auditSeoArchitecture(catalogue) {
  const errors = [];
  const warnings = [];
  const allCategories = [...categoryPages, ...discoverDynamicCategories(catalogue)];
  const inStock = catalogue.filter((p) => p.inStock !== false);

  for (const c of allCategories) {
    const list = productsForPage(c, catalogue);
    if (list.length < 2) {
      errors.push(`/category/${c.slug}: thin collection (${list.length} in-stock product; minimum 2 required)`);
    }
  }

  for (const g of giftPages) {
    const list = productsForPage(g, catalogue);
    if (list.length < 2) {
      errors.push(`/gifts/${g.slug}: thin collection (${list.length} in-stock product; minimum 2 required)`);
    }
  }

  // Ensure every in-stock product is included in at least 1 category page
  for (const p of inStock) {
    const inCat = allCategories.some((c) => productsForPage(c, catalogue).some((x) => x.slug === p.slug));
    if (!inCat) {
      warnings.push(`/product/${p.slug}: not matched by any /category/* landing page (category "${p.category}")`);
    }
  }

  // Check duplicate meta titles & descriptions across category + gift pages
  const seenTitles = new Map();
  const seenDescs = new Map();
  for (const page of [...allCategories.map((c) => ({ ...c, route: `/category/${c.slug}` })), ...giftPages.map((g) => ({ ...g, route: `/gifts/${g.slug}` }))]) {
    if (seenTitles.has(page.metaTitle)) {
      errors.push(`${page.route}: duplicate metaTitle with ${seenTitles.get(page.metaTitle)}`);
    }
    seenTitles.set(page.metaTitle, page.route);
    if (seenDescs.has(page.metaDescription)) {
      errors.push(`${page.route}: duplicate metaDescription with ${seenDescs.get(page.metaDescription)}`);
    }
    seenDescs.set(page.metaDescription, page.route);
  }

  return {
    errors,
    warnings,
    stats: {
      inStockProducts: inStock.length,
      totalProducts: catalogue.length,
      categoryPages: allCategories.length,
      giftPages: giftPages.length,
    },
  };
}
