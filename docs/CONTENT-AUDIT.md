# Content audit — Subwikha's Hub

The brief: make the site read like a real Coimbatore handmade-gift business instead of a
generic template — without inventing anything, without touching the gold-and-black theme, and
without breaking the shop, the checkout, the routes or the SEO URLs.

This is the audit (Phase 1) and the record of what was changed (Phase 11). Every claim below
was checked against the project's own data files — `src/data/site.js`, `src/data/products.js`,
`src/lib/delivery.js`, the admin delivery settings — rather than against how a gift shop
"usually" behaves.

---

## 1. What was audited

| Area | Pages / files | Result |
|---|---|---|
| Homepage | `/` (Home.jsx, HeroShowcase, CraftShowcase, AnnouncementBar) | Rewritten |
| Shop | `/shop` | Rewritten (hero copy) |
| Product pages | 19 products (`src/data/products.js`) | All 19 descriptions, taglines and includes rewritten |
| Category pages | 7 (`/category/*`) | Answers and intros rewritten |
| Occasion / budget pages | 7 (`/gifts/*`) | Answers and intros rewritten |
| Blog | 8 articles (`src/data/blogLocal.js` + `src/data/seoContent.js`) | Titles/angles reviewed; body copy kept — it was already practical |
| FAQs | 20 answers (`src/data/faqs.js`) | Two answers corrected for accuracy |
| Policies | 4 (`/shipping`, `/returns`, `/privacy`, `/terms`) | Privacy updated to match what the site actually does |
| About | `/about` (`aboutContent.js` + About.jsx) | Rewritten; stock photo replaced |
| Contact | `/contact` | Rewritten |
| SEO metadata | `src/lib/seo.js` (all heads), `src/seo/pages.jsx` | Titles/descriptions updated, alt text improved |
| Structured data | `src/lib/seo.js` (Product, Offer, FAQ, Breadcrumb, Organization, Store) | Reviewed — already sound, no change needed |
| Site-wide UI copy | Navbar, Cart, Footer, Checkout, ProductDetail, GiftFinder, HamperBuilder, Wishlist, OrderSuccess | Rewritten |
| Chatbot | `api/chat.js`, `ChatWidget.jsx` | Friendly failure handling, retry, fallbacks |

Total public pages carrying content: **58** (1 home + 1 shop + 1 categories + 1 how-to-order +
7 categories + 7 occasion pages + 19 products + 9 blog pages + about, faq, contact, reviews,
local landing, hamper, gift finder, game + 4 policies), plus the client-only pages
(checkout, wishlist, track order, feedback) and the admin panel.

---

## 2. Findings

### 2.1 A false promise about delivery — the most serious finding

The site advertised **"Free Shipping on orders above ₹500"** in six places (announcement bar,
homepage hero, the craft interlude, the mobile menu, the cart's progress bar, and the
"free shipping applied" tag in the cart).

The shop's actual rule is different. `src/lib/delivery.js` sets
`freeDeliveryAbove: 0` — "delivery is never free automatically" — and the real threshold is
whatever the owner sets in **Admin → Delivery**. The checkout charges against that setting
(`Checkout.jsx`: `const freeAbove = Math.max(0, Number(deliverySettings?.freeDeliveryAbove) || 0)`).
The cart, on the other hand, hard-coded `FREE_SHIP = 500`, so it told a customer they had
"unlocked free shipping" and then charged them the zone rate at checkout.

**Fixed.** The cart now reads the same setting the checkout charges against, and only shows
the free-delivery progress bar when that threshold is actually set and non-zero. Every
site-wide "free shipping" claim has been replaced with the true rule: the delivery charge is
worked out from the PIN code, and collection from the studio is free.

### 2.2 Product descriptions that described the writer, not the gift

All 19 descriptions were rewritten individually. The problems they shared:

- The same opening move — "A stunning…", "A beautiful…", "A delicate…" — used on products
  that have nothing in common with one another.
- "Handmade with love", "Gift wrapped with love" and "Gift wrapped with love" repeated across
  the three resin keychains and the three pipe-cleaner keychains.
- "Perfect for…", "one-of-a-kind" and "truly unforgettable" used as a substitute for saying
  what the product actually is.
- Unverifiable specifics: "real gold and silver metallic foil" (the product record says foil
  flakes, not real metal) and "perfectly preserved forever" for a resin keychain.

Each description now answers four questions about that specific product: what it is, what it
is made of, what you can change, and what it is useful for. The `includes` lists were made
product-specific instead of copy-pasted.

### 2.3 Clichés and empty marketing statements

These were all present and all removed:

| Was | Now |
|---|---|
| "Make Every Moment Unforgettable" (homepage H1) | "Personalized gifts, made by hand in Coimbatore" |
| "Thoughtfully personalized gifts, made with love." | "Chocolate bouquets, custom photo frames and resin keepsakes — made to order for the person you have in mind, and delivered anywhere in India." |
| "Handcrafted with Love" (trust point) | "Made by Hand, To Order" |
| "Every Gift Tells a Story" (craft interlude) | "Made One At A Time" |
| "Built with Encouragement, Creativity & Heart" (About H1) | "A small Coimbatore studio, making gifts one at a time" |
| "A Simple Dream, A Beautiful Journey" | "How a hobby turned into a shop" |
| "Crafting extraordinary gift experiences that transform precious moments into timeless keepsakes." (footer) | "A handmade gift studio in Coimbatore. Chocolate bouquets, resin art, custom photo frames and keychains, made to order and delivered across India." |
| "Find the Perfect Gift" / "the perfect gift for you" | "Find a Gift" / "a gift that fits" |
| "Discover beautiful handmade and customized gifts…" (meta) | "Handmade and customized gifts from Subwikha's Hub in Coimbatore: …" |
| "Luxury Gift Packaging" (product page) | "Wrapped with a card" |

### 2.4 The homepage did not say what the business sells

The old H1 was a slogan. The new one names the product type, the place and the promise, and
the sub-heading says which gifts are actually for sale: bouquets, custom photo frames and
resin keepsakes. The four trust points were rewritten to be checkable rather than warm:
"made by hand in our Coimbatore studio", "we send you a draft of the design first",
"the delivery charge is worked out from your PIN code before you pay", "wrapped in paper with
a ribbon and a handwritten card".

### 2.5 A stock photo on the About page

`About.jsx` was showing a gift photograph pulled from Unsplash, captioned as if it were the
shop's own work. It is now a real photograph of a bouquet made by the shop
(`/images/bouquet-1.webp`), served through the site's own image-variant helper.

### 2.6 Seven landing pages that ended the same way

Every category and occasion page finished its direct answer with the same sentence — "made to
order in Coimbatore and delivered across India" — so the pages read as one page with the
products swapped. Each answer now ends on the fact that matters for *that* page: how long a
photo frame takes versus a keychain, why a pipe cleaner flower does not need watering, what
the ₹499 budget actually buys.

### 2.7 Inconsistent facts between pages

- The homepage said the gift finder asks **four** questions; it asks **three** (occasion,
  budget, style — `GiftFinder.jsx`).
- The FAQ said photos are uploaded "during checkout" only; photos can also be uploaded and
  framed on the product page. Both paths are now described.
- The About page said "50+ orders" in prose while the facts table said "50+ and counting".
  Both now say "fifty-odd orders".

### 2.8 Privacy policy that no longer matched the site

The policy said "No tracking or advertising cookies are used." The site runs Google Analytics,
and Microsoft Clarity was added during this work. The privacy policy now says plainly what is
collected, which two services record it, and that both are loaded only after the visitor
interacts with the page.

### 2.9 What was checked and found already correct

- Every FAQ answer's prices, making times and delivery zones match `products.js` and
  `site.js`.
- The policies (12-hour cancellation window, 48-hour damage reporting, 5–7 day refunds,
  no returns on custom orders, no COD) are consistent with `api/create-order.js` and the
  checkout.
- Structured data already avoids the classic mistakes: no invented `aggregateRating`, no
  flat `shippingRate` (delivery is by PIN-code zone, so a single rate would be a lie),
  `AggregateOffer` only where the product genuinely has size variants, `Product` schema
  withheld from the one product with no photograph.
- The blog articles were left alone. They answer real buying questions ("what should I get
  her?", "how long will it take?", "what can I personalize?"), link to real products, and do
  not fabricate customer stories. Only two titles were changed, because "the perfect gift"
  and "10 Unique Anniversary Gift Ideas" read as listicle bait.

---

## 3. Files changed

**Content**
- `src/data/products.js` — all 19 descriptions, taglines and `includes` lists rewritten
- `src/data/aboutContent.js` — story, milestones, values, "how our gifts are made"
- `src/data/seoContent.js` — 7 category answers, 7 gift answers and intros, blog titles,
  resin FAQ wording
- `src/data/blogLocal.js` — 2 titles
- `src/data/faqs.js` — 2 answers corrected
- `src/data/policyContent.jsx` — privacy: cookies and analytics
- `src/data/localSeo.js` — local landing H1

**Pages and components**
- `src/pages/Home/Home.jsx` — hero, trust points, marquee, category notes, CTA
- `src/pages/Shop/Shop.jsx` — hero copy
- `src/pages/About/About.jsx` — hero, story heading, stock photo → real photo, CTA
- `src/pages/Contact/Contact.jsx` — subtitle and custom-order card
- `src/pages/Checkout/Checkout.jsx` — empty-cart and gift-message copy
- `src/pages/ProductDetail/ProductDetail.jsx` — packaging trust label
- `src/pages/GiftFinder/GiftFinder.jsx` — subtitle
- `src/pages/Hamper/HamperBuilder.jsx` — subtitle
- `src/pages/Wishlist/Wishlist.jsx` — meta description
- `src/pages/OrderSuccess/OrderSuccess.jsx` — gift confirmation line
- `src/components/Navbar/Navbar.jsx` — mobile USP row
- `src/components/Footer/Footer.jsx` — brand paragraph
- `src/components/AnnouncementBar/AnnouncementBar.jsx` — all four rotating messages
- `src/components/CraftShowcase/CraftShowcase.jsx` — reveal taglines
- `src/components/Cart/Cart.jsx` — free-delivery promise made honest
- `src/components/ChatWidget/ChatWidget.jsx` — welcome message

**SEO**
- `src/lib/seo.js` — home title/description, product image alt text
- `src/seo/pages.jsx` — homepage and About page body copy

---

## 4. Open items that need the owner

1. **The free-delivery threshold.** If you want "free delivery above ₹X", set it in
   **Admin → Delivery** — the cart and the checkout both follow that setting now.
2. **`SITE.whatsapp` is still `null`**, so the WhatsApp buttons fall back to the contact
   page. Adding the number switches them on.
3. **`SITE.phone` is still `null`.** The footer, contact page and schema print it as soon as
   it is set.
4. **`SITE.founderStory` is empty**, so the About page has no founder section.
5. **The Custom Fridge Magnet is out of stock** and its photograph
   (`/images/magnet-1.webp`) does not exist. It is still listed in the blog articles as an
   idea — fine while it is out of stock, but the page should not promote it as buyable.
6. **"50+ orders delivered"** appears in `SITE.ordersDelivered` and in the About story. It
   is worth updating as the number grows.
7. **The resin-making article** (`/blog/how-resin-art-gifts-are-made`) describes the general
   resin-casting process. It carries a `TODO(owner)` note asking for your own workflow —
   moulds, resin type, curing times — which would make it genuinely first-hand.
8. **The `for-him` and `for-her` gift pages** use editorial product lists, because the
   catalogue has no recipient tags. They are worth a look before they are trusted.

---

## 5. Also in this pass

- **The feedback form and the checkout were both returning a 500.** The cause was not in
  either form: every serverless function that reads Firestore through the Admin SDK was
  initialising it with `JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)`, so a missing or
  mangled variable turned the whole order-and-feedback side of the site into a 500 while
  the front end kept working. The Admin app is now set up once, in
  `src/lib/server/firebaseAdmin.js`, which accepts the raw JSON, a base64 copy, and a
  private key whose newlines were escaped — and says which of the three problems it was.
  The customer-facing message is honest now too ("We are having trouble taking orders at
  the moment…") instead of "Something went wrong".
- **Microsoft Clarity** was added to the head, loaded on first interaction rather than on
  first paint (the site just got its load time cut in half; a 50 KB script on the critical
  path would undo that). The privacy policy was rewritten to disclose it, because the old
  wording — "no tracking cookies are used" — would have been false.

---

## 6. Rules that were kept

- Gold-and-black theme untouched — only copy changed, no layout or component redesign.
- No prices, product IDs, slugs, images, stock flags, delivery charges or policies changed.
- Every URL, route and canonical stays as it was.
- The chatbot API's behaviour was not changed by the content pass (its friendly-failure
  handling and retry are a separate, earlier piece of work).
- No new customer reviews, testimonials, ratings or author profiles were invented. The two
  existing testimonials are untouched, word for word.
