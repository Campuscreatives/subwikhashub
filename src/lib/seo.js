// Head + structured-data builders shared by two consumers:
//   1. scripts/prerender.mjs  - writes them into the static HTML of every route
//   2. src/components/Seo     - renders the SAME object via react-helmet-async at runtime
// Because both come from one object, the crawler-visible <head> and the in-browser <head>
// can't disagree (no duplicate/conflicting canonicals, titles or schema).
//
// Plain ES module, no browser APIs - importable from Node.
import { products, categories } from '../data/products.js';
import {
  SITE, BASE, abs, rupee, priceOf, PRICE_RANGE, PRICE_MIN, PRICE_MAX, SUMMARY, CITY_LINE, DELIVERY_SUMMARY, goodImages,
} from '../data/site.js';
import { categoryPages, giftPages, blogPosts, buildProductFaqs } from '../data/seoContent.js';

const suffix = ` | ${SITE.name}`;

// ───────────────────────── JSON-LD builders ─────────────────────────

/**
 * The founder, as its own entity.
 *
 * A Person node with an @id is what lets a search engine or an answer engine
 * connect "the person who runs this shop" to the Organization instead of
 * treating the founder as a string. Nothing is added that is not already
 * known: the name comes from the business brief and the story, when the owner
 * has written one, from SITE.founderStory.
 */
export function founderSchema() {
  return {
    '@type': 'Person',
    '@id': abs('/#founder'),
    name: SITE.founder,
    jobTitle: 'Founder',
    ...(SITE.founderStory ? { description: SITE.founderStory } : {}),
    worksFor: { '@id': abs('/#organization') },
    ...(SITE.email ? { email: SITE.email } : {}),
  };
}

export function orgAndStoreSchema() {
  const sameAs = [SITE.instagramUrl];
  const contactPoint = {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    email: SITE.email,
    areaServed: SITE.country,
    availableLanguage: ['English', 'Tamil'],
    hoursAvailable: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '10:00',
      closes: '19:00',
    },
    ...(SITE.phone ? { telephone: SITE.phone } : {}),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': abs('/#organization'),
        name: SITE.name,
        alternateName: ['Subwikha Hub', 'Subwikha'],
        url: BASE,
        logo: { '@type': 'ImageObject', url: abs(SITE.logo) },
        image: abs(SITE.ogImage),
        description: SUMMARY,
        slogan: SITE.tagline,
        foundingDate: String(SITE.founded),
        founder: { '@id': abs('/#founder') },
        email: SITE.email,
        ...(SITE.phone ? { telephone: SITE.phone } : {}),
        address: { '@type': 'PostalAddress', addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: SITE.country },
        areaServed: { '@type': 'Country', name: SITE.countryName },
        sameAs,
        contactPoint,
        knowsAbout: ['Handmade gifts', 'Chocolate bouquets', 'Resin art', 'Personalized photo frames', 'Custom keychains', 'Night lights', 'Memory keepsakes'],
      },
      {
        // Both types, because both are true: it is a shop with a studio in
        // Coimbatore that people can collect from, and an online store that
        // takes orders and posts them anywhere in India. Saying so plainly is
        // what lets Google treat this as a business rather than just a
        // website. Every fact here comes from SITE (the business brief) - no
        // address, phone number or rating is invented.
        '@type': ['LocalBusiness', 'OnlineStore'],
        '@id': abs('/#store'),
        name: SITE.name,
        alternateName: ['Subwikha Hub', 'Subwikha'],
        url: BASE,
        image: abs(SITE.ogImage),
        logo: abs(SITE.logo),
        description: SUMMARY,
        slogan: SITE.tagline,
        priceRange: PRICE_RANGE,
        currenciesAccepted: 'INR',
        paymentAccepted: 'UPI, Credit Card, Debit Card, Net Banking, Wallets',
        email: SITE.email,
        ...(SITE.phone ? { telephone: SITE.phone } : {}),
        address: { '@type': 'PostalAddress', addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: SITE.country },
        areaServed: [
          { '@type': 'City', name: SITE.city, containedInPlace: { '@type': 'State', name: SITE.region } },
          { '@type': 'State', name: SITE.region },
          { '@type': 'Country', name: SITE.countryName },
        ],
        openingHoursSpecification: [{
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '10:00',
          closes: '19:00',
        }],
        parentOrganization: { '@id': abs('/#organization') },
        founder: { '@id': abs('/#founder') },
        sameAs,
      },
      founderSchema(),
    ],
  };
}

/**
 * The About page - it is a page *about the organisation*, so it says so.
 * `about` points at the Organization, which is what connects the page to the
 * brand entity.
 */
export function aboutPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': abs('/about#aboutpage'),
    url: abs('/about'),
    name: `Our Story: Handmade Gifts from ${SITE.city}`,
    description: `The story of ${SITE.name}: a handmade gift studio in ${SITE.city} founded in ${SITE.founded}, with ${SITE.ordersDelivered} orders delivered and every gift made by hand.`,
    inLanguage: 'en-IN',
    isPartOf: { '@id': abs('/#website') },
    about: { '@id': abs('/#organization') },
    mainEntity: { '@id': abs('/#organization') },
    primaryImageOfPage: { '@type': 'ImageObject', url: abs(SITE.ogImage) },
  };
}

/**
 * The Contact page - a ContactPage, pointing at the organisation, with the
 * contact details that are actually published (email, Instagram, the city).
 * No phone number is invented: SITE.phone is null until the owner sets it.
 */
export function contactPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    '@id': abs('/contact#contactpage'),
    url: abs('/contact'),
    name: `Contact ${SITE.name}`,
    description: `Contact ${SITE.name} in ${SITE.city}: Instagram ${SITE.instagramHandle}, email ${SITE.email}, or the contact form on the website.`,
    inLanguage: 'en-IN',
    isPartOf: { '@id': abs('/#website') },
    about: { '@id': abs('/#organization') },
    mainEntity: { '@id': abs('/#organization') },
  };
}

/**
 * One guide, described once.
 *
 * The blog index lists every guide AND each guide has its own page, so the
 * same @id would otherwise be defined twice with slightly different
 * properties - which is exactly the kind of conflict a search engine
 * complains about when it merges two descriptions of one thing. Both places
 * use this one definition, so they cannot disagree.
 */
export function blogPostingSchema(post) {
  return {
    '@type': ['Article', 'BlogPosting'],
    '@id': abs(`/blog/${post.slug}#article`),
    url: abs(`/blog/${post.slug}`),
    headline: post.title,
    description: post.metaDescription,
    image: abs(post.image),
    datePublished: post.date,
    dateModified: post.updatedDate || post.date,
    mainEntityOfPage: { '@id': abs(`/blog/${post.slug}#article`) },
    inLanguage: 'en-IN',
    isPartOf: { '@id': abs('/#website') },
    // The guides are written by the shop itself, so the shop is the author.
    // There is no separate named author with a profile page, and inventing one
    // would be a fake author profile - so the Organization is named instead.
    author: { '@id': abs('/#organization') },
    publisher: { '@id': abs('/#organization') },
  };
}

/**
 * The blog index - a Blog, with every guide it holds. This is what tells a
 * search engine that these are guides about gifting rather than nine
 * unrelated pages.
 */
export function blogIndexSchema(posts) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': abs('/blog#blog'),
    url: abs('/blog'),
    name: `Gift Guides: Handmade Gifts in ${SITE.city}`,
    description: `Practical gift guides from ${SITE.name}: how to choose between a chocolate and a flower bouquet, anniversary gift ideas in India and how resin art gifts are made by hand in ${SITE.city}.`,
    inLanguage: 'en-IN',
    isPartOf: { '@id': abs('/#website') },
    publisher: { '@id': abs('/#organization') },
    author: { '@id': abs('/#organization') },
    blogPost: posts.map((p) => blogPostingSchema(p)),
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': abs('/#website'),
    name: SITE.name,
    alternateName: ['Subwikha Hub', 'Subwikha'],
    url: BASE,
    inLanguage: 'en-IN',
    publisher: { '@id': abs('/#organization') },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${BASE}/shop?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

/**
 * The page itself.
 *
 * Every page on the site describes itself with this - its name, its URL, the
 * site it belongs to, the business it is about, and its breadcrumb trail. It
 * is what tells an AI engine (or a rich result) "this URL is a page about
 * this shop", not just "a URL that happens to contain some text".
 */
export function webPageSchema({
  name, description, path, image, type = 'WebPage', datePublished, dateModified, breadcrumb,
}) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': `${abs(path)}#webpage`,
    url: abs(path),
    name,
    description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': abs('/#website') },
    about: { '@id': abs('/#organization') },
    ...(breadcrumb ? { breadcrumb } : {}),
    ...(image ? { primaryImageOfPage: { '@type': 'ImageObject', url: abs(image) } } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

/**
 * The FAQPage schema.
 *
 * The questions come from `src/data/faqs.js` (or, for a product or category
 * page, from that page's own list) - the same list the page shows, so the
 * schema and the visible content cannot disagree.
 *
 * `url` is the page the FAQ appears on. It is passed in rather than assumed,
 * because the same builder is used for /faq, for a product page's own
 * questions and for a category page's - and each must point at itself.
 */
export function faqSchema(faqs, url = abs('/faq')) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url,
    mainEntity: faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function reviewsPageSchema() {
  // The reviews themselves are fetched at runtime and are deliberately NOT
  // listed here: a schema that invents review entries would be a lie, and the
  // real ones are only ever in the page once they have been approved.
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Customer reviews',
    url: abs('/reviews'),
    description: `Customer reviews of ${SITE.name}'s handmade gifts, rated by buyers after delivery.`,
    isPartOf: { '@id': abs('/#website') },
  };
}

export function itemListSchema(list, name, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    url: abs(path),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: list.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: abs(`/product/${p.slug}`),
        name: p.name,
      })),
    },
  };
}

// Merchant-listing details that are true of every product on the site (see the Shipping and
// Returns pages): delivery charged by PIN-code zone (from ₹45, or free collection from the
// studio), courier ~3–4 days, no returns on customized items, damaged/incorrect items replaced
// or refunded if reported within 48h.
//
// There is deliberately no `shippingRate` here any more: the delivery charge now depends on
// the customer's PIN code, and a single flat rate in the schema would be a lie. The shipping
// page explains the zones instead.
function shippingDetails(p) {
  const [minMake, maxMake] = String(p.deliveryDays || '3-5').split('-').map(Number);
  return {
    '@type': 'OfferShippingDetails',
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: SITE.country },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: { '@type': 'QuantitativeValue', minValue: minMake, maxValue: maxMake, unitCode: 'DAY' },
      transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 4, unitCode: 'DAY' },
    },
  };
}

const returnPolicy = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: SITE.country,
  returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
  merchantReturnLink: abs('/returns'),
};

export function productSchema(p, { outOfStock, rating } = {}) {
  const oos = outOfStock ?? p.inStock === false;
  const availability = oos ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock';
  const url = abs(`/product/${p.slug}`);
  const common = {
    priceCurrency: 'INR',
    availability,
    url,
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@id': abs('/#organization') },
    shippingDetails: shippingDetails(p),
    hasMerchantReturnPolicy: returnPolicy,
  };
  const { low, high } = priceOf(p);
  const offers = low === high
    ? { '@type': 'Offer', price: String(low), ...common }
    : { '@type': 'AggregateOffer', lowPrice: String(low), highPrice: String(high), offerCount: p.priceVariants.length, ...common };

  // What the buyer can change, stated where a machine can read it. The same
  // facts are in the description and on the page - this is the same list, in
  // a form an answer engine can quote.
  const properties = [];
  (p.customOptions || []).forEach((o) => {
    properties.push({
      '@type': 'PropertyValue',
      name: o.label,
      value: o.choices ? o.choices.join(' / ') : 'Your own text, sent after ordering',
    });
  });
  if (p.variants?.length && p.variants.some((v) => !v.includes('Instagram') && !v.includes('DM'))) {
    properties.push({
      '@type': 'PropertyValue',
      name: 'Options',
      value: p.variants.filter((v) => !v.includes('Instagram') && !v.includes('DM')).join(' / '),
    });
  }
  if (p.deliveryDays) {
    properties.push({
      '@type': 'PropertyValue',
      name: 'Made to order in',
      value: `${String(p.deliveryDays).replace('-', '–')} business days`,
    });
  }

  // The customer's own reviews, when there are any.
  //
  // These come from the shop's published review list - the server returns
  // approved reviews and nothing else - so the rating is the real one. At
  // build time there is no database to ask, so the static HTML carries the
  // product without a rating; the browser fills it in from the same reviews
  // the page is already showing. A product with no published reviews gets no
  // aggregateRating at all: an average of nothing is not a rating, and
  // Google treats an invented one as a fabricated rating.
  const hasRating = rating && rating.count > 0 && rating.average > 0;
  const reviewBlock = hasRating
    ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(rating.average).toFixed(1),
        reviewCount: rating.count,
        bestRating: 5,
        worstRating: 1,
      },
      ...(rating.reviews?.length
        ? {
          review: rating.reviews.map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.name || 'A customer' },
            ...(r.createdAt ? { datePublished: r.createdAt } : {}),
            ...(r.message ? { reviewBody: r.message } : {}),
            reviewRating: {
              '@type': 'Rating',
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
            ...(r.isVerifiedPurchase ? { isVerifiedPurchase: true } : {}),
          })),
        }
        : {}),
    }
    : {};

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    // The product's own page. Without it the entity has an @id but no
    // addressable URL of its own.
    url,
    name: p.name,
    ...(p.description ? { description: p.description } : {}),
    sku: p.slug,
    ...(goodImages(p).length ? { image: goodImages(p).map(abs) } : {}),
    brand: { '@type': 'Brand', name: SITE.name },
    // The catalogue's own category label ("Resin Coasters"), not its internal
    // slug - this is what a shopper would call it.
    category: categoryLabel(p.category),
    ...(p.occasion?.length ? { disambiguatingDescription: `Best for ${p.occasion.join(', ')}.` } : {}),
    ...(properties.length ? { additionalProperty: properties } : {}),
    ...reviewBlock,
    offers,
  };
}

export function articleSchema(post) {
  return {
    '@context': 'https://schema.org',
    // The same definition the blog index uses - see blogPostingSchema.
    ...blogPostingSchema(post),
  };
}

// ───────────────────────── Head objects ─────────────────────────
function head({
  title, description, path, image, imageAlt, type = 'website', robots, jsonLd = [], preload,
  datePublished, dateModified, breadcrumb, pageSchema,
}) {
  // Every page describes itself. The WebPage object is added here rather than in
  // each caller, so no page can forget it - and because both the prerender and
  // the runtime <Seo> component render this same object, the two can't disagree.
  //
  // A page that IS something more specific - an AboutPage, a CollectionPage, a
  // product - passes that schema in as `pageSchema` instead, so one URL never
  // ends up with two page-level schemas describing it.
  const webPage = pageSchema || webPageSchema({
    name: title,
    description,
    path: path === '/' ? '/' : path,
    image: image || SITE.ogImage,
    type: 'WebPage',
    datePublished,
    dateModified,
    breadcrumb,
  });

  return {
    title,
    description,
    path,
    canonical: abs(path === '/' ? '/' : path),
    image: abs(image || SITE.ogImage),
    imageAlt: imageAlt || `${SITE.name} - ${SITE.tagline}`,
    isDefaultImage: !image,
    type,
    robots,
    jsonLd: [webPage, ...jsonLd],
    preload,
  };
}

const crumb = (name, path) => ({ name, path });
const HOME = crumb('Home', '/');

/**
 * The shop's own word for a product's category.
 *
 * The catalogue stores an internal slug ("coasters", "pipe"); a shopper - or a
 * search engine - calls it "Resin Coasters". Falls back to the slug if the
 * catalogue ever holds a category the list here does not know.
 */
function categoryLabel(slug) {
  return categories.find((c) => c.id === slug)?.label || slug;
}

export const staticHeads = {
  home: () => head({
    title: `Personalized Gifts in Coimbatore | ${SITE.name}`,
    description: `Handmade gifts from Coimbatore: chocolate bouquets, resin art, photo frames and keychains. Made to order, delivered across India.`,
    path: '/',
    // The homepage hero's first slide (HeroShowcase SLIDE_IDS[0] = product id 8) is the LCP
    // element; preloading it here (homepage only) instead of on every route in index.html.
    preload: '/images/bouquet-1.webp',
    jsonLd: [orgAndStoreSchema(), websiteSchema()],
  }),
  shop: () => {
    const shopList = products.filter((p) => p.inStock !== false).slice(0, 10);
    return head({
      title: `Handmade Gifts Online Store India${suffix}`,
      description: `Browse handmade gifts: chocolate bouquets, resin keychains, photo frames and night lights from ${rupee(PRICE_MIN)}. Delivery charge worked out from your PIN code.`,
      path: '/shop',
      pageSchema: itemListSchema(shopList, 'Handmade Gifts Online Store India', '/shop'),
      jsonLd: [breadcrumbSchema([HOME, crumb('Shop', '/shop')])],
    });
  },
  categories: () => head({
    title: `Birthday, Anniversary & Personalized Gifts${suffix}`,
    description: `Every way into ${SITE.name}: birthday, anniversary, gifts for her and for him, photo gifts, personalized gifts, handmade resin art, keychains and night lights. Made in ${SITE.city}, delivered across India.`,
    path: '/categories',
    jsonLd: [breadcrumbSchema([HOME, crumb('Categories', '/categories')])],
  }),
  howToOrder: () => head({
    title: `How to Order a Custom Gift: 5 Simple Steps${suffix}`,
    description: `How to order from ${SITE.name}: choose your gift, pay securely by UPI or card, share your customization on Instagram, we make it by hand in ${SITE.city}, and it is couriered across India in ${SITE.transitTime}.`,
    path: '/how-to-order',
    jsonLd: [breadcrumbSchema([HOME, crumb('How to Order', '/how-to-order')])],
  }),
  about: () => head({
    title: `Our Story: Handmade Gifts from Coimbatore${suffix}`,
    description: `The story of ${SITE.name}: a handmade gift studio in ${SITE.city} founded in ${SITE.founded} by ${SITE.founder}, with ${SITE.ordersDelivered} orders delivered and every gift made by hand.`,
    path: '/about',
    pageSchema: aboutPageSchema(),
    jsonLd: [orgAndStoreSchema(), breadcrumbSchema([HOME, crumb('Our Story', '/about')])],
  }),
  contact: () => head({
    title: `Contact Custom Gift Makers in Coimbatore${suffix}`,
    description: `Contact ${SITE.name} in ${SITE.city} for custom gift orders and questions: Instagram ${SITE.instagramHandle}, email or the contact form. We reply within 24 hours, Mon–Sat.`,
    path: '/contact',
    pageSchema: contactPageSchema(),
    jsonLd: [orgAndStoreSchema(), breadcrumbSchema([HOME, crumb('Contact', '/contact')])],
  }),
  reviews: () => head({
    title: `Customer Reviews: Handmade Gifts${suffix}`,
    description: `Read what our customers say about the handmade gifts from ${SITE.city}: the product, the packaging and the delivery, rated by the people who received them.`,
    path: '/reviews',
    pageSchema: reviewsPageSchema(),
    jsonLd: [breadcrumbSchema([HOME, crumb('Customer Reviews', '/reviews')])],
  }),
  faq: (faqs) => head({
    title: `FAQs: Ordering Custom Handmade Gifts${suffix}`,
    description: `Answers on ordering custom gifts, resin art timelines, photo customization, delivery across India, payment, returns and gift ideas under ₹1000.`,
    path: '/faq',
    jsonLd: [faqSchema(faqs), breadcrumbSchema([HOME, crumb('FAQ', '/faq')])],
  }),
  shipping: () => head({
    title: `Shipping, Delivery Time & Charges in India${suffix}`,
    description: `How shipping works at ${SITE.name}: making time by product, ${SITE.transitTime} courier delivery, and charges from your PIN code - ${rupee(SITE.deliveryChargeFrom)} local, ${rupee(SITE.deliveryChargeIndia)} rest of India.`,
    path: '/shipping',
    jsonLd: [breadcrumbSchema([HOME, crumb('Shipping', '/shipping')])],
  }),
  returns: () => head({
    title: `Returns, Exchange & Refund Policy${suffix}`,
    description: `Returns policy: no returns on customized handmade items, replacement or refund for damaged items reported within 48 hours, and cancellation within 12 hours.`,
    path: '/returns',
    jsonLd: [breadcrumbSchema([HOME, crumb('Returns & Exchange', '/returns')])],
  }),
  privacy: () => head({
    title: `Privacy Policy: How We Handle Your Data${suffix}`,
    description: `How ${SITE.name} collects, uses and protects your name, email, phone and address, and how Razorpay secures payments. We never sell your data for marketing.`,
    path: '/privacy',
    jsonLd: [breadcrumbSchema([HOME, crumb('Privacy Policy', '/privacy')])],
  }),
  terms: () => head({
    title: `Terms of Service for Orders & Payments${suffix}`,
    description: `Terms of service for ${SITE.name}: made-to-order gifts, Razorpay payments, custom order terms, cancellations, delivery and how damaged items are handled.`,
    path: '/terms',
    jsonLd: [breadcrumbSchema([HOME, crumb('Terms of Service', '/terms')])],
  }),
  hamper: () => head({
    title: `Build a Custom Gift Hamper, Get 10% Off${suffix}`,
    description: `Build your own custom gift hamper: pick 2 to 4 handmade gifts from ${SITE.name} and the bundle gets an automatic 10% discount. Made to order in ${SITE.city}.`,
    path: '/hamper',
    jsonLd: [breadcrumbSchema([HOME, crumb('Build a Hamper', '/hamper')])],
  }),
  giftFinder: () => head({
    title: `Gift Finder Quiz: Find a Handmade Gift${suffix}`,
    description: `Not sure what to gift? Answer 3 quick questions about the occasion and budget and get a handmade gift recommendation from ${SITE.name} in seconds.`,
    path: '/gift-finder',
    jsonLd: [breadcrumbSchema([HOME, crumb('Gift Finder', '/gift-finder')])],
  }),
  game: () => head({
    title: `Play & Win Up to 10% Off Handmade Gifts${suffix}`,
    description: `Play quick mini-games like Memory Match, Word Scramble and the Gift Quiz on ${SITE.name} and win up to 10% off your next handmade gift order.`,
    path: '/game',
    jsonLd: [breadcrumbSchema([HOME, crumb('Play & Win', '/game')])],
  }),
  blog: () => head({
    title: `Gift Guides & Handmade Ideas${suffix}`,
    description: `Gift guides from ${SITE.name}: birthday, anniversary, couple, girlfriend, boyfriend, parents, budget under ₹200/₹500, resin art, pipe cleaner bouquets and Coimbatore delivery.`,
    path: '/blog',
    pageSchema: blogIndexSchema(blogPosts),
    jsonLd: [breadcrumbSchema([HOME, crumb('Blog', '/blog')])],
  }),
  notFound: () => head({
    title: `Page Not Found${suffix}`,
    description: `This page could not be found. Browse handmade gifts, chocolate bouquets, resin art and photo frames from ${SITE.name}.`,
    path: '/404',
    robots: 'noindex, follow',
  }),
};

// Product titles/descriptions are generated per product, so pick the wording variant that
// lands inside the recommended 50–60 / 140–160 character windows for THIS product's name.
function fitToRange(variants, min, max) {
  return variants.find((v) => v.length >= min && v.length <= max)
    || [...variants].sort((a, b) => Math.abs(a.length - (min + max) / 2) - Math.abs(b.length - (min + max) / 2))[0];
}

/**
 * Shortens a long product name on a word boundary.
 *
 * Some product names are long enough that no title template fits the window
 * Google shows (roughly 60 characters). A name that is cut at a word
 * boundary and given an ellipsis reads as an intentional title; a name cut
 * mid-word reads as a mistake.
 */
function shortenName(name, maxLength) {
  const text = String(name || '').trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const kept = lastSpace > maxLength * 0.5 ? cut.slice(0, lastSpace) : cut;
  return `${kept.replace(/[\s\-–—,&]+$/, '')}…`;
}

/**
 * The product's title.
 *
 * Most products fit one of the wording templates inside the window a search
 * result shows. A long name fits none of them, so the name itself is
 * shortened on a word boundary - which reads as an intentional title rather
 * than a truncated one.
 */
function productTitle(p, titles) {
  const fitted = fitToRange(titles, 50, 60);
  if (fitted.length <= 60) return fitted;
  return `${shortenName(p.name, 60 - suffix.length)}${suffix}`;
}

/**
 * The product's meta description, shortened the same way when the name is
 * long enough to push it past the window.
 */
function productDescription(p, descs, lead) {
  const fitted = fitToRange(descs, 140, 160);
  if (fitted.length <= 160) return fitted;
  const shortName = shortenName(p.name, 60);
  const shortLead = lead.replace(p.name, shortName);
  return fitToRange(descs.map((d) => d.replace(lead, shortLead)), 140, 160);
}

export function productHead(p, opts = {}) {
  const { low, high } = priceOf(p);
  const priceLine = low === high ? rupee(low) : `${rupee(low)}–${rupee(high)}`;
  const days = `${String(p.deliveryDays || '3-5').replace('-', '–')} business days`;
  const tag = (p.tagline || '').replace(/[.!]+$/, '').replace(/:\s*/g, ' – ');
  const titles = [
    `${p.name} Online in India${suffix}`,
    `Buy ${p.name} Online in India${suffix}`,
    `${p.name}: Handmade Gift Online${suffix}`,
    `Buy ${p.name}: Handmade Gift${suffix}`,
    `${p.name}: Handmade Gift in India${suffix}`,
    `${p.name} Online${suffix}`,
  ];
  const lead = tag ? `${p.name}: ${tag}.` : `${p.name}.`;
  const descs = [
    `${lead} Handmade to order in ${SITE.city}, ${priceLine}, ready in ${days}. Delivered across India.`,
    `${lead} Handmade to order, ${priceLine}, ready in ${days}. Delivered across India with secure checkout.`,
    `${lead} Handmade to order from ${priceLine}, ready in ${days}. Delivery charge worked out from your PIN code.`,
    `${lead} Handmade in India, ${priceLine}, ready in ${days}, delivered nationwide. Secure Razorpay checkout.`,
    `${lead} Handmade to order, ${priceLine}, ready in ${days}. Delivery charges by PIN-code zone across India.`,
    `${lead} Handmade to order, ${priceLine}, ready in ${days}. Delivered across India. Secure Razorpay checkout.`,
  ];
  return head({
    title: productTitle(p, titles),
    description: productDescription(p, descs, lead),
    path: `/product/${p.slug}`,
    image: goodImages(p)[0],
    imageAlt: productImageAlt(p, 0),
    type: 'product',
    // The product IS this page, so the Product schema is the page schema -
    // there is no second, generic WebPage describing the same URL.
    //
    // Every product gets one, including the Custom Fridge Magnet, whose
    // photograph has not been uploaded yet: it is a real product on a real
    // page, and an entity a search engine can read is better than a missing
    // one. It simply has no `image` property until the photo exists.
    pageSchema: productSchema(p, opts),
    jsonLd: [
      breadcrumbSchema([
        HOME,
        crumb('Shop', '/shop'),
        ...(opts.categoryPage ? [crumb(opts.categoryPage.name, `/category/${opts.categoryPage.slug}`)] : []),
        crumb(p.name, `/product/${p.slug}`),
      ]),
      faqSchema(buildProductFaqs(p), abs(`/product/${p.slug}`)),
    ],
  });
}

export function categoryHead(c, list) {
  return head({
    title: c.metaTitle,
    description: c.metaDescription,
    path: `/category/${c.slug}`,
    image: list[0]?.images?.[0],
    pageSchema: itemListSchema(list, c.h1, `/category/${c.slug}`),
    jsonLd: [
      breadcrumbSchema([HOME, crumb('Shop', '/shop'), crumb(c.name, `/category/${c.slug}`)]),
      ...(c.faqs?.length ? [faqSchema(c.faqs, abs(`/category/${c.slug}`))] : []),
    ],
  });
}

export function giftHead(g, list) {
  return head({
    title: g.metaTitle,
    description: g.metaDescription,
    path: `/gifts/${g.slug}`,
    image: list[0]?.images?.[0],
    pageSchema: itemListSchema(list, g.h1, `/gifts/${g.slug}`),
    jsonLd: [
      breadcrumbSchema([HOME, crumb('Shop', '/shop'), crumb(g.name, `/gifts/${g.slug}`)]),
      ...(g.faqs?.length ? [faqSchema(g.faqs, abs(`/gifts/${g.slug}`))] : []),
    ],
  });
}

/**
 * The local landing page - /gift-shops-in-coimbatore.
 *
 * It carries the same schema the other pages do, plus the shop's local
 * details, so a search engine can match it to "gift shops in Coimbatore"
 * without finding a page that only repeats keywords.
 */
export function localLandingHead(page) {
  return head({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/gift-shops-in-coimbatore`,
    image: '/images/bouquet-1.webp',
    pageSchema: itemListSchema(page.products, page.h1, '/gift-shops-in-coimbatore'),
    jsonLd: [
      orgAndStoreSchema(),
      breadcrumbSchema([HOME, crumb('Gift Shops in Coimbatore', '/gift-shops-in-coimbatore')]),
      faqSchema(page.faqs, abs('/gift-shops-in-coimbatore')),
    ],
  });
}

export function blogHead(post) {
  return head({
    title: post.metaTitle,
    description: post.metaDescription,
    path: `/blog/${post.slug}`,
    image: post.image,
    imageAlt: post.imageAlt,
    type: 'article',
    // The real publication date of the guide - an AI engine deciding whether a
    // page is current reads this, so it must be the actual date, never today's.
    datePublished: post.date,
    dateModified: post.updatedDate || post.date,
    pageSchema: articleSchema(post),
    jsonLd: [
      breadcrumbSchema([HOME, crumb('Blog', '/blog'), crumb(post.title, `/blog/${post.slug}`)]),
    ],
  });
}

// Descriptive alt text, built from real product fields (name + what it is + where it's
// made) rather than "image1". Image 0 is the hero shot; later ones say which view they are.
export function productImageAlt(p, i = 0) {
  const what = p.tagline ? ` - ${p.tagline.toLowerCase()}` : '';
  const base = `${p.name}${what}`;
  return i === 0 ? base : `${p.name} - alternate view (${i + 1})`;
}

// ───────────────────────── <head> HTML for prerender ─────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const scriptJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// data-rh="true" is react-helmet-async's marker: when the SPA boots, Helmet takes ownership
// of these exact tags and swaps them for its own identical ones, so no duplicates.
export function headToHtml(h) {
  const tags = [
    `<title data-rh="true">${esc(h.title)}</title>`,
    `<meta data-rh="true" name="description" content="${esc(h.description)}" />`,
    h.robots ? `<meta data-rh="true" name="robots" content="${esc(h.robots)}" />` : '',
    `<link data-rh="true" rel="canonical" href="${esc(h.canonical)}" />`,
    `<meta data-rh="true" property="og:type" content="${esc(h.type)}" />`,
    `<meta data-rh="true" property="og:site_name" content="${esc(SITE.name)}" />`,
    `<meta data-rh="true" property="og:locale" content="en_IN" />`,
    `<meta data-rh="true" property="og:title" content="${esc(h.title)}" />`,
    `<meta data-rh="true" property="og:description" content="${esc(h.description)}" />`,
    `<meta data-rh="true" property="og:url" content="${esc(h.canonical)}" />`,
    `<meta data-rh="true" property="og:image" content="${esc(h.image)}" />`,
    `<meta data-rh="true" property="og:image:alt" content="${esc(h.imageAlt)}" />`,
    h.isDefaultImage ? `<meta data-rh="true" property="og:image:width" content="${SITE.ogImageWidth}" />` : '',
    h.isDefaultImage ? `<meta data-rh="true" property="og:image:height" content="${SITE.ogImageHeight}" />` : '',
    `<meta data-rh="true" name="twitter:card" content="summary_large_image" />`,
    `<meta data-rh="true" name="twitter:title" content="${esc(h.title)}" />`,
    `<meta data-rh="true" name="twitter:description" content="${esc(h.description)}" />`,
    `<meta data-rh="true" name="twitter:image" content="${esc(h.image)}" />`,
    h.preload ? `<link rel="preload" as="image" href="${esc(h.preload)}" fetchpriority="high" />` : '',
    ...h.jsonLd.map((o) => `<script data-rh="true" type="application/ld+json">${scriptJson(o)}</script>`),
  ];
  return tags.filter(Boolean).join('\n    ');
}

export { PRICE_MAX, CITY_LINE, DELIVERY_SUMMARY, categoryPages, giftPages, blogPosts, products };
