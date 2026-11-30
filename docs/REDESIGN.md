# The redesign

A note of what the shop looked like before this work, what it is becoming, and
the rules the rest of the redesign follows.

---

## 1. The audit

### Routes (customer-facing)

| Route | Page | Notes |
|---|---|---|
| `/` | Home | The hero, the categories, the best sellers, the reviews, the final call to action |
| `/shop` | Shop | Search, category and price filters, sorting, grid of 2/3/4 columns |
| `/categories` | Categories | **New.** An index of every category and occasion page |
| `/how-to-order` | How to Order | **New.** The ordering process, the delivery charges, the common questions |
| `/product/:slug` | Product Detail | Gallery, options, quantity, related products, FAQs |
| `/category/:slug` | Category | One per gift type - bouquets, frames, resin, keychains, lights, pipe cleaner flowers, **personalized** |
| `/gifts/:slug` | Occasion | Birthday, anniversary, for-couples, for-her, for-him, under-500, under-1000 |
| `/hamper`, `/gift-finder`, `/game` | Hamper builder, gift finder quiz, play & win | |
| `/blog`, `/blog/:slug` | Gift guides | Five local-SEO guides plus the originals |
| `/checkout`, `/order-success`, `/track-order` | Ordering | Razorpay |
| `/wishlist`, `/feedback`, `/reviews` | Customer-facing | |
| `/about`, `/contact`, `/faq` | Information | |
| `/shipping`, `/returns`, `/privacy`, `/terms` | Policies | |
| `/gift-shops-in-coimbatore` | Local landing page | |

### What must keep working

- **The catalogue** - `src/data/products.js` is the source of truth. Prices,
  making time, images and stock are read from it at render time; no page
  retypes them.
- **Firestore** - admin-created products, the gallery, delivery zones, reviews,
  chat conversations, leads. The storefront reaches it through
  `src/lib/firestoreClient.js`, which keeps the 194 KB SDK out of the initial
  bundle.
- **Razorpay** - `api/create-order.js` creates the order and recomputes the
  delivery charge from the PIN code; `api/verify-payment.js` confirms it;
  `api/razorpay-webhook.js` settles it. The key id is in
  `src/lib/razorpayConfig.js`.
- **EmailJS** - order and lead notifications.
- **The prerender** - `scripts/prerender.mjs` writes static HTML for every
  public route so crawlers that do not run JavaScript can read the page. Every
  new page needs a body in `src/seo/pages.jsx` or it will not be in the
  sitemap.
- **SEO** - the same URLs, the same copy, the same canonicals. The redesign
  changes how the pages look, not what they are or where they live.

### The problem with the old theme

The site was dark throughout: near-black pages, gold text, gold borders,
40 CSS files with 887 hard-coded colour values. It looked expensive, but it
was heavy to read for a catalogue, every page felt the same, and the shopping
areas were as dark as the marketing ones - so the photography, which is the
thing being sold, was never the brightest thing on screen.

---

## 2. The new identity

### The palette

| Role | Value | Where it is used |
|---|---|---|
| Primary Black | `#0B0B0B` | Header, footer, hero, premium bands |
| Secondary Black | `#171717` | Raised panels on black |
| Royal Gold | `#D4AF37` | CTAs, icons, active navigation, borders |
| Soft Gold | `#E6C76A` | Gold text on black, hover states |
| Warm Ivory | `#F7F4EC` | The page behind the content |
| Pure White | `#FFFFFF` | Cards, product panels |
| Body Text | `#333333` | Everything on a light surface |

### The rules

1. **Black for the chrome and the moments.** The header, the footer, the hero,
   the steps band and the final call to action are black with gold. These are
   the parts that sell the work.
2. **Ivory and white for the browsing.** The shop grid, the category pages,
   the product pages, the guides and the forms are light. The photograph is
   the brightest thing on screen.
3. **Gold is an accent, never a wall.** Gold on white is 2.1:1 - it is used
   for borders, icons, buttons and hover states, never for body text. Small
   gold text on a light surface uses `--gold-ink` (`#8A6E1F`, 4.9:1, AA).
4. **White on gold is 9.1:1** and black on gold is the same. Both directions
   of the primary button are comfortable.
5. **No gradients for their own sake.** The only gradients left are the
   overlays that make text readable over a photograph.
6. **One radius for cards, one for buttons.** Cards are 16 px; buttons and
   chips are fully round.
7. **Gold hairline, not a heavy shadow.** Depth comes from a 1 px gold or
   ink line and a very soft shadow.

### How the tokens are arranged

`src/index.css` holds three layers:

1. **The brand values** - `--brand-black`, `--brand-gold`, `--brand-ivory` and
   so on. The single place a colour is defined.
2. **The original names** - `--black`, `--white`, `--gold`, `--black-card`.
   Almost every stylesheet in the project already speaks this language, so the
   parts that are meant to be dark keep working untouched. Inside
   `.storefront` those names are re-pointed at the official palette.
3. **The new names** - `--page`, `--card`, `--ink`, `--on-dark`, `--line`,
   `--line-gold`. These are for the surfaces whose meaning changed: ivory
   content areas with dark text, and white text on the black ones.

The `.storefront` scope wraps the customer-facing shop (`src/App.jsx`). The
admin panel sits outside it and keeps the original dark theme - it is an
internal back office, it was never part of this redesign, and leaving it
alone is half the work.

### What still has to move

The storefront stylesheets that use `var(--white)` for text on a light
surface, and `var(--black)` for a page background, still need to be walked
through one by one. The token layer makes that a mechanical pass per file
rather than a redesign of each one.

---

## 3. What has been done

- **The design system** - `src/index.css` rewritten around the brand
  palette, with the token layers above, the new buttons, and the focus rings
  and touch targets accessibility needs.
- **The shell** - the announcement bar, the header and the footer are black
  and gold. The header now shows the monogram cropped out of the logo beside
  the name, so the mark stays legible instead of shrinking into a smudge.
- **The navigation** - nothing that was in the old header was taken out. The
  main row is Home, Shop, Categories, How to Order, About Us, Contact, Build
  a Hamper and Play & Win (as a gold pill); Track Order sits with the icons
  on the right as a utility. The mobile menu adds Gift Finder, Customer
  Reviews and Gift Guides under a divider, and the footer lists everything.
- **Two new pages** - `/categories` (an index of every landing page, so the
  header's "Categories" link has somewhere real to go) and `/how-to-order`
  (the ordering process, the real delivery charges, the three questions
  everyone asks). Both are in the prerender and the sitemap.
- **A "Personalized Gifts" landing page** - `/category/personalized`, which
  is the honest home for the "personalized gifts online" search intent. It
  matches every product that can be customized.
- **The homepage** - rebuilt to the eight-part structure: hero, category
  cards, best sellers, the craft panel, why-choose-us, how-it-works,
  reviews, final call to action. The gold rings, the sparkles and the
  testimonial carousel are gone; the content is now on ivory and white, with
  black bands for the premium moments.

## 4. What is left

- Walk the remaining storefront stylesheets onto the new tokens: the shop
  grid, the product page, the category pages, the cart, the checkout, the
  account pages, the guides and the forms.
- Give the same treatment to the components that sit over the content - the
  cart drawer, the chat widget, the gift reminder, the welcome popup, the
  share strip, the review section.
- Re-check the admin panel: it is deliberately still dark, but it should
  share the same button and focus-ring styles.
- Build, screenshot every route at a phone and a desktop width, and run the
  Lighthouse passes again.

## 5. Three.js

Three.js has been **removed entirely** (2026-11-29). The scroll-pinned gift
reveal on the homepage was the only thing that used it, and it was not worth
what it cost:

| | Three.js scene | What replaced it |
|---|---|---|
| Download | 182 KB gzipped | 0 - the dependency is gone |
| Main thread | A 60 fps loop (30 fps on a phone) | One scroll listener writing one CSS variable |
| GPU | A WebGL context held open | Nothing |
| What it drew | An abstract box, in pink, that looked nothing like the products | A CSS gift box in gold and black that opens to reveal a **real photograph of a real gift** |
| On the shop page | A second copy of the same effect | Removed - that page's job is getting shoppers to products |

`src/components/CraftShowcase/` is the replacement. The scroll story is the
same - the section pins, the lid opens, the gift appears - but it is CSS
transforms driven by `--p`, and it respects `prefers-reduced-motion` by
showing the gift already open with no scrolling at all.

## 6. The one thing that is not a design decision

The shop is not finished until these are set on Vercel - they are not design
problems and they cannot be fixed in the code:

- `FIREBASE_SERVICE_ACCOUNT` - the checkout, order tracking, the reviews and
  the chat all read Firestore through the Admin SDK. **Every one of them
  returns a 500 without it.** The variable is read in one place now
  (`src/lib/server/firebaseAdmin.js`), which also accepts a base64 copy and
  repairs a private key whose newlines were escaped - see the README for
  exactly how to paste it.
- `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`.
- `GROQ_API_KEY` - the chatbot.
- `firestore.rules` published - the rules in the repository are newer than
  the ones Firebase is running, and the `referrals` collection is still
  publicly readable.
