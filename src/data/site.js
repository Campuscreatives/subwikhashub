// Single source of truth for business facts. Everything that states a fact about the
// business - the homepage summary, llms.txt, JSON-LD, the footer NAP block, FAQ answers -
// imports from here, so the wording can never drift between pages.
//
// Plain ES module with no browser APIs, so scripts/prerender.mjs can import it in Node.
import { products } from './products.js';

export const SITE = {
  name: "Subwikha's Hub",
  tagline: 'Where Memories Become Gifts',
  // THE OFFICIAL DOMAIN. Every canonical link, sitemap URL, robots.txt line,
  // og:url, Twitter tag, JSON-LD @id and llms.txt entry derives from this one
  // value - change it here and the whole site follows.
  //
  // The old address (subwikhahub.vercel.app) is still what Google had indexed,
  // which is why it kept showing up in the results. vercel.json now sends a
  // permanent redirect from the Vercel hostname to this one.
  url: 'https://subwikha.campuscreatives.in',
  city: 'Coimbatore',
  region: 'Tamil Nadu',
  country: 'IN',
  countryName: 'India',
  // Founder named in the business brief. TODO(owner): add a one-line founder story in
  // `founderStory` below (real details only) - About page and Organization schema use it
  // automatically once it's filled in.
  founder: 'Hema',
  founderStory: '',
  founded: 2024,
  email: 'dreamcraftersevents@gmail.com',
  // The shop's phone number, in the international format a `tel:` link and the
  // schema's `telephone` both expect. It appears in the footer NAP block, the
  // Contact page and the Organization/Store schema.
  phone: '+916374852487',
  // The same number, written the way a person would read it out. Used
  // wherever the number is shown to a customer; `phone` is what the links and
  // the schema use.
  phoneDisplay: '+91 63748 52487',
  // The shop's WhatsApp number, digits only with the country code (wa.me
  // links need no + and no spaces). Powers the "Chat on WhatsApp" buttons -
  // the chatbot's fallback, the checkout-lead follow-ups and the admin's
  // lead follow-ups.
  whatsapp: '916374852487',
  instagramUrl: 'https://www.instagram.com/subwikhahub',
  instagramHandle: '@subwikhahub',
  ordersDelivered: '50+',
  supportHours: 'Monday to Saturday, 10am–7pm IST',
  // Order channel: website checkout (Razorpay) + Instagram DM for customization details.
  //
  // Delivery pricing is PIN-code based and is configured in the admin panel
  // (/admin/delivery) - ₹45 for local areas, ₹90 for outer Coimbatore, ₹150 for
  // the rest of Tamil Nadu, ₹200 for the rest of India, and free collection from
  // the studio. These numbers are used ONLY for the public copy ("from ₹X"); the
  // checkout and the server always read the real, admin-configured charges. If
  // you change a charge in the admin panel, update these figures so the site's
  // public copy stays true.
  deliveryChargeFrom: 45,
  deliveryChargeOuter: 90,
  deliveryChargeState: 150,
  deliveryChargeIndia: 200,
  // Courier transit after dispatch, and typical turnaround for custom photo pieces (from the
  // business brief). Per-product making time lives in products.js `deliveryDays`.
  transitTime: '3–4 days',
  customizationTime: '6 days',
  logo: '/logo-square.png',
  ogImage: '/og-image.jpg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
};

export const BASE = SITE.url;

/**
 * Turns a site path into a full URL.
 *
 * A path that is already a full URL is returned untouched. That matters:
 * an admin-created product's photographs live on Cloudinary, and prefixing
 * the site's domain onto one of those would produce a broken address like
 * "https://subwikha.campuscreatives.in/https://res.cloudinary.com/…" - which
 * would then be published in the product's schema and in the sitemap.
 */
export const abs = (path = '/') => {
  const p = path == null ? '/' : String(path);
  if (/^https?:\/\//i.test(p)) return p;
  return `${BASE}${p.startsWith('/') ? p : `/${p}`}`;
};

export const rupee = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// Real catalog price range, computed - the business brief quoted ₹99–₹1099 but the live
// catalog runs ₹49 to ₹699 (Large chocolate bouquet), so the site states what it really sells.
const allPrices = products.flatMap((p) => [p.price, ...(p.priceVariants || []).map((v) => v.price)]);
export const PRICE_MIN = Math.min(...allPrices);
export const PRICE_MAX = Math.max(...allPrices);
export const PRICE_RANGE = `${rupee(PRICE_MIN)}–${rupee(PRICE_MAX)}`;

export const liveProducts = products.filter((p) => p.inStock !== false);

// Image files referenced in products.js that don't exist in public/images yet (see the note on
// the Custom Fridge Magnet in products.js). Static pages skip these instead of shipping a broken
// <img>/og:image; scripts/prerender.mjs verifies this list against the disk on every build, so it
// can't silently go stale - delete an entry once the photo is uploaded.
export const MISSING_IMAGES = new Set(['/images/magnet-1.webp']);
export const goodImages = (p) => [...new Set((p.images || []).filter((src) => !MISSING_IMAGES.has(src)))];

export function priceOf(p) {
  return p.priceVariants?.length
    ? { low: Math.min(...p.priceVariants.map((v) => v.price)), high: Math.max(...p.priceVariants.map((v) => v.price)) }
    : { low: p.price, high: p.price };
}

export function priceText(p) {
  const { low, high } = priceOf(p);
  return low === high ? rupee(low) : `${rupee(low)}–${rupee(high)}`;
}

export function daysText(p) {
  return `${String(p.deliveryDays || '3-5').replace('-', '–')} business days`;
}

export const CITY_LINE = `${SITE.city}, ${SITE.region}, ${SITE.countryName}`;

/**
 * The one sentence that explains delivery pricing in the site's public copy.
 * Kept here so every page says the same thing.
 */
export const DELIVERY_COST_SENTENCE =
  `Delivery charges are worked out from your PIN code at checkout - `
  + `${rupee(SITE.deliveryChargeFrom)} for local areas around ${SITE.city}, `
  + `${rupee(SITE.deliveryChargeOuter)} for outer ${SITE.city}, `
  + `${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region}, `
  + `${rupee(SITE.deliveryChargeIndia)} elsewhere in India, `
  + `and free if you collect your order from our studio.`;

/**
 * A wa.me link to the shop, with an optional prefilled message.
 * Returns null when the WhatsApp number hasn't been configured yet, so callers
 * can fall back to the contact page instead of publishing a broken link.
 */
export function whatsappLink(message = '') {
  if (!SITE.whatsapp) return null;
  const base = `https://wa.me/${SITE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

// Plain-language summary quoted by AI answer engines. Used verbatim under the homepage H1,
// at the top of llms.txt, and in the Organization schema description.
export const SUMMARY =
  `${SITE.name} is a handmade gift studio in ${SITE.city}, ${SITE.region}, founded in ${SITE.founded}. ` +
  `We make customized chocolate bouquets, resin art, personalized photo frames, keychains, night lights and memory keepsakes to order, ` +
  `priced from ${rupee(PRICE_MIN)} to ${rupee(PRICE_MAX)} and delivered across ${SITE.countryName}. ` +
  `Order on this website (secure Razorpay checkout) and send customization details on Instagram ${SITE.instagramHandle}.`;

export const DELIVERY_SUMMARY =
  `Gifts are made to order in ${SITE.city}: about 2–7 business days depending on the product (around ${SITE.customizationTime} for custom photo pieces), ` +
  `then ${SITE.transitTime} courier delivery across ${SITE.countryName}. ` +
  `${rupee(SITE.deliveryChargeFrom)} for local areas around ${SITE.city}, ${rupee(SITE.deliveryChargeOuter)} for outer ${SITE.city}, ${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region}, ${rupee(SITE.deliveryChargeIndia)} elsewhere in ${SITE.countryName}, or collect your order free from our studio.`;
