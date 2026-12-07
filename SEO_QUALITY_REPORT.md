# SEO QUALITY CHECKLIST & VALIDATION REPORT — Subwikha's Hub

**Website:** https://subwikha.campuscreatives.in/  
**Standards:** Google Search Essentials & People-First Content Guidelines  
**Validator Script:** `scripts/validate-seo-quality.mjs` (`npm run check:quality`)  
**Last Validated:** 2026-12-07

---

## 1. People-First Content Quality Checklist (Pre-Publish Gate)

Every new or updated product, category, occasion, local, or guide page must pass all checks below before publishing:

- [x] **Customer Helpfulness:** Does the page answer real buyer questions (price, materials, what is included, customization steps, making time, delivery zones) rather than generic filler?
- [x] **Uniqueness:** Are titles, meta descriptions, H1s, introductions, and product descriptions written specifically for that page (no copy-pasted boilerplate across products or doorway pages)?
- [x] **Factual Accuracy:** Do all prices, delivery charges, making timelines, stock flags, and payment rules match `src/data/products.js` and `src/data/site.js`? (No invented physical street addresses or fabricated reviews.)
- [x] **Search Intent Alignment:** Does each URL satisfy its actual user intent (discovery/comparison for guides, browsing/filtering for categories/occasions, exact specifications & buying options for products, local pickup/delivery clarity for `/gift-shops-in-coimbatore`)?
- [x] **Natural Readability:** Does every heading, intro, and FAQ sound natural when read aloud? (No rigid keyword-density targets or awkward keyword chains.)
- [x] **Natural Local SEO:** Is "Coimbatore" used naturally where helpful (local landing page, About/Contact, shipping/pickup context) rather than forced into every pan-India title, heading, or image `alt` attribute?
- [x] **Descriptive Image Alt Text:** Does every `alt` attribute describe the actual visual subject without stuffing keywords or appending city names repeatedly?
- [x] **Natural Internal Linking:** Do internal links point to in-stock, relevant destinations using varied, natural anchor text?

---

## 2. Automated SEO Quality Validation Summary

Run command: `npm run check:quality` (against built `dist/` HTML and product/content sources)

| Check Category | Status | Result Observed |
|---|---|---|
| Exact Duplicate `<title>` / `<meta description>` | Pass | **0** duplicates across 71 built pages |
| Near-Duplicate `<title>` (≥ 85% token overlap) | Pass | **0** near-duplicates |
| Unnatural / Repetitive `<h1>` Headings | Pass | **0** warnings (`1` `<h1>` per page, natural phrasing) |
| Forced City Name in Non-Local `<title>` Tags | Pass | **0** non-local titles contain `"Coimbatore"` |
| Image `alt` Text Keyword / City Stuffing | Pass | **0** non-local `alt` stuffing warnings |
| Similar / Copy-Pasted Product Descriptions (≥ 60% overlap) | Pass | **0** product pairs flagged across 19 static products |
| Thin (< 2 items) or High-Overlap (≥ 85%) Category/Gift Pages | Pass | **0** thin collections, **0** high-overlap pairs across 20 collections |
| Out-of-Stock Product Promotions in Guides | Pass | **0** out-of-stock SKUs recommended as buyable in `/blog/*` |
| Excessive Body Word Repetition (Advisory Only) | Advisory | **4** non-blocking advisories for legitimate product nouns (`pipe`, `cleaner`, `flower`, `letter`) |

### Non-Blocking Warnings Remaining (Explained)
- **`/faq` (11), `/categories` (7), `/blog` (5), `/` (5) mentions of `"Coimbatore"` in body copy:** Expected factual references across multi-section index and FAQ pages (e.g., `/faq` explains studio pickup areas and PIN-code delivery zones across multiple Q&As; `/categories` and `/blog` aggregate collection/guide summaries).
- **Readability advisories (non-blocking, never auto-rejected):** `pipe` (16x) and `cleaner` (14x) on `/category/pipe-cleaner-flowers`, `flower` (19x) on `/product/pipe-cleaner-flower-bouquet`, and `letter` (19x) on `/product/resin-letter-keychain` occur naturally in product titles, price tables, includes lists, and FAQs describing those specific items.

---

## 3. Quality Improvements Applied During Audit

Before refinement, the first `validate-seo-quality.mjs` pass surfaced **42 quality warnings**, all of which were resolved down to **4 factual index/FAQ mentions** and **0 critical issues**:

1. **Removed Forced City Names from Image Alt Text (241 attributes fixed):**
   - `productImageAlt()` in `src/lib/seo.js` and card `alt` attributes in `src/pages/Categories/Categories.jsx` previously appended `"handmade in Coimbatore"` to every product and category image. Now each `alt` describes the actual item visually.
   - Sitemap `<image:title>` entries in `src/seo/pages.jsx` now pair the product name with its tagline instead of repeating `"handmade in Coimbatore"`.
2. **Focused Pan-India Titles & H1s on Gift Intent (19 `<title>` tags fixed):**
   - Removed `"in Coimbatore"` from pan-India pages (`/shop`, `/categories`, `/category/*`, `/gifts/*`, `/gift-finder`, `/blog`, `/faq`, `/reviews`, and product fallback titles) while keeping Coimbatore naturally on `/gift-shops-in-coimbatore`, `/blog/personalized-gifts-in-coimbatore-guide`, `/about`, `/contact`, and studio origin notes.
3. **Reduced Repetitive City Boilerplate in Product & Delivery Copy:**
   - Tightened `DELIVERY_SUMMARY` (`src/data/site.js`), `buildProductFaqs()` (`src/data/seoContent.js`), and `HomeBody` (`src/seo/pages.jsx`) so product pages mention Coimbatore concisely (1–2 times instead of 8 times).
4. **Eliminated 100% Product-Set Overlap Between `/gifts/anniversary` and `/gifts/for-couples`:**
   - Curated `/gifts/for-couples` around shared keepsakes and room/desk gifts (couple frames, coasters, photo & initial keychains, chocolate bouquet, panda lamp, sunflower pot) so it offers distinct value from `/gifts/anniversary`.
5. **Removed Out-of-Stock Recommendations from Guides:**
   - Replaced `custom-fridge-magnet` (`inStock: false`) links and recommendations in `src/data/blogLocal.js` (`how-to-choose-a-birthday-gift`, `personalized-gift-ideas`, `affordable-customized-gifts`) with live in-stock products (`custom-4x4-frame`, `resin-photo-keychain`).
6. **Cleaned Up Repeated Words in Headings:**
   - Refined 4 H1 headings in `src/data/seoContent.js` and `src/data/blogLocal.js` (`bouquets`, `chocolate-bouquet-vs-flower-bouquet`, `personalized-photo-frame-ideas`, `gifts-for-mother-and-father-india`) so no H1 repeats target keywords awkwardly.

---

## 4. Ongoing Quality Gate Commands

Run after any content, product, or category update:

```bash
npm run build
npm run check:seo
npm run check:schema
npm run check:ids
npm run check:products
npm run check:sitemap
npm run check:faq -- --built
npm run check:coverage
npm run check:quality
```
