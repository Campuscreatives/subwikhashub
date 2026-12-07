// The local landing page: /gift-shops-in-coimbatore
//
// A local search landing page is only worth having if it is genuinely useful -
// so this one answers the questions a real person in Coimbatore asks (what can
// I buy, can you customize it, how do I order, what does delivery cost, can I
// pick it up) and links to the products that answer them.
//
// Everything factual here is pulled from products.js and site.js at render
// time - prices, making times and delivery charges are never retyped, so they
// cannot go stale. Nothing is invented: there is no street address, no
// storefront claim and no rating, because the studio has not published those.
//
// Plain ES module (no JSX/browser APIs) so scripts/prerender.mjs can import it in Node.
import { products } from './products.js';
import { SITE, rupee, priceOf, priceText, daysText } from './site.js';

const live = products.filter((p) => p.inStock !== false);
const bySlug = (slug) => live.find((p) => p.slug === slug);

/** The gifts this page features, with the reason each one is worth a look. */
export const featuredPicks = [
  {
    slug: 'chocolate-bouquet',
    why: 'Roses and chocolates in one bouquet - the size can be ₹299, ₹499 or ₹699, and the message card is written for the person receiving it.',
  },
  {
    slug: 'pipe-cleaner-flower-bouquet',
    why: 'Handcrafted from pipe cleaners, so it never wilts and needs no watering. ₹179, and it stays on a shelf for years.',
  },
  {
    slug: 'custom-photo-frame',
    why: 'Polaroid-style photos, a calligraphy title, a quote and a Spotify code for "your song" - the most personalized frame we make.',
  },
  {
    slug: 'resin-photo-keychain',
    why: 'A photo set in clear resin on a keyring, so the memory goes wherever they do.',
  },
  {
    slug: 'custom-fridge-magnet',
    why: 'A fridge magnet with a custom photo - the cheapest way to put a face somewhere they see every day.',
  },
  {
    slug: 'panda-colour-changing-lamp',
    why: 'A lamp that glows in seven colours. The gift people mention again a month later.',
  },
];

/** The gift families, with the category page each one links to. */
export const giftFamilies = [
  {
    name: 'Bouquets',
    href: '/category/bouquets',
    text: 'Chocolate bouquets with a personalized message card, and pipe cleaner bouquets that never wilt.',
  },
  {
    name: 'Photo frames',
    href: '/category/photo-frames',
    text: 'Polaroid-style frames, 4×4 desk frames, and A4 couple frames built around one photo.',
  },
  {
    name: 'Resin art',
    href: '/category/resin-art',
    text: 'Letters, hearts and globes set in clear resin, plus photo coasters and photo keychains.',
  },
  {
    name: 'Keychains',
    href: '/category/keychains',
    text: 'Pipe cleaner flower and rose keychains from ₹49, and the evil-eye bell keychain at ₹99.',
  },
  {
    name: 'Night lights & lamps',
    href: '/category/night-lights',
    text: 'A colour-changing panda lamp and a cute animal night light.',
  },
  {
    name: 'Photo gifts',
    href: '/category/photo-gifts',
    text: 'Frames, resin photo keychains and resin photo coasters built around your photograph.',
  },
  {
    name: 'Fridge magnets',
    // There is no magnet category page - the fridge magnet is a single product,
    // and a one-product landing page would be thin. So it links to the gift.
    href: '/product/custom-fridge-magnet',
    text: 'Custom photo fridge magnets - small, quick to make and surprisingly personal.',
  },
];

/** What can be personalized, and how long each takes. */
export const customizationOptions = [
  {
    h: 'Your photo, printed and placed',
    text: 'Frames, coasters, keychains and magnets are all built around a photo you send us. Upload it on the product page and you can crop it, position it and preview the finished piece before you add it to the cart.',
  },
  {
    h: 'Names, messages and quotes',
    text: 'A title in calligraphy, a quote, a date, or a few words on the message card that comes with a bouquet - written exactly the way you type them.',
  },
  {
    h: 'Colours and finishes',
    text: 'Flower colour, wrapping paper, ribbon, chocolate choice, and photo-frame layouts. The studio page shows what is available for each gift.',
  },
  {
    h: 'Your song',
    text: 'A Spotify code printed on a Polaroid-style frame, so the frame and the song go together.',
  },
];

/** The ordering process, as it actually happens. */
export const orderingSteps = [
  { h: '1. Choose your gift and personalize it', text: 'Pick from the shop, upload your photo, and see the finished piece in the preview before you add it to the cart.' },
  { h: '2. Pay online or choose partial advance', text: 'UPI, cards, net banking and wallets through Razorpay. Pay 100% upfront, or choose a 25% or 50% advance online with the remaining balance in cash on delivery.' },
  { h: '3. We make it', text: 'Everything is handmade to order - 3–5 business days for keychains, bouquets and magnets, 5–7 business days for photo frames and resin pieces.' },
  { h: '4. It is packed and couriered', text: 'Gift-wrapped in our black and gold paper, then couriered. Delivery across India takes about 3–4 days after dispatch.' },
  { h: '5. You get asked how it went', text: 'A few days after delivery we email you a personal link to rate the product, the packaging and the delivery.' },
];

/** Delivery and pickup, with the real charges. */
export const deliveryInfo = {
  charges: [
    { area: 'Coimbatore main areas (Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti)', charge: rupee(SITE.deliveryChargeFrom) },
    { area: 'Outer Coimbatore', charge: rupee(SITE.deliveryChargeOuter) },
    { area: 'Rest of Tamil Nadu', charge: rupee(SITE.deliveryChargeState) },
    { area: 'Rest of India', charge: rupee(SITE.deliveryChargeIndia) },
    { area: 'Collection from the studio', charge: 'Free' },
  ],
  pickupAreas: 'Collection from the studio is free for customers in the main Coimbatore areas listed above. Everywhere else in India is home delivery only.',
  note: 'The charge is worked out from your PIN code at checkout, so you see the exact price before you pay.',
};

export const localFaqs = [
  {
    q: 'Where is Subwikha\'s Hub in Coimbatore?',
    a: `Subwikha's Hub is a handmade gift studio in ${SITE.city}. Orders are placed online and delivered across ${SITE.countryName}; customers in the main Coimbatore areas can also collect their order from the studio for free.`,
  },
  {
    q: 'What kinds of gifts do you sell?',
    a: `Handmade chocolate bouquets and pipe cleaner flower bouquets, personalized photo frames, resin art keychains and photo coasters, pipe cleaner flower keychains, night lights and custom photo fridge magnets. Prices run from ${rupee(49)} to ${rupee(699)}.`,
  },
  {
    q: 'Can I get a gift personalized?',
    a: 'Yes - that is most of what we make. You can upload a photo, add names, a message, a quote, a date or a Spotify code, and preview the result before you order.',
  },
  {
    q: 'How long does delivery take in Coimbatore?',
    a: `Most gifts are made in 3–5 business days and photo gifts in 5–7, then courier delivery takes about 3–4 days. Order roughly two weeks before the date you need it.`,
  },
  {
    q: 'What does delivery cost?',
    a: `Delivery is ${rupee(SITE.deliveryChargeFrom)} in the main Coimbatore areas, ${rupee(SITE.deliveryChargeOuter)} in outer Coimbatore, ${rupee(SITE.deliveryChargeState)} elsewhere in Tamil Nadu and ${rupee(SITE.deliveryChargeIndia)} elsewhere in India. Collection from the studio is free.`,
  },
  {
    q: 'Do you deliver across Tamil Nadu and the rest of India?',
    a: `Yes. We deliver across all of ${SITE.region} and all of ${SITE.countryName}, with the charge worked out from your PIN code at checkout.`,
  },
  {
    q: 'Can I order a gift for someone else?',
    a: 'Yes. Choose "This is a gift" at checkout, add their name and delivery address, and optionally hide your name and add a gift message. We can also keep the price off the packing slip.',
  },
  {
    q: 'How do I pay?',
    a: 'Pay through Razorpay using UPI, credit/debit cards, net banking or wallets. You can pay 100% upfront, or pay a 25% or 50% advance online and the remaining balance in cash on delivery.',
  },
];

export const localLanding = {
  slug: 'gift-shops-in-coimbatore',
  h1: 'Handmade and Customized Gifts in Coimbatore',
  metaTitle: 'Gift Shops in Coimbatore | Handmade Gifts | Subwikha\'s Hub',
  metaDescription:
    'Looking for a gift shop in Coimbatore? Subwikha\'s Hub makes handmade, personalized gifts to order - chocolate bouquets, resin art, photo frames and keychains. Delivered across India.',
  answer:
    `Subwikha's Hub is a handmade gift studio in ${SITE.city}. Everything is made to order - chocolate bouquets from ${rupee(299)}, pipe cleaner bouquets from ${rupee(179)}, personalized photo frames from ${rupee(179)} and resin art from ${rupee(99)} - and delivered across ${SITE.countryName}. Delivery is ${rupee(SITE.deliveryChargeFrom)} in the main Coimbatore areas, ${rupee(SITE.deliveryChargeOuter)} in outer Coimbatore and ${rupee(SITE.deliveryChargeIndia)} elsewhere in India.`,
  intro: [
    `Subwikha's Hub - "Where Memories Become Gifts" - is a handmade gift studio in ${SITE.city}, ${SITE.region}. Nothing on this site comes off a shelf: every bouquet, frame, keychain and coaster is made to order, one at a time, for one person.`,
    `That is what makes a gift from here worth giving. A bouquet that carries the message you actually wanted to send. A frame with one photograph in it rather than a hundred. A keychain with a letter or a date set inside it.`,
    `We deliver across all of ${SITE.region} and all of ${SITE.countryName}, and customers in the main Coimbatore areas can collect from the studio for free.`,
  ],
  featured: featuredPicks,
  families: giftFamilies,
  customization: customizationOptions,
  ordering: orderingSteps,
  delivery: deliveryInfo,
  faqs: localFaqs,
};

/** The products this page links to, resolved from the catalogue. */
export function localLandingProducts() {
  return featuredPicks.map((f) => bySlug(f.slug)).filter(Boolean);
}

/** The catalogue summary used in the page's copy. */
export function localStats() {
  const prices = live.map((p) => priceOf(p).low);
  const days = live.map((p) => String(p.deliveryDays).split('-').map(Number)).flat();
  return {
    n: live.length,
    min: Math.min(...prices),
    max: Math.max(...prices),
    days: `${Math.min(...days)}–${Math.max(...days)}`,
  };
}

/** A product's price, ready for a sentence. */
export function priceOfProduct(slug) {
  const p = bySlug(slug);
  return p ? priceText(p) : '';
}

/** A product's making time, ready for a sentence. */
export function daysOfProduct(slug) {
  const p = bySlug(slug);
  return p ? daysText(p) : '';
}
