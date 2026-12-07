# SEO CONTENT ROADMAP & ONGOING SYSTEM — Subwikha's Hub

**Website:** https://subwikha.campuscreatives.in/  
**Last Updated:** 2026-12-07

---

## 1. Competitor Gap Analysis

Based on live Indian e-commerce SERP & directory research across national gifting portals, niche craft stores, and Coimbatore local studios:

### A. Competitor Landscape
1. **National Mass-Market Portals (`fnp.com`, `igp.com`, `winni.in`, `floweraura.com`)**
   - **What they rank for:** Broad head terms (*personalized gifts*, *gifts under 500*, *gifts for girlfriend*, *online gift delivery Coimbatore*, *chocolate bouquets*, *photo frames*).
   - **Categories they cover:** Granular occasion/relationship trees (`gifts-for-girlfriend`, `wedding-gifts`, `housewarming-gifts`, `gifts-under-500`) + city delivery pages (`gift-delivery-coimbatore`).
   - **Their gap / weakness:** Mass-produced print-on-demand mugs/cushions, higher entry prices (chocolate bouquets typically ₹549–₹1,800+; resin keychains ₹500–₹950 on marketplaces), limited authentic handcraft, no draft-approval workflow before making, and extra flat shipping fees that break true "under ₹200" affordability.

2. **Quirky & Artisan Marketplaces (`oyehappy.com`, `zwende.com`, `heartmades.in`, `afzaai.in`)**
   - **What they rank for:** *customized gifts*, *unique handmade gifts*, *pipe cleaner flower bouquet India*, *everlasting bouquets*, *explosion boxes*.
   - **Their gap / weakness:** Specialized pipe-cleaner bouquet stores typically price bouquets at ₹299–₹1,999+ and focus exclusively on floral stems. They rarely offer ₹49–₹179 entry points, ₹149 resin photo keychains, Spotify-code Polaroid frames, or 25%/50% advance + cash-on-delivery balance via Razorpay.

3. **Coimbatore Local Gift Studios (`Sarah's Stack`, `Elora Craft`, `Evergreen Gifts`, `Your Gift Story`, `Signature Gifts`, `Justdial` listings)**
   - **What they rank for:** *gift shops in Coimbatore*, *personalized gifts Coimbatore*, *handmade gift dealers Coimbatore*.
   - **Their gap / weakness:** Many operate as Instagram-only DM shops or basic brochure sites without instant online checkout, PIN-code delivery calculation, live photo-crop preview tools, build-time prerendered HTML, or `Product` / `FAQPage` / `LocalBusiness` structured data.

### B. Strategic Opportunities for Subwikha's Hub
- **Own the True "Under ₹200 Handmade & Photo-Custom" Niche:** 12+ genuine in-stock handmade products ≤ ₹199 (from ₹49 pipe cleaner roses to ₹149 resin photo keychains and ₹179 4×4 frames/bouquets) beat marketplace prices.
- **Own the "Pipe Cleaner Flowers + Resin Art + Chocolate Bouquet" Craft Intersection:** Emphasize real materials, 2–7 business day crafting transparency, and Instagram draft approval before production.
- **Win Local Coimbatore Search Without Losing Pan-India Reach:** Pair `/gift-shops-in-coimbatore` (commercial local intent, ₹45 main-area delivery, free studio pickup in Vadavalli/Thondamuthur/Selvapuram/Perur/Vedapatti) with informational guides and Pan-India PIN-code shipping clarity.

---

## 2. Topical Authority Architecture (Hub-and-Spoke)

Every core gifting pillar connects **informational guides (`/blog/*`)** → **commercial category/occasion pages (`/category/*`, `/gifts/*`)** → **transactional product pages (`/product/*`)** + **conversion tools (`/hamper`, `/gift-finder`)**:

1. **Personalized Gifting:** `/category/personalized` ↔ `/blog/personalized-gift-ideas`, `/blog/affordable-customized-gifts`, `/how-to-order`
2. **Handmade Gifting & Bouquets:** `/shop`, `/category/bouquets`, `/category/pipe-cleaner-flowers` ↔ `/blog/chocolate-bouquet-vs-flower-bouquet`, `/blog/pipe-cleaner-flowers-everlasting-bouquets`
3. **Resin Art:** `/category/resin-art` ↔ `/blog/how-resin-art-gifts-are-made` → `/product/resin-photo-keychain`, `/product/custom-resin-photo-coaster`, `/product/resin-letter-keychain`, `/product/resin-heart-keychain`, `/product/resin-globe-keychain`
4. **Photo Gifts:** `/category/photo-gifts`, `/category/photo-frames` ↔ `/blog/personalized-photo-frame-ideas` → all 4+ frame & photo-resin SKUs
5. **Birthday Gifting:** `/gifts/birthday` ↔ `/blog/how-to-choose-a-birthday-gift`, `/blog/surprise-gifts-long-distance-india`
6. **Anniversary & Wedding Gifting:** `/gifts/anniversary`, `/gifts/wedding` ↔ `/blog/anniversary-gift-ideas-india`
7. **Couple & Relationship Gifting:** `/gifts/for-couples`, `/gifts/for-her`, `/gifts/for-him`, `/gifts/for-friends` ↔ `/blog/handmade-gifts-for-couples`, `/blog/gifts-for-girlfriend-and-wife-india`, `/blog/gifts-for-boyfriend-and-husband-india`, `/blog/gifts-for-mother-and-father-india`
8. **Budget Gifting:** `/gifts/under-200`, `/gifts/under-500`, `/gifts/under-1000`, `/hamper` ↔ `/blog/gifts-under-200-india-handmade`, `/blog/affordable-customized-gifts`
9. **Local Coimbatore & Occasion Gifting:** `/gift-shops-in-coimbatore`, `/gifts/valentines-day`, `/gifts/housewarming` ↔ `/blog/personalized-gifts-in-coimbatore-guide`

---

## 3. What Was Implemented in the Custom Architecture

- **New Genuine Collection Pages (`src/data/seoContent.js`):**
  - Category: `/category/photo-gifts`
  - Occasion/Recipient/Budget: `/gifts/valentines-day`, `/gifts/wedding`, `/gifts/for-friends`, `/gifts/housewarming`, `/gifts/under-200`
  - Added unique `faqs` + `FAQPage` JSON-LD schema (`src/lib/seo.js`) to all 12 `/gifts/*` pages, rendered symmetrically in `GiftsPage.jsx` and `src/seo/pages.jsx`.
  - Upgraded `CategoryPage.jsx` and `GiftsPage.jsx` to read live merged Firestore + static products via `useAllProducts()`.
- **7 New Topical Authority Guides (`src/data/blogLocal.js`, total 15 guides):**
  - `gifts-for-girlfriend-and-wife-india`
  - `gifts-for-boyfriend-and-husband-india`
  - `gifts-for-mother-and-father-india`
  - `pipe-cleaner-flowers-everlasting-bouquets`
  - `gifts-under-200-india-handmade`
  - `surprise-gifts-long-distance-india`
  - `personalized-gifts-in-coimbatore-guide`
  - Added `relatedLinks` cross-linking inside `BlogArticleBody` (`src/seo/content.jsx`) to pass internal link equity from guides back to category, gift, and local pages.
- **Dynamic Category & Ongoing SEO Automation (`src/lib/seoAutomation.js` + `scripts/prerender.mjs` + `scripts/check-seo-coverage.mjs`):**
  - Automatically discovers new genuine categories (>= 2 in-stock products), generates unique meta titles, descriptions, H1s, 40–60 word answers, buying details, FAQs, canonical URLs, JSON-LD, sitemap entries, and `llms.txt` entries.
  - Enforces thin-collection prevention (<2 products blocked), duplicate title/description/H1 detection, and 100% sitemap indexability checks via `npm run check:coverage`.
- **Factual Consistency Fixes:** Aligned `src/data/localSeo.js` and `HowToOrderBody` (`src/seo/pages.jsx`) with the live Razorpay 25%/50% advance + cash-on-delivery balance policy already documented in `faqs.js` and `policyContent.jsx`.

---

## 4. Phased Growth & Content Roadmap

### Phase 1: Foundation (Completed)
- Expand genuine category/occasion/budget pages (`photo-gifts`, `valentines-day`, `wedding`, `for-friends`, `housewarming`, `under-200`).
- Add `FAQPage` schema to all occasion/budget pages.
- Publish 7 new topical authority guides covering relationships, pipe cleaner flowers, ₹200 budget, surprise delivery, and Coimbatore local gifting.
- Deploy automated coverage, anti-cannibalization, and dynamic category checks.

### Phase 2: Product & Seasonal Expansion (Ongoing / Monthly)
1. **Resolve Open Catalog Items:**
   - Upload real photo `/images/magnet-1.webp` and flip `custom-fridge-magnet` back to `inStock: true`.
   - Fill in `includes` and `customOptions` on Firestore-created products (`customized-bouquet`, `beautiful-flower-bouquet`, `sweet-kitkat-chocolate-bouquet`, `sunshine-love-sunflower-babys-breath-bouquet`, `personalized-44-photo-frame`) so `npm run check:products` reports zero gaps.
2. **Seasonal Guide Updates (6–8 weeks ahead of peak dates):**
   - *January:* Valentine's Day Hamper & Rose Guide (link to `/gifts/valentines-day`).
   - *April–May:* Mother's Day & Father's Day Photo Frame Updates (link to `/blog/gifts-for-mother-and-father-india`).
   - *July–August:* Friendship Day & Rakhi Return Gifts Under ₹150 (link to `/gifts/for-friends`, `/gifts/under-200`, `/product/evil-eye-bell-keychain`).
   - *October–November:* Diwali & Housewarming Corporate/Family Keepsakes (link to `/gifts/housewarming`, `/hamper`).
3. **Add Mother's/Father's Day & Rakhi Product Tags** only when >= 3 distinct products exist for each dedicated landing page.

### Phase 3: Local Coimbatore Authority & Off-Page SEO
1. **Google Business Profile (GBP):** Claim/verify Subwikha's Hub in Coimbatore (category: *Gift Shop*, service areas: Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti, Coimbatore, Tamil Nadu) linking to `https://subwikha.campuscreatives.in/gift-shops-in-coimbatore`.
2. **Consistent Local NAP Citations:** Keep Name, City/Region, Phone (`+91 63748 52487`), Email (`dreamcraftersevents@gmail.com`), and URL identical across Justdial Coimbatore, Instagram bio, Facebook/WhatsApp Business, and `src/data/site.js`.
3. **Photo & Video Proof:** Encourage verified buyers (via existing post-delivery feedback email) to leave reviews so `Product` schema `aggregateRating` grows organically from real purchases.

### Phase 4: Measurement & Keyword Volume Verification
1. **Google Search Console:** Submit `https://subwikha.campuscreatives.in/sitemap.xml`, inspect coverage and top queries monthly, and identify pages ranking positions 8–20 for internal link & FAQ boosts.
2. **Google Keyword Planner & Ahrefs Web Analytics:** Export verified India & Coimbatore monthly search volumes (MSV) and update the `Verified Volume` column in `KEYWORD_MASTER_MAP.md`.

---

## 5. Ongoing SEO System — Standard Operating Procedure (New Product or Category)

Whenever a new product or category is added to `src/data/products.js` or Firestore (`products` collection):

1. **Product Data Requirements:**
   - Unique, keyword-clear `slug` (kebab-case) and descriptive `name`.
   - Honest `description`, `tagline`, `includes` array, `deliveryDays`, `occasion` array, `customOptions` (if `customizable: true`), and high-resolution `.webp` or Cloudinary images.
2. **Category Rule (No Thin Pages):**
   - If using an existing category (`bouquets`, `frames`, `resin`, `photo`, `coasters`, `pipe`, `metal`, `lighting`, `pots`), the product automatically flows into `/category/*`, `/gifts/*`, `/shop`, and `Product` schema.
   - If introducing a **new category** with **2+ in-stock products**, `src/lib/seoAutomation.js` automatically generates unique `<title>`, `<meta description>`, `<h1>`, 40–60 word intro, `ItemList` + `BreadcrumbList` + `FAQPage` structured data, canonical URL, and `sitemap.xml` / `llms.txt` inclusion.
   - To author custom editorial copy for a new permanent category, add an entry to `categoryPages` in `src/data/seoContent.js` and `CATEGORY_ART` in `src/pages/Categories/Categories.jsx`.
3. **Build, Redeploy & Run the Automated Gate (Required):**
   ```bash
   npm run build
   npm run check:seo
   npm run check:schema
   npm run check:ids
   npm run check:products
   npm run check:sitemap
   npm run check:faq -- --built
   npm run check:coverage
   ```
   > [!NOTE]
   > Because `scripts/prerender.mjs` reads Firestore `products` at build time (via `FIREBASE_SERVICE_ACCOUNT`) and writes static HTML + `sitemap.xml` + `llms.txt`, **always trigger a redeploy after adding or editing products in Admin** so Googlebot and AI crawlers receive prerendered HTML and updated sitemaps immediately.
