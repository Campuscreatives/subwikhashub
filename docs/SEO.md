# SEO / AEO / GEO

How the search and answer-engine plumbing for Subwikha's Hub is put together, what it
covers today, and what is still a human job.

## The one rule

**The crawler-visible HTML and the browser's HTML come from the same object.**

`src/lib/seo.js` builds a plain "head" object per route: title, description, canonical,
Open Graph, Twitter cards, and the JSON-LD blocks. Two consumers read that object:

| Consumer | What it does |
| --- | --- |
| `scripts/prerender.mjs` | Writes the object into the static HTML of every route at build time |
| `src/components/Seo/Seo.jsx` | Renders the same object through `react-helmet-async` at runtime |

Because there is one source, the two cannot disagree. The prerendered tags carry
`data-rh="true"`, which is Helmet's marker for "these are mine, replace them" - so when
the SPA boots, the tags are swapped for identical ones rather than duplicated. A page
never ends up with two canonicals, two titles or two copies of the same schema.

Everything in `src/lib/seo.js` is plain ES module with no browser APIs, so Node can
import it directly. That is what makes the prerender possible at all.

## The schema inventory

| Schema | Where it is built | Where it appears |
| --- | --- | --- |
| `Product` | `productSchema()` | every `/product/<slug>` page (as the page schema, so one URL has one page-level schema) |
| `FAQPage` | `faqSchema()` | `/faq`, plus the product, category and local-landing pages that carry their own questions |
| `Organization` + `LocalBusiness`/`OnlineStore` + `Person` | `orgAndStoreSchema()` | homepage, `/about`, `/contact`, the local landing page |
| `WebSite` (with `SearchAction`) | `websiteSchema()` | homepage |
| `WebPage` / `AboutPage` / `ContactPage` / `CollectionPage` | `webPageSchema()` and friends | every page that is not already something more specific |
| `BreadcrumbList` | `breadcrumbSchema()` | every page below the homepage |
| `Article`/`BlogPosting` | `articleSchema()` | `/blog/<slug>` |

### Product schema

`productSchema()` emits `@context`, `@type`, `@id`, `url`, `name`, `description`, `image`,
`sku`, `brand`, `category`, `offers` and `additionalProperty`.

- `offers` is a single `Offer` when the product has one price and an `AggregateOffer`
  (with `lowPrice`/`highPrice`/`offerCount`) when it has price variants. Either way it
  carries `priceCurrency: "INR"`, `availability`, `itemCondition`, `url`, `seller`,
  `shippingDetails` and `hasMerchantReturnPolicy`.
- `availability` is derived from the product's own `inStock` flag, so an out-of-stock
  product says `OutOfStock` rather than pretending to be buyable.
- `sku` is the slug - the catalogue's own identifier, not an invented stock code.
- `image` is only included when the product has at least one image that exists. A product
  whose photo has not been uploaded yet gets a Product schema with no `image` property
  rather than a broken one.

### Ratings and reviews

`aggregateRating` and `review` appear **only** when there is genuine data:

```js
const hasRating = rating && rating.count > 0 && rating.average > 0;
```

A product with no published reviews gets no `aggregateRating` at all. An average of
nothing is not a rating, and Google treats a fabricated one as a fabricated rating -
which risks a manual action against the whole domain. The numbers come from the shop's
published review list (the server returns approved reviews and nothing else), so the
rating in the schema is the real one.

### FAQ schema

`faqSchema(faqs, url)` takes the questions from `src/data/faqs.js` - the same list the
page renders - and maps each to a `Question` with an `acceptedAnswer`. The `url` is a
parameter rather than a constant because the same builder serves `/faq`, a product page's
own questions, a category page's and the local landing page's; each must point at
itself, so every call site passes its own absolute URL.

`scripts/check-faq.mjs` fails the build if the data, the schema and the visible page ever
disagree.

## The build pipeline

`npm run build` runs `scripts/prerender.mjs` after the Vite build. It:

1. imports the React app through Vite's SSR loader and renders each route to static HTML;
2. writes `dist/<route>/index.html` for every route;
3. writes `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`;
4. writes `404.html` and `app.html` (the SPA shell for client-only routes);
5. **fails the build** on: not exactly one `<h1>`, missing or short alt text, invalid
   schema, duplicate titles, or a product image that does not exist in `public/`.

Title (50-60) and meta description (140-160) length problems are printed as warnings
rather than failing the build - a long product name is not a reason to ship nothing.

## Products an admin created (Firestore)

The static catalogue in `src/data/products.js` is not the whole shop: an admin can add
products to the Firestore `products` collection, and those are the products a shopper
sees in the running site.

The prerender therefore fetches that collection and merges it over the static catalogue,
following **exactly** the rule `src/hooks/useAllProducts.js` follows in the browser:

- a Firestore product wins over the static product with the same slug;
- a Firestore product marked `hidden` blocks the static one of that slug without being
  shown itself.

Each merged product then gets a prerendered page, a `Product` schema and a sitemap entry,
like any other product.

### The limitation, stated plainly

The merge needs the Firebase service account **in the build environment**
(`FIREBASE_SERVICE_ACCOUNT`). Locally, `scripts/prerender.mjs` loads `.env` with Node's
own `process.loadEnvFile()` - no dependency added. On Vercel the variables are already in
the environment and there is no `.env` file, so it is a no-op there.

- **With** the service account present, the build logs
  `prerender: including N Firestore product(s) from the products collection` and those
  products are in the sitemap, the prerendered HTML and `llms.txt`.
- **Without** it, the build logs
  `prerender: Firestore products not included in this build (...)`, uses the static
  catalogue on its own, and carries on. The build does not fail - a build machine that
  cannot reach Firestore should not block a deploy.

What that means, without overselling it:

- A Firestore product is **always** served by the running site with its `Product`
  schema, its canonical and its meta tags - the runtime path does not depend on the build.
- But a product that was **not** in the build is **not** in that build's `sitemap.xml`,
  and is **not** in the prerendered HTML. It only exists in the HTML a crawler gets if
  the crawler executes JavaScript.
- Client-side rendering **does not guarantee indexing**. Google renders JavaScript, but
  it is a second-class path: the page is discovered later, it is slower to crawl, and for
  a small shop it may never be rendered at all.
- So the honest position is: **admin-created products are fully indexed only when the
  build can reach Firestore.** To guarantee that, keep `FIREBASE_SERVICE_ACCOUNT` set in
  the Vercel build environment and redeploy after adding products.

The fix, when a product matters, is to redeploy. There is no cron and no webhook in this
codebase that rebuilds the site when a product is added.

### The catalogue the build used

The build writes `dist/build-catalogue.json`: the merged catalogue it actually prerendered
from, with only the fields the site shows. `npm run check:products` reads it from there,
so a product the owner has edited in the admin panel is compared against the **edited**
version rather than the static one - otherwise every admin edit would look like a
mismatch. If the file is missing, the check falls back to the static catalogue.

### What the admin still has to fill in

`check:products` reports what a product is missing rather than silently passing over it.
Right now it reports:

- five admin-created products say `customizable: true` but list no customization
  options - the page cannot tell the customer what they can choose;
- `customized-bouquet` lists no "what is included";
- `custom-fridge-magnet` has no photograph (`/images/magnet-1.webp` is not in the repo)
  and is marked out of stock, so its Product schema has no `image` and its offer says
  `OutOfStock`. Google needs that photograph before it will show a product result.

## The production domain

Every URL that a machine reads is absolute and on `https://subwikha.campuscreatives.in`:

- `abs()` in `src/data/site.js` prefixes a path with the production base. It passes an
  absolute URL through untouched - otherwise a Cloudinary image URL would have been
  rewritten into `https://subwikha.campuscreatives.in/https://res.cloudinary.com/...`.
- No JSON-LD property contains a relative URL, a `localhost` URL or the old
  `subwikhahub.vercel.app` host. `scripts/check-schema.mjs` fails the build if one does.
- The canonical on every page is the absolute production URL, and there is exactly one
  canonical per page.

## Validating

```
npm run check:seo        # validates the BUILT output in dist/
npm run check:schema     # every page's JSON-LD: types, required fields, no duplicates, price matches
npm run check:ids        # no JSON-LD duplicated, and no entity described two different ways
npm run check:products   # every product's built page agrees with the catalogue it was built from
npm run check:sitemap    # the sitemap parses, has no duplicates and only lists built pages
npm run check:faq        # the FAQ data and the FAQPage schema agree; --built also checks dist/faq
npm run check:seo:live   # the same checks, plus a live fetch of robots/sitemap/llms + a 404 test
```

`check:seo:live` points at the deployed site, so it is the one that answers "is it live
yet" rather than "is the build right".

`check:ids` is the one that looks at the whole site at once. `check:schema` looks at one
page at a time, so it cannot see that the blog index and a guide's own page describe the
same `@id` two slightly different ways - which is the kind of conflict a search engine
complains about when it merges two descriptions of one thing. `check:ids` fails the build
when that happens, and when the same JSON-LD block is written twice on one page (the
prerender and React both writing it). A site-wide entity - the Organization, the store,
the website, the founder - IS defined on several pages, and that is how the pages connect
to it; `check:ids` only complains when a repeat describes the entity differently.

## What still needs a human

The build can prove the JSON-LD is well-formed and internally consistent. It cannot prove
Google will show a rich result. These have to be done by hand, against the live site:

1. **Google Rich Results Test** - paste a product URL and the `/faq` URL. It reports
   errors *and* warnings that a local validator will not.
2. **Schema Markup Validator** (validator.schema.org) - stricter than Google's, and it
   flags properties Google tolerates.
3. **Google Search Console** - submit `https://subwikha.campuscreatives.in/sitemap.xml`,
   then watch Coverage and Enhancements. Rich-result eligibility only shows up here.
4. **Google Indexing API** is *not* for a shop. It is only for job postings and livestream
   pages. Do not use it here.
5. After adding a product in the admin panel, **redeploy** so the product reaches the
   sitemap and the prerendered HTML (see the limitation above).

## Where to edit things

| Thing | File |
| --- | --- |
| Business facts (name, city, founder, email, hours) | `src/data/site.js` |
| The catalogue | `src/data/products.js` |
| Categories and gift pages | `src/data/seoContent.js` |
| FAQ questions and answers | `src/data/faqs.js` |
| Schema builders and head objects | `src/lib/seo.js` |
| The prerender pipeline | `scripts/prerender.mjs` |
| The checks | `scripts/check-schema.mjs`, `scripts/check-sitemap.mjs`, `scripts/seo-check.mjs`, `scripts/check-faq.mjs` |
