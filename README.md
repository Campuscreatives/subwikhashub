# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# subwikhashub

## SEO / AEO / GEO pipeline

`npm run build` = `vite build` + `scripts/prerender.mjs` (runs as `postbuild`). The prerender step writes a real
HTML file for every public route (`dist/<route>/index.html`) with the page's title, description, canonical, Open
Graph tags, JSON-LD **and its actual content** inside `<div id="root">`, so crawlers that don't execute JavaScript
(GPTBot, ClaudeBot, PerplexityBot, Bing) can read it. React replaces that markup when the app loads.
It also generates `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `404.html` and `app.html`
(SPA shell for client-only routes), and **fails the build** on: not exactly one `<h1>`, missing/short alt text,
invalid schema, duplicate titles, or a product image that doesn't exist in `public/`. Title (50–60) and meta
description (140–160) length problems are printed as warnings.

**Products an admin created** (the Firestore `products` collection) are included in the build too: the
prerender fetches them, merges them over the static catalogue by slug - exactly the rule
`src/hooks/useAllProducts.js` follows in the browser - and prerenders a page, a Product schema and a
sitemap entry for each one. The merge needs the Firebase service account in the build environment
(`FIREBASE_SERVICE_ACCOUNT`); without it the build prints a note and uses the static catalogue on its own.
See [docs/SEO.md](docs/SEO.md) for what that means for indexing, and what is left for a human to do.

Where to edit things (one source each - everything else derives from it):

| To change… | Edit |
|---|---|
| Business facts (name, city, email, phone, founder story, domain, shipping thresholds) | `src/data/site.js` |
| Products, prices, images | `src/data/products.js` |
| Category / occasion / budget landing pages, blog guides, product FAQs | `src/data/seoContent.js` |
| FAQ page + chatbot answers | `src/data/faqs.js` |
| About copy / policy copy | `src/data/aboutContent.js`, `src/data/policyContent.jsx` |
| Page titles, descriptions, JSON-LD | `src/lib/seo.js` |
| Static (crawler) page bodies + route list / sitemap | `src/seo/pages.jsx` |
| Social share image | `npm run og-image` (regenerates `public/og-image.jpg`) |
| The logo, the favicons and the brand assets | `public/logo.png` (the master artwork) → `npm run assets` |
| The brand lockup in the header, footer and splash | `src/components/BrandLogo/` |

Custom domain: change `SITE.url` in `src/data/site.js`, rebuild, and add a 301 from the vercel.app URL.
Open TODOs are marked `TODO(owner)` in `src/data/site.js` (phone number, founder one-liner) and
`src/data/seoContent.js` (review the for-him / for-her picks; add first-hand resin process details).

### Validating the build

```powershell
npm run build            # prerenders every route and writes the crawl files
npm run check:imports    # every relative import resolves (catches server-only typos)
npm run check:products   # every product's built page agrees with the catalogue it was built from
npm run check:seo        # validates the BUILT output in dist/
npm run check:schema     # every page's JSON-LD: types, required fields, no duplicates, price matches
npm run check:ids        # no JSON-LD duplicated, and no entity described two different ways
npm run check:sitemap    # the sitemap parses, has no duplicates and only lists built pages
npm run check:faq        # the FAQ data and the FAQPage schema agree; --built also checks dist/faq
npm run check:payment    # the advance/COD split, and the guards against a tampered request
npm run check:seo:live   # the same checks, plus a live fetch of robots/sitemap/llms + a 404 test
```

`check:seo` fails the build on: a missing/duplicate title or description, a canonical pointing at
another host, a public page carrying `noindex`, invalid or duplicated JSON-LD, an image without
`alt`, an internal link to a page that was never built, a sitemap URL that is private or was never
built, a sitemap/llms.txt link to a missing page, or a `robots.txt` that disallows the whole site.

### Performance - what is already done, and how to measure it

Already in the code:

| Change | Where | Why |
|---|---|---|
| Every route is code-split (`React.lazy`) | `src/App.jsx` | a visitor to `/shop` never downloads the checkout, admin or game bundles |
| **three.js has been removed entirely.** The scroll-pinned gift reveal is now pure CSS: one scroll listener writes one custom property (`--p`) and the compositor does the rest | `src/components/CraftShowcase/` | Three.js was 182 KB gzipped, held a WebGL context and ran a 60 fps loop, to draw an abstract box that looked nothing like the photographs of the gifts for sale - and it was built in pink, which is not the brand |
| The custom cursor does not run at all without a mouse, and stops when the pointer is idle | `src/components/Cursor/` | it was running a rAF loop on every page, phones included |
| The splash screen opens as soon as the page is ready (700ms minimum) instead of blocking for a fixed 2.6s | `src/components/Loader/` | the site was waiting on a timer, not on the network |
| Webfonts use `display=swap` and load asynchronously | `index.html` | without `swap` the text is invisible until the font arrives (LCP + CLS) |
| The LCP image on a product page is `fetchpriority="high"` and eager; every other image is lazy | `src/pages/ProductDetail/` | the main photo is the Largest Contentful Paint |
| Images carry `width`/`height` so the layout is reserved before they load | `ProductCard`, `ProductDetail`, `Home` | Cumulative Layout Shift |
| Photos uploaded in the personalization studio are resized in the browser before upload | `src/lib/cloudinary.js` | 8MB phone photos become ~200KB - much faster upload, far less memory |
| Hashed assets are cached for a year; HTML and crawl files revalidate | `vercel.json` | repeat visits are instant |

**To measure it (don't trust the code - measure):**

1. **Vercel Speed Insights** - Vercel dashboard → project → **Speed Insights** → Enable. It installs a
   small script and shows **real-user** LCP, INP and CLS as they happen, which is the number Google
   actually uses. No npm dependency needed; it asks you to paste one `<script>` into `index.html`.
2. **PageSpeed Insights** - <https://pagespeed.web.dev/> → paste the URL → *Mobile* and *Desktop*.
3. **Lighthouse from a terminal** (needs Chrome installed):
   `npx lighthouse https://subwikha.campuscreatives.in --preset=desktop --view`
4. **In Chrome DevTools** → *Performance* → record → *Lighthouse* panel; use *4× CPU slowdown* and
   *Slow 4G* to see what a mid-range phone on mobile data actually experiences.

Targets: **LCP ≤ 2.5s**, **INP ≤ 200ms**, **CLS ≤ 0.1** (75th percentile of real visits).
Note that LCP on this site is dominated by the hero image and the webfont - check those first.

### The brand identity

The master artwork is `public/logo.png` - one drawing. It is worth being precise about what is
in it, because everything else is cut along its own lines:

- an interlocked **SH ligature** - the shop's initials, in one letterform;
- a **brush stroke** that leaves the S and sweeps right, tapering to a point - the gesture of
  something being written by hand and then given away;
- the artwork's own lettering, `SUBW⟨nib⟩KHA'S HUB`, in which the **I** is not a letter but a
  fountain-pen nib;
- the tagline, `WHERE MEMORIES BECOME GIFTS`.

The site does not use the master file directly - it is a 2000×2000 canvas with a lot of empty
margin, so dropping it into a header gives either a blurry smudge or a picture with half of it
cut off. `scripts/make-brand-assets.mjs` takes the drawing apart and gives each part one job:

| Asset | What it is | Where it is used |
|---|---|---|
| `logo-ligature-gold.webp` | the SH monogram | the mark in the lockup; every favicon |
| `logo-nib-gold.webp` | the pen-nib | the "I" of the name |
| `logo-rule.webp` | the brush stroke, laid flat and tapering | the rule that ties the mark to the name |
| `logo-name-gold.webp` | the artwork's own lettering | the share card |
| `logo-square.png` | the whole artwork, trimmed and centred on a square | the Organization logo in the schema |

The cuts are found by looking at the picture, not by guessing coordinates: rows that hold no ink
are the gaps between the parts, and the artwork is split at those gaps. Replace `logo.png` and
run `npm run assets` and every asset follows it.

One thing happens along the way. The master is champagne gold (`#c9a872`); the site is gold
`#d4af37`. Close enough to be friends, far enough apart to be strangers - as they were, the mark
looked like it belonged somewhere else. So the gold is **restated** in the site's colour, keeping
the artwork's shading and its white keyline. Nothing is redrawn; only the colour is restated, so
the mark and the type are finally the same material.

The lockup itself lives in `src/components/BrandLogo/`:

```
[SH]  SUBW⟨nib⟩KHA'S HUB          ← side by side, in the header
══════════════════════               the ribbon, laid flat, under the name
WHERE MEMORIES BECOME GIFTS
```

The name is live text, not a picture of text - it stays crisp at every size, it can be selected
and searched, and a screen reader reads the brand name instead of an image description. Only the
nib is an image, because it is a drawing of a nib and no typeface holds one.

### Search console, analytics and verification (manual steps)

Nothing below is automatic - each needs an account you own. No tokens are committed to the repo.

| What | Where | What to do |
|---|---|---|
| Google Search Console | search.google.com/search-console | *Add property* → **Domain** → verify with DNS TXT (or URL prefix with a file). Then **Sitemaps** → paste `sitemap.xml` |
| Bing Webmaster Tools | bing.com/webmasters | *Add site* → import from GSC or verify with a meta tag. Submit `sitemap.xml` under **Sitemaps** |
| Google Analytics 4 | analytics.google.com | The property ID already in `index.html` is `G-1C7MSJXVCN` - confirm it is the right property, or replace it in `index.html` |
| Microsoft Clarity | clarity.microsoft.com | Optional. Add the project, then paste its snippet into `index.html` next to the GA4 tag |
| Core Web Vitals | PageSpeed Insights / GSC | CrUX data appears in GSC → *Experience* once the site has real visitors |

**To verify the site with a file** (works for both GSC and Bing without DNS access): create
`public/google-verification.html` (and/or `public/bing-verification.html`) containing the meta tag
the console gives you, then rebuild - the file is served at `/google-verification.html`.

**Domain verification via DNS** (recommended once a real domain is added): the console gives a TXT
record; add it at the domain registrar. This survives the site moving and covers every subdomain.

**The official domain is `https://subwikha.campuscreatives.in`.** It is set in exactly one place -
`SITE.url` in `src/data/site.js` - and every canonical link, sitemap entry, robots.txt line,
`og:url`, Twitter tag, JSON-LD `@id` and llms.txt entry derives from it. To move the site again,
change that one value and rebuild.

**The old address is redirected, not left to compete.** `vercel.json` carries a host-scoped
permanent redirect from the Vercel hostnames to the official domain:

```json
{
  "source": "/:path*",
  "has": [{ "type": "host", "value": "subwikhashub\\.vercel\\.app" }],
  "destination": "https://subwikha.campuscreatives.in/:path*",
  "permanent": true
}
```

The `has` condition matches the **host only**, so the official domain is never redirected to
itself (no loop) and the preview deployments keep working. The path is preserved, so
`…/product/example` lands on `…/product/example`.

> Vercel's configuration redirects return **308**, not 301. If you want a literal 301, set it in
> the dashboard instead: **Vercel → Settings → Domains → the three dots next to the old domain →
> "Redirect to another domain"** (a domain redirect can be a 301). Do both if you like - they
> point at the same place.

**To check the migration after deploying:**

```
npm run check:seo          # the built output: canonicals, sitemap, robots, JSON-LD, no old hosts
npm run check:seo:live     # the live site: the same, plus the live canonical
npm run check:redirect     # the old hostname really does redirect to the new one
```

**Environment variables** (Vercel → Settings → Environment Variables - never in the repo):

| Variable | Used by | Required? |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | every `api/` function (Admin SDK) | **yes** |
| `RAZORPAY_KEY_SECRET` | `create-order`, `verify-payment`, `razorpay-webhook` | **yes** (live key before launch) |
| `RAZORPAY_WEBHOOK_SECRET` | `razorpay-webhook` - without it the webhook refuses to act | recommended |
| `ADMIN_NOTIFICATION_EMAIL` | fallback address for notifications | or set it in `/admin/settings` |
| `EMAIL_PROVIDER` | `emailjs` (default) or `resend` | optional |
| `EMAIL_FROM` | the sender address for Resend | with Resend |
| `RESEND_API_KEY` | Resend sending | with Resend |
| `EMAILJS_BUYER_TEMPLATE_ID` | customer emails (order confirmation, feedback request) | for customer email via EmailJS |
| `CRON_SECRET` | locks down `/api/send-reminders` - if set, the caller must send the same value in an `x-cron-secret` header | optional but recommended |

### `FIREBASE_SERVICE_ACCOUNT` - the one that breaks the shop if it is wrong

Every `api/` function reads Firestore through the Admin SDK, and every one of them
initialises it in `src/lib/server/firebaseAdmin.js`. If that variable is missing or
mangled, **all of them fail at once** - the checkout returns "Something went wrong
starting your order", the feedback form says "We could not save your feedback", order
tracking fails, the reviews are empty and the chatbot says it is unavailable. The shop
still looks fine in the browser, because the front end talks to Firestore directly.

Get the service account JSON from **Firebase → Project settings → Service accounts →
Generate new private key**, then set the variable on Vercel (Production **and** Preview):

| How you paste it | What happens |
|---|---|
| The whole JSON, as one line | **Works.** The newlines inside `private_key` must be real newlines or `\n` escapes - see below. |
| The whole JSON, with the newlines escaped as `\n` | **Works.** The newlines are put back automatically. |
| A base64 copy of the JSON | **Works.** This is the safest option for a dashboard that mangles multi-line values. |

To make the base64 copy (run it on the machine where the JSON file is):

```bash
# macOS / Linux
base64 -i service-account.json | tr -d '\n'
# Windows PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json"))
```

Paste that single line into the variable. The code detects it and decodes it.

If the variable is missing or unreadable, the API now answers with an honest message
("We are having trouble taking orders at the moment…") and the log says exactly which
of the three problems it was - not set, not JSON, or missing `project_id` /
`client_email` / `private_key`.

## Domain migration - the official address

The official website is **`https://subwikha.campuscreatives.in`**. The old address
(`subwikhahub.vercel.app`) was what Google had indexed, because every canonical link, sitemap
entry and `og:url` on the site pointed at it - one value in `src/data/site.js`.

**What was changed**

| File | What changed |
|---|---|
| `src/data/site.js` | `SITE.url` → `https://subwikha.campuscreatives.in` (the source of truth for every URL) |
| `index.html` | the fallback canonical in the shell |
| `src/pages/Wishlist/Wishlist.jsx` | its canonical / og:url / og:image, now derived from `SITE.url` instead of being typed out |
| `api/send-reminders.js` | the link inside the gift-reminder email |
| `vercel.json` | host-scoped permanent redirects from the Vercel hostnames to the official domain |
| `scripts/seo-check.mjs` | checks against the new domain, **fails the build if any old domain is left in the output**, and can verify the live redirect (`--check-redirect`) |
| `src/lib/seo.js` | the homepage title/description, and `LocalBusiness` added to the store schema |
| `package.json` | `check:seo:live` and the new `check:redirect` script |

**What did NOT change** - the checkout, the payment flow, the order records, the delivery zones
and every customer-facing feature. The domain is metadata and routing, not behaviour.

**Deploying it** - push, then let Vercel build. The redirect only starts working once the
deployment that contains it is live, and only for the Vercel hostnames that are actually attached
to the project.

**If Google still shows the old URL**, it is because the old pages are still in its index. Give it
time, and speed it up:

1. Google Search Console → **Sitemaps** → add `https://subwikha.campuscreatives.in/sitemap.xml`.
2. Google Search Console → **URL Inspection** → paste a few old URLs (one product, one category,
   the homepage) → **Request Indexing**. This is the step that moves them fastest.
3. Wait for the crawl - the canonical and the redirect then do the rest.

## Gift orders / surprise delivery

Customers can send a gift to somebody else instead of ordering for themselves. The checkout keeps
**two separate sets of details** - the *buyer* (who pays and is contacted) and the *recipient* (where
the parcel goes) - and never mixes them.

Each of the two lives in its own place:

| Who | Where it lives |
|---|---|
| **Buyer** | `orders.customer` on the order itself - `{ name, email, phone, address }`. `address` is empty on a gift order (the buyer isn't the recipient). |
| **Recipient** | Its own table: the **`giftRecipients`** collection. |

### The `giftRecipients` table

One document per gift order. **The document id *is* the order id**, so an order finds its recipient
record with a direct `get` - never a query, never an index.

```js
{
  orderId: 'order_ABC123',      // === the document id
  name, phone, address, city, state, pincode, landmark,   // delivery details
  createdAt,                    // when the order was paid for
  deliveredAt,                  // stamped when the order is marked delivered (null before)
  purgedAt,                     // set when the delivery details are erased (null before)
}
```

Why a separate table rather than a field on the order:

- The recipient's contact details are PII that only exists to get one parcel to one door. Keeping
  them separate means they can be listed, audited and **erased on their own** once the gift is
  delivered - the order, the payment and the fact that a gift was sent all stay intact.
- The recipient's phone is used *only* for delivery coordination, so it never has to sit next to
  the buyer's payment details.

Written by `api/verify-payment.js` **inside the same Firestore transaction as the order**, so a gift
order can never exist without its recipient record, or the other way round. The admin panel reads it
directly (admin-only in `firestore.rules`).

> ⚠️ **Deploy the Firestore rules before going live with this feature.** The admin panel can only
> read `giftRecipients` once the current `firestore.rules` are published - run
> `firebase deploy --only firestore:rules`, or paste the file into Firebase Console → Firestore →
> Rules → Publish. Without them the admin panel shows a clear "recipient record could not be loaded"
> warning on gift orders instead of the delivery address.

### Order document shape (`orders` collection)

| Field | Meaning |
|---|---|
| `orderType` | `SELF_ORDER` or `GIFT_ORDER`. Orders placed before this feature have no `orderType` and are treated as `SELF_ORDER`. |
| `customer` | The **buyer**: `{ name, email, phone, address }`. `address` is empty on a gift order. |
| `recipientId` | The pointer to the recipient's record in `giftRecipients` (= the order id). `null` on a self order. |
| `isSurpriseGift` | `true` when the buyer asked for the gift to be a surprise. |
| `hideSenderIdentity` | `true` when the buyer asked us not to reveal their name. Only ever `true` on a surprise gift. |
| `giftMessage` | The personal note (max 250 characters on a gift order, 1000 on a self order). |
| `preferredDeliveryDate` | `YYYY-MM-DD` or empty. |

### Privacy rules baked into the code

- The recipient is never emailed, and never sees the amount, the products or the order id.
  Recipient-facing delivery messages are neutral and live in `src/lib/giftOrders.js`
  (`RECIPIENT_DELIVERY_MESSAGES`) - the admin's "🎀 Notify Recipient" button only ever sends those.
- The buyer's contact details never appear on the recipient's side, and the recipient's phone is only
  used for delivery coordination (never for order updates - those go to the buyer).
- Loyalty free-shipping is keyed on the **buyer's** phone, so a gift order neither inherits nor
  leaks the recipient's order history.
- `api/create-order.js` captures and validates the buyer + recipient details before payment and
  stores them on the pending order; `api/verify-payment.js` trusts that server-held copy over
  anything the browser sends afterwards, and re-validates before writing the final order.
- `orders` is still admin-only and written exclusively by the server. `giftRecipients` is readable
  and updatable by the admin panel only (the browser can never create one).

**Optional: buyer order-confirmation email**

The shop's single EmailJS template has a fixed recipient (the admin), so buyer confirmations are
opt-in. Create a second EmailJS template whose **To** field is `{{to_email}}` and set:

```
EMAILJS_BUYER_TEMPLATE_ID=template_xxxxxxx
```

in the Vercel environment. With it set, every paid order emails the **buyer** (never the recipient)
a confirmation with the items, the total and - for a gift order - the recipient's name, the
surprise status and the preferred delivery date. Without it, nothing changes and the admin order
alert email works exactly as before.

## Delivery zones - PIN-code based charges

The delivery charge is worked out from the customer's **PIN code** at checkout. The zone
configuration lives in Firestore and is managed from **/admin/delivery** - no PIN code or charge
is hardcoded in the frontend, and a customer can never change what they are charged.

| Zone | Areas | Charge |
|---|---|---|
| Local Delivery | Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti & nearby | ₹45 |
| Outer Coimbatore Delivery | Ukkadam & other outer Coimbatore areas (every PIN code starting 641) | ₹90 |
| Tamil Nadu Delivery | The rest of Tamil Nadu (every PIN code starting 6) | ₹150 |
| Rest of India Delivery | Everywhere else in India | ₹200 |
| Store Pickup | Subwikha's Hub, Thondamuthur | FREE |

### Direct pickup is for the main area only

Collection from the studio is offered **only to customers whose PIN code is in the main area**
(Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti and the surrounding pockets). Somebody
further out can still have an order delivered - the studio is just out of their way - but they
can't collect it.

That list is a separate, editable list in `/admin/delivery` (**PIN codes allowed to collect**), so
it can differ from the local delivery zone if you want.

### How it works

1. The customer enters their address and **PIN code** first - that is what decides the delivery
   zone, the charge, and whether collection is available.
2. The matching zone appears immediately: `📍 641029 · 🚚 Local Delivery · Delivery Charge: ₹45`.
3. Then the customer picks **🚚 Home Delivery** or - if their PIN code is in the main area -
   **🏠 Direct Pickup**. The pickup card is shown greyed out with the reason for anyone outside it.
4. On pickup the street address, city, state and landmark fields are hidden (the PIN code stays,
   because that is what proved they were eligible) and the studio's location and instructions appear.
5. A PIN code in no zone at all shows *"Sorry! We currently don't deliver to this location…"* with a
   WhatsApp button.

**For a gift order the charge always follows the RECIPIENT's PIN code**, never the buyer's - a
gift sent to someone else is priced on where it is delivered.

### Who calculates the price

`api/create-order.js` reads the owner's zone configuration from Firestore and works out the charge
itself. The browser only ever sends the delivery **method** and the PIN code that is already part
of the validated address - it can never send a price. The checkout shows the same number because
both sides call the same `resolveDelivery()` helper in `src/lib/delivery.js`.

### Managing the zones

**/admin/delivery** lets you create zones, rename them, change the charge, add and remove PIN codes
(chips), enable/disable a zone, and edit the pickup location and instructions. The **"Create
starter zones"** button writes the built-in starter zones into the database - after that the
database is the only source of truth.

A zone can match PIN codes three ways, and they combine:

| How | What it does | Example |
|---|---|---|
| **PIN codes** | an explicit list | `641012`, `641029` |
| **PIN code prefixes** | every PIN code starting with those digits | `641` = the whole Coimbatore district, `6` = the whole of Tamil Nadu |
| **Catch-all** | every PIN code no earlier zone matched | the "Rest of India" zone |

Zones are matched **in order** (the *Priority* number, lowest first), so the specific zones are
always found before the wider ones - a Vedapatti PIN code hits Local Delivery (₹45), not the
Tamil Nadu zone.

Two things make this easy to check:

- **Check a PIN code** (bottom of /admin/delivery) - type any PIN code and see exactly which zone
  it falls in and what the customer is charged.
- **Reset starter zones** - puts the four built-in zones back to the shop's own list and charges.
  Use it when a PIN code has drifted into the wrong zone (for example after an old list was saved).

> ⚠️ **The starter PIN code lists are a starting point, not verified truth.** Edit them in
> /admin/delivery so they match the areas you actually deliver to. Until you create a zone, the
> built-in defaults are used (₹45 local / ₹90 outer Coimbatore / ₹150 rest of Tamil Nadu /
> ₹200 rest of India / free pickup) so the site still works.

### Other settings

- **Free delivery above ₹X** - off by default (0). Set it in /admin/delivery to run a
  free-delivery offer; the referral perk and the returning-customer perk can also waive the charge.
- The **public site copy** (SEO text, shipping page) quotes these charges from `src/data/site.js`
  (`deliveryChargeFrom` / `deliveryChargeOuter` / `deliveryChargeState` / `deliveryChargeIndia`).
  Update those numbers if you change a charge.

## Checkout leads - abandoned checkout recovery

A **checkout lead** is saved the moment the customer presses Pay - *before* the payment gateway
opens. If they abandon, fail, or close the tab, their details are still in the database.

**`checkoutLeads` collection** (one document per lead, id = the readable lead reference, e.g.
`SUB-K7M2QX`): customer, buyer address, recipient details for gift orders, the products and
quantities, the subtotal, the delivery pincode / zone / charge, the order type, the surprise flags,
the gift message, the totals, the payment status, the checkout status, the follow-up status, the
payment reference, the linked order id and the timestamps.

| Status set | Values |
|---|---|
| Payment | `NOT_INITIATED`, `PENDING`, `FAILED`, `SUCCESS`, `CANCELLED` |
| Checkout | `CHECKOUT_STARTED`, `PAYMENT_PENDING`, `ABANDONED`, `COMPLETED` |
| Follow-up | `NOT_CONTACTED`, `CONTACTED`, `FOLLOW_UP_REQUIRED`, `CONVERTED`, `LOST` |

- A lead is created **before** the Razorpay order, and linked to it afterwards.
- Re-using the same cart updates the **same** lead rather than creating near-duplicates.
- A lead that becomes an order is converted **inside the same transaction** that creates the
  order - so a lead can never point at an order that doesn't exist.
- Nothing is marked *abandoned* just because a payment is pending: a checkout only counts as
  abandoned once it has been untouched for longer than the inactivity window (default 180 minutes,
  configurable in /admin/leads).
- Only the server can write the payment/checkout status - the Firestore rules let the admin change
  **only** the follow-up fields.

**/admin/leads** - the table, the filters (All / Payment Pending / Abandoned / Payment Failed /
Completed / Follow-up Required / Contacted / Lost), the search, the analytics (total leads, pending,
abandoned, failed, converted, conversion rate, potential revenue, recovered revenue, a 30-day
trend), and the detail drawer with the WhatsApp button, a call button, the follow-up status
buttons, scheduling a follow-up date, private notes and mark-as-lost/converted/reopen.

**Retention** - the nightly cron (`/api/send-reminders`, which also runs the lead sweep) marks stale checkouts abandoned and deletes
leads that never converted once they are older than the retention window (default 90 days,
configurable in /admin/leads). Set the retention to 0 to keep leads forever.

**Webhook (recommended)** - set `RAZORPAY_WEBHOOK_SECRET` in the environment and add a Razorpay
webhook for `payment.captured` pointing at `/api/razorpay-webhook`. That way an order is created
even if the customer's browser closes the instant they pay: the webhook and the browser's
`/api/verify-payment` run the *same* order-creation code, and the pending order's `consumed` flag
means whichever arrives first creates the order and the other does nothing. Without the secret the
webhook refuses to create anything.

## Universal feedback system

One reusable form ([`src/components/Feedback/FeedbackForm.jsx`](src/components/Feedback/FeedbackForm.jsx)),
used from the footer, `/feedback`, the order-confirmation page, the product page and the track-order
page. It takes its shape from props (`category`, `productId`, `orderId`, `sourcePage`, `allowAnonymous`),
so no page has its own form.

**The category registry** is one list - `src/lib/feedback.js` - which drives the form's category
picker, the extra fields each category shows, the admin filters and the server-side validation.
Adding a category means adding an entry there, not editing a dozen components.

**`feedbacks` collection** - the server creates these (the browser never writes to Firestore
directly, so validation, sanitisation and rate limiting can't be bypassed). Fields: the reference
(`FB-XXXXXX`), customer name / phone / email, the category and type, the four ratings (overall,
product quality, packaging, delivery), the recommendation, the message, the category details, the
product id(s), the order id, the source page, the anonymous flag, the verified-purchase flag, the
featured flag, the attachment URLs, the status, the admin reply, the internal notes and the
timestamps.

**The API** - every endpoint lives in one serverless function,
[`api/feedback.js`](api/feedback.js), because Vercel's Hobby plan allows only
12 functions per deployment. The action is a query parameter, so there is exactly one route and
nothing depends on catch-all routing:

| Endpoint | What it does |
| --- | --- |
| `POST /api/feedback?action=submit` | A customer submits feedback or a review |
| `GET /api/feedback?action=public` | The approved reviews (with product, rating and sort filters) |
| `GET /api/feedback?action=summary` | The average rating, the count and the distribution |
| `GET /api/feedback?action=verify&token=…` | What a review link is for (used by the review page) |
| `GET /api/feedback?action=admin.list` | Every review + the totals (admin) |
| `GET /api/feedback?action=admin.requests` | The invitation log (admin) |
| `GET/PATCH /api/feedback?action=admin.settings` | The review settings (admin) |
| `GET /api/feedback?action=admin.export` | The CSV export (admin) |
| `POST /api/feedback?action=admin.reminders` | Run the one-time nudge now (admin) |
| `POST /api/feedback?action=admin.request&orderId=…` | Invite a customer to review (admin) |
| `POST /api/feedback?action=admin.resend&orderId=…` | Re-issue a link - the token is rotated (admin) |
| `PATCH /api/feedback?action=admin.status\|featured\|reply\|notes&ref=…` | Moderate one review (admin) |
| `DELETE /api/feedback?action=admin.delete&ref=…` | Delete one review (admin) |

Every `admin.*` action checks the caller's Firebase ID token against the admin account, exactly
like the other admin endpoints.

**Sending the link by hand.** The order page and the admin panel's **Invitations** tab both show
the personal link after an invitation is created, with a **📋 Copy link** button and a
**💬 Send on WhatsApp** button - so you can invite a customer over WhatsApp or Instagram DM
instead of by email. The link is only ever shown to you, at the moment you create it: it is not
stored (only a hash of its token is), so if you lose it, press **Re-send** to make a new one -
which retires the old link.

**/admin/feedback** - three tabs:

- **Reviews** - the totals (total, average rating, approved, rejected, pending, featured, verified,
  positive, negative, resolved complaints), the category / status / rating filters, the search, the
  CSV export, and the detail drawer with the status buttons, the *feature this review* toggle, the
  reply, the private internal notes and delete.
- **Invitations** - who was invited, when, whether it was delivered, when the link expires,
  whether the reminder went out, and a **Re-send** button (which rotates the token).
- **Settings** - how many days after delivery the reminder goes out, whether verified reviews are
  published automatically, and how long a link stays valid.

**The public pages** - the homepage section ("What Our Customers Say ❤️"), `/reviews` (the full
list with the rating distribution, the filters, the sort and *load more*) and the product pages
(each product's own reviews) all read from the same approved list, through
[`src/lib/reviewsApi.js`](src/lib/reviewsApi.js). There is no hardcoded review or rating anywhere:
if nothing has been approved, the section says so rather than inventing an average.

The customer gets *"Thank you for sharing your experience with Subwikha's Hub! Your feedback helps
us make every gift more special. 💝"*, and the shop gets an email with the category, rating,
message and reference.

**Privacy** - only the details needed for the reply are stored, no card/UPI/CVV data ever reaches
the site (Razorpay handles all of it), anonymous feedback stores no name or contact details,
internal notes are never shown to customers, and feedback is readable by admins only.

**Checking it** - `npm run check:feedback` runs the routing and token rules without needing
Firebase: the admin routes must refuse a request without a token, a revoked / submitted / expired
token must be refused, and the hash must never be the token itself.

## Email notifications - the shop's inbox

Every notification is sent **by the server**, after the event has actually happened, and **exactly
once** per order - no matter how many times the payment gateway tells us about it.

### What is sent

| Notification | When | Subject |
|---|---|---|
| New order | after a **verified** payment and a created order | `🎁 New Order Received – Subwikha's Hub (#ORDER_ID)` |
| New feedback | when a customer leaves feedback | `💝 New Feedback – Subwikha's Hub (#FB-XXXXXX)` |
| The feedback form, to the buyer | when the order is marked **delivered** | `💝 How did we do? Tell us about your gift (#ORDER_ID)` |
| Payment failed (off by default) | when a payment fails or is cancelled | `⚠️ Payment Failed – Subwikha's Hub` |
| Daily summary of abandoned checkouts | once a day, from the nightly sweep | `📋 Abandoned Checkouts – Subwikha's Hub` |

The order email carries everything needed to start making the gift: the order id, the customer's
name / phone / email, the products and quantities, the subtotal, the delivery charge, the delivery
zone, the final amount paid, the payment status and transaction id, the order date and time, the
delivery address, whether it is a gift order, the recipient's details and gift message, whether it
is a pickup or a delivery - and a button that opens the order in the admin dashboard.

### The review invitation goes to the customer - after delivery

Nobody can rate the packaging of a gift they have not received yet. So the review invitation is
sent when the order is marked **delivered**: in the admin panel, changing the status to *Delivered*
emails the **buyer** a link straight away (and there is a **💝 Send review invitation** button to
send it by hand if you need to).

The link carries a **token**, not the order id:

```
/feedback?token=<RANDOM_TOKEN>
```

- The token is 32 random bytes, base64url-encoded. **Only its SHA-256 hash is stored** (in the
  `feedbackRequests` collection) - the raw token exists in the email and nowhere else, so a leaked
  database cannot be turned back into working links.
- The link opens the review form for **that order only**: the server looks the token up, finds the
  order, and uses **its own copy** of the customer's name and email. The browser cannot name a
  different order or a different person.
- One review per order. The second attempt is refused with *"You have already reviewed this
  order."*
- **Re-sending rotates the token** - the old link stops working immediately and a new one goes
  out. That is the only way to re-send without ever storing the raw token.
- Links expire (30 days by default, changeable in the admin panel).
- Only the **buyer** is ever emailed - the recipient of a surprise gift is never contacted, and
  never learns that a review exists.
- Once per order (the notification key is the order id), and the send is recorded on the order as
  `feedbackRequestSentAt`.
- Switch it off in `/admin/settings` (**"The feedback form, after delivery"**).

> With the EmailJS provider this needs `EMAILJS_BUYER_TEMPLATE_ID` - a template of your own for
> customer emails. With Resend the branded email is sent as it is, to any address.

### The one-time reminder

The daily cron (`/api/send-reminders`) sends **one** follow-up email to a customer whose order was
delivered a few days ago and who has not reviewed yet. The customer gets a **fresh** link (the
token is rotated again), and it is the only nudge they ever get - never twice, never before the
gift was delivered, never after they have reviewed.

- How many days later: **Settings** in `/admin/feedback` (default 3).
- It can be switched off entirely, and it can be run by hand from the same screen
  (**⏰ Run reminders now**).

### Published reviews

A review is published only when its status is **APPROVED**.

- A review that arrives with a valid order token is a real purchase, so it is **published
  automatically** (this can be switched off in the admin panel - then every review waits for you).
- General feedback from the site (`/feedback`, the product page) waits for approval, like always.
- The **public** pages - the homepage section, `/reviews` and the product pages - read from the
  approved list and nothing else. There is no query a visitor can make that shows a pending,
  rejected or private review.
- Public review data never contains a phone number, an email address, the internal notes or the
  customer's order id. It does carry the reviewer's first name (or "Anonymous"), the ratings, the
  message, the photos and the shop's reply.

### Where it is sent, and by whom

**The notification address is never hardcoded.** It comes from the admin panel
(**/admin/settings**) or from the environment:

| Setting | Where it comes from | Notes |
|---|---|---|
| Notification address | `/admin/settings` → *Send notifications to*, or `ADMIN_NOTIFICATION_EMAIL` | the admin's own address |
| Provider | `/admin/settings` → *Email provider* (`emailjs` / `resend` / `none`) | |
| Sender name / address | `/admin/settings`, or `EMAIL_FROM` | |
| Which notifications are on | `/admin/settings` | order / feedback / payment-failure / daily summary |
| Retry limit | `/admin/settings` | how often a failed notification may be re-sent |
| Provider credentials | **environment only** | `RESEND_API_KEY`, `EMAILJS_*` - never in the browser or in Git |

`emailSettings/main` in Firestore holds the settings; the **API key is never stored there** - only
in the server environment, so it cannot be read from the site.

### How "exactly once" is guaranteed

Every notification has a **key** (`order_<razorpayOrderId>`, `feedback_<reference>`,
`leads_summary_<date>`, `payfail_<id>`, `test_<random>`). The key is the document id of the
`emailNotifications` log, and it is **claimed atomically** before anything is sent - so a webhook
that fires three times sends one email, and the other two skip.

The log (`emailNotifications`) records every attempt: `SENDING`, `SENT`, `FAILED` or `SKIPPED`, the
attempts, the error and the timestamps. **/admin/settings** shows that log, and a failed row can be
re-sent with one click (**↻ Retry**), which re-sends exactly the content that was logged.

Sending is **fire-and-forget**: a slow or broken mail provider can never fail a payment or stop an
order from being created.

> ⚠️ **Why orders used to arrive without an email:** EmailJS answers **HTTP 200 even when the send
> itself failed** - the error is only in the body. The old code only checked `res.ok`, so failures
> were silent. The new service checks the body as well, and every attempt is written to the log.

### Admin-only endpoints

- `POST /api/admin-email` - `{ action: 'test' }` sends the test email, `{ action: 'retry', key }`
  re-sends a logged notification (admin token required).
- `POST /api/feedback?action=admin.*` - the review invitation, the re-send, the reminder run, the settings
  and the CSV export (see the feedback section above).

Both check the Firebase ID token server-side and only accept the admin account.

## The AI chat assistant - Groq free tier

The floating gold button on every page. It answers questions about the shop
using the site's **real** product data, keeps the conversation, and hands over
to a human when the customer asks.

**The provider is Groq's free tier** - `llama-3.1-8b-instant`, reached through
Groq's OpenAI-compatible endpoint. There is no paid provider anywhere in this
code, no card, and no automatic upgrade. The key lives in the Vercel
environment and never reaches the browser.

**What you must set yourself:**

| What | Where | Why |
|---|---|---|
| `GROQ_API_KEY` | Vercel → Settings → Environment Variables → Production | The free Groq key from <https://console.groq.com/keys>. **This is the only new credential.** |
| The Firestore rules | `firebase deploy --only firestore:rules` | The chat saves conversations in `chatConversations` / `chatMessages`, and the admin panel reads them. Until the rules are published the chat still answers, but nothing is saved. |

Two guards protect the free quota: **8 messages per IP per minute**, and a
**daily budget of 800 answers for the whole site** (`CHAT_DAILY_BUDGET`). When
either is reached the customer gets a friendly "our assistant is taking a
short break" message with the shop's contact details - never a made-up answer.

**The data** - `chatConversations` and `chatMessages`, in Firestore next to
everything else. The customer can read their own conversation and their own
messages, and only by querying on their own random session id; they cannot
write to Firestore at all (every write goes through `api/chat.js`). The admin
can read everything and reply.

**The assistant's knowledge** is built from the site's own data - the FAQ
list, the live product catalogue and the delivery charges - so it cannot quote
a price the shop does not show. It is told to reply in English, Tamil or
Tanglish, to send order-status questions to /track-order, and never to invent
a price, a delivery date or an availability.

**`/admin/chat`** - the conversations, filtered by status and searchable, with
a reply box. A reply reaches the customer's open chat straight away.

Full setup, the free-tier limits and the testing steps: **[docs/CHATBOT.md](docs/CHATBOT.md)**.

## The personalization studio - "make it yours"

The photo frames can be personalized on the product page: the customer uploads their photos, sees
them in the frame straight away, frames them (drag to reposition, scroll or pinch to zoom) and adds
a name, a message and a Spotify link.

**One table drives it** - `src/lib/personalization.js` holds the presets (photo slots, their shape
and how many photos each takes, and the text fields). Adding a field or a product means editing
that table, not the modal.

**Nothing is slow:**
- the studio is **lazy-loaded** - an ordinary product page never downloads it;
- a picked photo appears **instantly** (a local object URL) while the upload happens in the
  background - the customer never waits on the network to see their own picture;
- photos are **resized in the browser** before upload (1600px on the long edge), so the upload is
  small and quick;
- while dragging, the crop is moved with a CSS `transform` written straight to the DOM
  (`requestAnimationFrame`) - React only re-renders when the drag ends, so it stays smooth.

**The crop is resolution-independent** (a zoom plus an offset in fractions of the frame), so the
preview and the print match whatever size the frame is.

**The design travels with the order.** The photos, their slots and their crops are saved on the
cart line, sent with the order, sanitised server-side, stored on the order, and shown in the admin
order page under **🎨 Personalization** so the maker can see exactly what to print.

## Deployment checklist

1. **Publish the Firestore rules** - `firebase deploy --only firestore:rules` (or paste
   `firestore.rules` into Firebase Console → Firestore → Rules → Publish). This is required for the
   admin panel to read the new collections (`giftRecipients`, `deliveryZones`, `deliverySettings`,
   `checkoutLeads`, `checkoutSettings`, `feedbacks`, `feedbackRequests`, `feedbackSettings`,
   `emailSettings`, `emailNotifications`).
2. **Add your WhatsApp number** to `SITE.whatsapp` in `src/data/site.js` to enable the WhatsApp
   buttons (delivery enquiries and lead follow-ups).
3. **Set `RAZORPAY_WEBHOOK_SECRET`** and add the Razorpay webhook for `payment.captured`.
4. **Optional:** `EMAILJS_BUYER_TEMPLATE_ID` for buyer order confirmations.
5. **Set the email notification address** - `/admin/settings` → *Send notifications to*, or the
   `ADMIN_NOTIFICATION_EMAIL` environment variable. Choose a provider and set its credentials
   (`RESEND_API_KEY` for Resend, or the EmailJS keys). Send a test email from the same page.
6. **Review the starter delivery zones** in /admin/delivery - press **Check a PIN code** to confirm
   each area lands in the right zone, and edit the lists to match the areas you deliver to.
7. **Optional:** set the lead inactivity window / retention period in /admin/leads.
8. **Optional:** set the review settings in `/admin/feedback` → **Settings** (how many days before
   the one-time reminder, whether verified reviews publish automatically, how long a link stays
   valid). The defaults (3 days, published, 30 days) are fine to start with.

