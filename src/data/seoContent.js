// Content for the crawlable landing pages: category pages (/category/:slug), occasion and
// budget pages (/gifts/:slug) and blog guides (/blog/:slug). Product facts (prices, making
// time, what's included) are always pulled from products.js at render time, never retyped
// here, so a price change in one place updates every page.
//
// Plain ES module (no JSX/browser APIs) so scripts/prerender.mjs can import it in Node.
import { products } from './products.js';
import { SITE, rupee, priceOf, priceText, daysText, PRICE_RANGE } from './site.js';
import { localBlogPosts } from './blogLocal.js';

// The catalogue a page's product list is resolved from.
// productsForPage() takes it as an argument so the build can pass the merged
// static + Firestore list; the static catalogue is the default.

export function listStats(list) {
  if (!list || !list.length) {
    return { n: 0, min: 0, max: 0, range: rupee(0), days: '3–7' };
  }
  const lows = list.map((p) => priceOf(p).low);
  const highs = list.map((p) => priceOf(p).high);
  const days = list.map((p) => String(p.deliveryDays || '3-5').split('-').map(Number)).flat().filter((n) => !Number.isNaN(n));
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  return {
    n: list.length,
    min,
    max,
    range: min === max ? rupee(min) : `${rupee(min)}–${rupee(max)}`,
    days: days.length ? `${Math.min(...days)}–${Math.max(...days)}` : '3–7',
  };
}

// ─────────────────────────── Category pages ───────────────────────────
// `match` picks products; `answer` is the 40–60 word direct answer AI engines quote.
export const categoryPages = [
  {
    slug: 'bouquets',
    name: 'Bouquets',
    h1: 'Handmade Chocolate & Pipe Cleaner Flower Bouquets',
    metaTitle: "Handmade Chocolate & Flower Bouquets | Subwikha's Hub",
    metaDescription:
      'Order a handmade chocolate bouquet or a pipe cleaner flower bouquet online. Made to order in Coimbatore, customizable, delivered across India from ₹179.',
    match: (p) => p.category === 'bouquets',
    intro: 'Two kinds of bouquet: a fresh chocolate bouquet that arrives with roses and chocolates you choose, or a handmade pipe cleaner flower bouquet that keeps its shape for years. Both are made to order in Coimbatore.',
    answer: (s) =>
      `A bouquet from ${SITE.name} costs ${s.range}: a pipe cleaner flower bouquet is ${rupee(179)}, and a chocolate bouquet runs from ${rupee(299)} (small) to ${rupee(699)} (large) with the chocolates you choose inside. Both take 3–5 business days to make in ${SITE.city}.`,
    details: [
      { h: 'Sizes and customization', items: [
        'Chocolate bouquet: Small (from ₹299), Medium (₹499) or Large (₹699) - you choose the chocolates and add a personalized message card.',
        'Pipe cleaner flower bouquet: choose the flower colour, bouquet size (Small, Medium or Large) and wrapping style.',
      ] },
      { h: 'Materials', items: [
        'Chocolate bouquet: red roses, white flowers and baby\'s breath with chocolates of your choice, wrapped in premium black & gold paper with a red ribbon bow.',
        'Pipe cleaner bouquet: a handcrafted pipe cleaner flower with layered petals, green leaves and stem, wrapped in premium paper with a satin ribbon - it never wilts.',
      ] },
      { h: 'Delivery', items: [
        'Both bouquets take 3–5 business days to make, then courier delivery of about 3–4 days across India.',
      ] },
    ],
    faqs: [
      { q: 'How much does a chocolate bouquet cost?', a: `A chocolate bouquet from ${SITE.name} starts at ${rupee(299)} for a small bouquet, ${rupee(499)} for medium and ${rupee(699)} for large. The exact price depends on size and the chocolates you choose.` },
      { q: 'Can I choose the chocolates in my bouquet?', a: `Yes. Chocolates are chosen by you - share your preference with your order or by Instagram DM to ${SITE.instagramHandle}.` },
      { q: 'What is a good bouquet that lasts a long time?', a: `The pipe cleaner flower bouquet (${rupee(179)}) is handcrafted, never wilts and needs no watering, so it works as a lasting keepsake.` },
      { q: 'How far in advance should I order a bouquet?', a: 'Both bouquets take 3–5 business days to make, then 3–4 days courier delivery. Order 7–10 days before the occasion to leave room for delivery.' },
    ],
  },
  {
    slug: 'photo-frames',
    name: 'Photo Frames',
    h1: 'Personalized Photo Frames Online - Custom Sizes & Designs',
    metaTitle: "Personalized Photo Frames Online India | Subwikha's Hub",
    metaDescription: 'Custom photo frames in 4×4, A5 and A4 sizes with your photos, names and message. Wedding, anniversary and birthday frames made in Coimbatore from ₹179.',
    match: (p) => p.category === 'frames',
    intro: 'Every frame here is designed around the photos you send, not a fixed template. After you order, send your photos, names and message on Instagram — we show you a layout draft and only print once you say yes.',
    answer: (s) =>
      `A personalized photo frame from ${SITE.name} costs ${s.range}: a 4×4 frame is ${rupee(179)}, the A5 Custom Photo Frame is ${rupee(399)}, and the A4 birthday and wedding frames are ${rupee(499)}. Every frame is designed around the photos you send, which is why they take 5–7 business days to make before they are couriered anywhere in ${SITE.countryName}.`,
    details: [
      { h: 'Sizes and options', items: [
        'Custom 4×4 Frame (₹179): compact white frame with a custom printed design, quote or photo.',
        'Custom Photo Frame, A5 (₹399): up to 3 Polaroid-style photos, calligraphy name, personal quote and a Spotify scan code of your song.',
        'Custom A4 Birthday Frame (₹499): birthday calendar with the date highlighted, a collage of up to 6 photos and a custom message, in a dark or pastel theme.',
        'A4 Wedding & Couple Frame (₹499): couple cutout photo on a vintage black & white memory collage with your names printed.',
      ] },
      { h: 'How customization works', items: [
        'Order the frame you want, then send your photos, names, dates and message. Every frame is designed for that order - no two are identical.',
      ] },
      { h: 'Delivery', items: [
        '4×4 frames take 3–5 business days; A5 and A4 designed frames take 5–7 business days, then about 3–4 days courier delivery.',
      ] },
    ],
    faqs: [
      { q: 'What photo frame sizes do you make?', a: 'Custom photo frames are available in 4×4 inch, A5 and A4 sizes, depending on the design you choose.' },
      { q: 'How many photos can I add to a frame?', a: 'The A5 Custom Photo Frame holds up to 3 Polaroid-style photos, and the A4 Birthday Frame supports a collage of up to 6 photos.' },
      { q: 'Which frame is best for an anniversary?', a: 'The A5 Custom Photo Frame (₹399) and the A4 Wedding & Couple Frame (₹499) are the most popular couple gifts.' },
      { q: 'How long does a custom photo frame take to make?', a: 'The 4×4 frame takes 3–5 business days; the A5 and A4 designed frames take 5–7 business days, plus about 3–4 days courier delivery.' },
      { q: 'Can I see a layout preview before the frame is printed?', a: `Yes — after ordering, send your photos to ${SITE.instagramHandle} on Instagram and we confirm the design with a draft before printing anything.` },
    ],
  },
  {
    slug: 'resin-art',
    name: 'Resin Art',
    h1: 'Handmade Resin Art Gifts - Keychains, Coasters & Photo Keepsakes',
    metaTitle: "Handmade Resin Art & Photo Gifts India | Subwikha's Hub",
    metaDescription:
      'Handmade resin art gifts made in Coimbatore: resin photo keychains, pressed-flower heart and globe keychains, and custom resin photo coasters from ₹99.',
    match: (p) => ['resin', 'photo', 'coasters'].includes(p.category),
    intro: 'Each resin piece is hand-cast in a mould, cured, and finished by hand — which is why no two look quite identical. Photo pieces carry your own photograph set permanently inside the resin.',
    answer: (s) =>
      `Resin art gifts from ${SITE.name} cost ${s.range}: the letter, heart and globe keychains are ${rupee(99)}, the resin photo keychain is ${rupee(149)} and the custom resin photo coaster is ${rupee(259)}. Pieces without a photo take 3–5 business days; pieces carrying your own photo take 5–7, because the print has to be made and the resin has to cure.`,
    details: [
      { h: 'What we make in resin', items: [
        'Resin Letter Keychain (₹99): a personalised resin charm with your initial.',
        'Resin Heart Keychain (₹99): heart-shaped charm with real pressed flowers and golden leaf accents.',
        'Resin Globe Keychain (₹99): dome-shaped charm with a real pressed flower in an amber-tinted globe.',
        'Resin Photo Keychain (₹149): your photo cast inside a clear round resin charm (about 4cm) on a silver keyring.',
        'Custom Resin Photo Coaster (₹259): circular coaster (about 10–12cm) with your photo, gold and silver foil flakes and engraved name or date, on a mini wooden easel.',
      ] },
      { h: 'Making time', items: [
        'Non-photo resin keychains take 3–5 business days. Photo pieces take 5–7 business days because the photo is printed and the resin needs time to cure. Small differences between pieces are normal in hand-cast resin.',
      ] },
    ],
    faqs: [
      { q: 'How long does resin art take to make?', a: 'Resin keychains take 3–5 business days; resin photo keychains and photo coasters take 5–7 business days, plus delivery.' },
      { q: 'Can I put my own photo in resin?', a: 'Yes — the Resin Photo Keychain and Custom Resin Photo Coaster are both made with your own photo set inside clear resin.' },
      { q: 'Are resin pieces identical?', a: 'No. Each resin piece is handmade, so small variations in pressed flowers, foil and finish make every piece unique.' },
      { q: 'What is the most affordable handmade resin gift?', a: `The Resin Letter, Heart and Globe Keychains are each ${rupee(99)} — the entry point for handmade resin art gifts.` },
    ],
  },
  {
    slug: 'keychains',
    name: 'Keychains',
    h1: 'Custom & Handmade Keychains Online - From ₹49',
    metaTitle: "Handmade & Custom Keychains Online | Subwikha's Hub",
    metaDescription: 'Shop handmade and custom keychains: resin photo keychains, letter and flower keychains, pipe cleaner roses and bell keychains from ₹49, delivered across India.',
    match: (p) => ['metal', 'resin', 'photo', 'pipe'].includes(p.category),
    intro: 'From ₹49 pipe cleaner flowers to ₹149 photo keychains, every keychain here is small enough to send with a card and personal enough to keep. The resin keychains come in a gift box.',
    answer: (s) =>
      `Keychains at ${SITE.name} cost ${s.range}. The pipe cleaner flower, pink daisy and red rose keychains are ${rupee(49)}, the resin letter, heart and globe keychains and the evil eye bell keychain are ${rupee(99)}, and the resin photo keychain - the one that carries your own picture - is ${rupee(149)}. Ready in ${s.days} business days, depending on the piece.`,
    details: [
      { h: 'Keychain types', items: [
        'Pipe cleaner keychains (₹49): flower, pink daisy and red rose designs in fabric pots.',
        'Resin keychains (₹99): letter, heart and globe charms.',
        'Resin Photo Keychain (₹149): your own photo cast in clear resin.',
        'Evil Eye Bell Keychain (₹99): antique-finish metal bell with an engraved phoenix, available in Gold, Silver and Bronze.',
      ] },
    ],
    faqs: [
      { q: 'What is the cheapest keychain?', a: 'The pipe cleaner flower, pink daisy and red rose keychains are the most affordable at ₹49 each.' },
      { q: 'Which keychain can hold my photo?', a: 'The Resin Photo Keychain (₹149) is cast with your own photo inside a clear resin circle.' },
      { q: 'Which keychains are customizable?', a: `The Resin Letter Keychain (${rupee(99)}) takes any initial, the Resin Photo Keychain (${rupee(149)}) carries your own photo, and the Pipe Cleaner Flower Keychain (${rupee(49)}) is available in Pink Daisy, Orange Bloom and Red Rose.` },
      { q: 'What is a good keychain gift under ₹100?', a: `The Pipe Cleaner Flower, Pink Daisy and Red Rose Keychains are each ${rupee(49)}, and the Resin Letter, Heart and Globe Keychains and the Evil Eye Bell Keychain are each ${rupee(99)}.` },
    ],
  },
  {
    slug: 'night-lights',
    name: 'Night Lights',
    h1: 'Night Lights & Colour-Changing Lamps - Handmade Gifts Online',
    metaTitle: "USB Night Lights & Panda Lamps Online India | Subwikha's Hub",
    metaDescription:
      'Cute silicone animal night lights (panda, bear, unicorn) and a 7-colour panda lamp, USB rechargeable and gift-ready. Order from ₹129, delivered across India.',
    match: (p) => p.category === 'lighting',
    intro: 'USB rechargeable and gift-ready, these soft silicone lamps make a thoughtful present without needing a battery change. The small animal light glows in warm white; the large panda lamp cycles through seven colours at the touch of a button.',
    answer: (s) =>
      `Night lights from ${SITE.name} cost ${s.range}: the Cute Animal Night Light in panda, bear or unicorn is ${rupee(129)}, and the large Panda Colour-Changing Lamp, which glows in seven colours, is ${rupee(399)}. Both are USB rechargeable, ready in ${s.days} business days, and they travel better than a bouquet of flowers simply because they cannot wilt.`,
    details: [
      { h: 'Options', items: [
        'Cute Animal Night Light (₹129): soft silicone light with a warm white glow, in Panda, Bear or Unicorn designs.',
        'Panda Colour-Changing Lamp (₹399): large silicone panda in a knit scarf that cycles through white, red, green, blue, yellow, pink and purple.',
      ] },
    ],
    faqs: [
      { q: 'Are the night lights rechargeable?', a: 'Yes, both night lights are USB rechargeable with a standard micro-USB cable — no batteries to replace.' },
      { q: 'What colours does the panda lamp show?', a: 'The Panda Colour-Changing Lamp cycles through 7 colours: white, red, green, blue, yellow, pink and purple.' },
      { q: 'Which night light is the best birthday gift for a child?', a: `The Cute Animal Night Light (${rupee(129)}) in panda, bear or unicorn is a popular birthday gift for children: it is soft silicone, squeeze-activated and USB rechargeable.` },
      { q: 'What is a good desk or bedside gift under ₹400?', a: `The Cute Animal Night Light (${rupee(129)}) for a warm bedside glow, or the Panda Colour-Changing Lamp (${rupee(399)}) for a larger lamp that cycles through seven colours.` },
    ],
  },
  {
    slug: 'pipe-cleaner-flowers',
    name: 'Pipe Cleaner Flowers',
    h1: 'Handmade Pipe Cleaner Flowers - Bouquets, Pots & Keychains',
    metaTitle: "Handmade Pipe Cleaner Flowers India | Subwikha's Hub",
    metaDescription:
      "Handmade pipe cleaner flowers that never wilt: bouquets, a sunflower pot and flower keychains made to order in Coimbatore. From ₹49, delivered across India.",
    match: (p) => p.category === 'pipe' || p.category === 'pots' || p.slug === 'pipe-cleaner-flower-bouquet',
    answer: (s) =>
      `Pipe cleaner flowers from ${SITE.name} cost ${s.range}: the flower, pink daisy and red rose keychains are ${rupee(49)}, the sunflower pot is ${rupee(129)} and the full bouquet is ${rupee(179)}. They are made from pipe cleaners, so they never wilt and never need watering - which is usually the reason people choose them over cut flowers. Ready in ${s.days} business days.`,
    details: [
      { h: 'What is available', items: [
        'Pipe Cleaner Flower Bouquet (₹179): full-bloom flower with layered petals, wrapped in paper with a satin ribbon; choose colour and size.',
        'Pipe Cleaner Sunflower Pot (₹129): yellow sunflower with a maroon centre in a maroon fabric pot.',
        'Flower, Pink Daisy and Red Rose Keychains (₹49 each).',
      ] },
    ],
    faqs: [
      { q: 'Do pipe cleaner flowers wilt?', a: 'No. They are made entirely from pipe cleaners, so they stay fresh-looking, need no watering and last as a keepsake.' },
    ],
  },
  {
    // Every gift we make can be personalised, so this page is the honest home
    // for the "personalized gifts" search intent: the pieces that take a
    // name, a photo, a message or a date.
    slug: 'personalized',
    name: 'Personalized Gifts',
    h1: 'Personalized Gifts Online - Custom Photo & Name Keepsakes',
    metaTitle: "Personalized Gifts Online India | Subwikha's Hub",
    metaDescription:
      'Personalized gifts made to order in Coimbatore: photo frames, resin keepsakes and chocolate bouquets with your name, photo or message. Delivered across India.',
    match: (p) => p.customizable,
    answer: (s) =>
      `Every gift at ${SITE.name} can carry a name, a photo, a message or a date. Personalized gifts start at ${rupee(s.min)} and go up to ${rupee(s.max)}, and take ${s.days} business days to make. After you order, send us your photo and your words on Instagram - we confirm the design with you before we start.`,
    details: [
      { h: 'What can be personalized', items: [
        'Photo frames (₹179–₹499): your photograph printed and designed - a Polaroid collage, a couple cutout, a birthday calendar, a quote and a Spotify code.',
        'Resin keepsakes (₹149–₹259): your photo cast in clear resin as a keychain, or poured over a coaster and engraved with a date.',
        'Chocolate bouquets (₹299–₹699): your message written on a card and tucked inside the wrapping.',
        'Keychains (₹99–₹149): a letter, a heart or a photograph of your choice.',
      ] },
      { h: 'How personalization works', items: [
        'Order and pay on the website.',
        'Send us your photo, names, dates and message on Instagram - it is the fastest way for us to see exactly what you want.',
        'We reply with a draft of the design and only start making it once you have said yes.',
        'Your gift is made by hand, wrapped and dispatched.',
      ] },
    ],
    faqs: [
      { q: 'How do I send my photo for a personalized gift?', a: 'After you order, send the photo, names and message on Instagram. We confirm the design with you before we begin, so you can change anything at that point.' },
      { q: 'How long does a personalized gift take?', a: 'Personalized photo pieces take 5–7 business days to make, plus 3–4 days of courier delivery, because the photograph has to be printed and, for resin, has to cure.' },
      { q: 'Can I get a preview before it is made?', a: 'Yes - we send a draft of the design on Instagram before making anything, and we only start once you have approved it.' },
    ],
  },
  {
    slug: 'photo-gifts',
    name: 'Photo Gifts',
    h1: 'Personalized Photo Gifts - Frames, Keychains & Resin Coasters',
    metaTitle: "Personalized Photo Gifts Online India | Subwikha's Hub",
    metaDescription:
      'Turn your photo into a handmade gift: custom Polaroid and A4 photo frames, resin photo keychains and photo coasters made to order from ₹149.',
    match: (p) => ['frames', 'photo', 'coasters', 'magnets'].includes(p.category),
    answer: (s) =>
      `Photo gifts at ${SITE.name} cost ${s.range} and turn your own photographs into everyday keepsakes. Choose a Resin Photo Keychain (${rupee(149)}), a 4×4 desk frame (${rupee(179)}), a Custom Resin Photo Coaster (${rupee(259)}), an A5 Polaroid frame (${rupee(399)}) or an A4 collage frame (${rupee(499)}). Made to order in ${SITE.city}.`,
    details: [
      { h: 'Ways to gift a photograph', items: [
        'For a wall or shelf: A5 Custom Photo Frame (₹399) with Polaroids and a Spotify code, or A4 Birthday and Wedding frames (₹499).',
        'For a desk or coffee table: Custom 4×4 Frame (₹179), Personalized 4×4 Photo Frame (₹199) or Custom Resin Photo Coaster on a wooden easel (₹259).',
        'To carry every day: Resin Photo Keychain (₹149) cast with your photograph inside clear resin.',
      ] },
      { h: 'Photo tips for the sharpest print', items: [
        'Send the original image file rather than a compressed screenshot, taken in natural daylight with clear faces.',
        'We crop and arrange the layout around your photo and send a draft on Instagram before printing or pouring resin.',
      ] },
    ],
    faqs: [
      { q: 'Which photo gift is most affordable?', a: `The Resin Photo Keychain (${rupee(149)}) and Custom 4×4 Frame (${rupee(179)}) are the lowest-priced in-stock photo gifts.` },
      { q: 'How long do custom photo gifts take to make?', a: '4×4 frames take 3–5 business days, while A5/A4 frames, resin photo keychains and resin photo coasters take 5–7 business days plus courier delivery.' },
      { q: 'Can I preview my photo layout before you make it?', a: `Yes - after ordering, send your photo to ${SITE.instagramHandle} on Instagram and we confirm the draft with you before printing or casting.` },
    ],
  },
];

// ─────────────────── Occasion, recipient and budget pages ───────────────────
// Occasion pages use the `occasion` tags already in products.js. The "for him / for her"
// picks are editorial (products.js has no recipient tags) - TODO(owner): review the slug
// lists below and swap any item you would not recommend for that recipient.
const FOR_HER = ['pipe-cleaner-flower-bouquet', 'chocolate-bouquet', 'resin-heart-keychain', 'red-rose-keychain', 'pink-daisy-keychain', 'panda-colour-changing-lamp', 'pipe-cleaner-sunflower-pot', 'custom-photo-frame'];
const FOR_HIM = ['evil-eye-bell-keychain', 'resin-photo-keychain', 'custom-photo-frame', 'custom-a4-birthday-frame', 'custom-resin-photo-coaster', 'resin-letter-keychain'];

export const giftPages = [
  {
    slug: 'birthday',
    name: 'Birthday Gifts',
    h1: 'Birthday Gifts - Handmade & Customized Keepsakes',
    metaTitle: "Handmade Birthday Gifts Online India | Subwikha's Hub",
    metaDescription:
      'Personalized birthday gifts made to order: birthday photo frames, chocolate bouquets, resin keychains and night lights. From ₹49, delivered across India.',
    match: (p) => p.occasion?.includes('Birthday'),
    answer: (s) =>
      `${s.n} handmade birthday gifts are available at ${SITE.name}, priced ${s.range}. The Custom A4 Birthday Frame (${rupee(499)}) is the one built around a date, a Chocolate Bouquet (from ${rupee(299)}) arrives with roses and something to eat, and the resin keychains (from ${rupee(99)}) are ready fastest. Every one is made to order in ${SITE.city} and delivered across ${SITE.countryName}.`,
    intro: 'A birthday gift works best when it is about the day itself: a frame with the date marked, a bouquet with their favourite chocolates in it, or a small keychain that turns up with something else they already love.',
    details: [
      { h: 'Birthday gifts by budget', items: [
        `Under ${rupee(200)}: Resin Letter or Heart Keychain (${rupee(99)}), Evil Eye Bell Keychain (${rupee(99)}), Cute Animal Night Light (${rupee(129)}), Resin Photo Keychain (${rupee(149)}), Pipe Cleaner Flower Bouquet (${rupee(179)}).`,
        `Under ${rupee(500)}: Custom Resin Photo Coaster (${rupee(259)}), Panda Colour-Changing Lamp (${rupee(399)}), Custom Photo Frame with Spotify code (${rupee(399)}), Custom A4 Birthday Frame (${rupee(499)}).`,
        `Big bouquet: Medium Chocolate Bouquet (${rupee(499)}), Large Chocolate Bouquet (${rupee(699)}) — the grandest gift for a milestone birthday.`,
      ] },
      { h: 'Making time by gift type', items: [
        '2–4 business days: pipe cleaner keychains, evil eye bell keychain, cute animal night light, panda lamp.',
        '3–5 business days: resin letter, heart and globe keychains, pipe cleaner bouquet, 4×4 frame.',
        '5–7 business days: resin photo keychain, photo coasters, all A4/A5 photo frames — order 10–14 days ahead for a photo gift on a specific date.',
      ] },
    ],
    faqs: [
      { q: 'What is the most popular personalized birthday gift?', a: `The Custom A4 Birthday Frame (${rupee(499)}) with a highlighted calendar date, up to six photos and a birthday message is our most requested birthday frame, alongside Chocolate Bouquets from ${rupee(299)}.` },
      { q: 'How early should I order a birthday gift?', a: 'Order 7–10 days ahead for keychains, night lights and bouquets (3–5 business days making time), and 10–14 days ahead for photo frames and resin photo gifts (5–7 business days).' },
      { q: 'What is a good personalized birthday gift under ₹200?', a: `The Resin Photo Keychain (${rupee(149)}) with their photo set in clear resin, or the Pipe Cleaner Flower Bouquet (${rupee(179)}) that never wilts, are both under ${rupee(200)} and feel genuinely personal.` },
      { q: 'Can I add a birthday message to any gift?', a: 'Yes — a personalized message card is included with every order. Bouquets include a hand-written card; for frames, the message is printed inside the design.' },
    ],
  },
  {
    slug: 'anniversary',
    name: 'Anniversary Gifts',
    h1: 'Anniversary Gifts - Personalized Keepsakes for Couples',
    metaTitle: "Anniversary Gifts for Couples India | Subwikha's Hub",
    metaDescription:
      'Personalized anniversary gifts: couple photo frames, chocolate bouquets, resin photo keychains and rose keychains, made to order and delivered across India.',
    match: (p) => p.occasion?.includes('Anniversary'),
    answer: (s) =>
      `${SITE.name} has ${s.n} handmade anniversary gifts priced ${s.range}. The A4 Wedding & Couple Frame (${rupee(499)}) and the Custom Photo Frame (${rupee(399)}) are built around photographs of the two of you; a Chocolate Bouquet (from ${rupee(299)}) is the one to send when you want it to arrive on the day. The photo pieces take 5–7 business days to make.`,
    intro: 'Anniversary gifts tend to be remembered for what is inside them - a photo, a date, a song - rather than for the object itself. Most of the pieces here are personalized for the two of you, which is why they need a few extra days.',
    details: [
      { h: 'Anniversary gifts by type', items: [
        `Photo keepsakes: Custom Photo Frame (${rupee(399)}) with up to 3 Polaroids, calligraphy name, quote and Spotify code; A4 Wedding & Couple Frame (${rupee(499)}) with couple cutout on a vintage black and white collage.`,
        `Carry it daily: Resin Photo Keychain (${rupee(149)}) with your photograph set in clear resin on a silver keyring.`,
        `For the coffee table: Custom Resin Photo Coaster (${rupee(259)}) with gold and silver foil and your anniversary date engraved.`,
        `Bouquet: Chocolate Bouquet from ${rupee(299)} (small), ${rupee(499)} (medium) or ${rupee(699)} (large) with a personalized message card.`,
      ] },
    ],
    faqs: [
      { q: 'What is a good handmade anniversary gift under ₹500?', a: `The A5 Custom Photo Frame (${rupee(399)}) with Polaroid photos and a Spotify song code, the Custom Resin Photo Coaster (${rupee(259)}) engraved with your anniversary date, and the Resin Photo Keychain (${rupee(149)}) are all under ${rupee(500)}.` },
      { q: 'Can I pair a bouquet and a photo frame as one anniversary gift?', a: 'Yes — use the Build a Hamper page to combine 2 to 4 gifts and get an automatic 10% discount on the bundle.' },
      { q: 'Which anniversary gift includes a Spotify song code?', a: `The A5 Custom Photo Frame (${rupee(399)}) includes a scannable Spotify code for one song, alongside up to three Polaroid photos, a calligraphy name and a personal quote.` },
      { q: 'How long before our anniversary should I order?', a: 'Photo frames and resin photo pieces take 5–7 business days to make, plus 3–4 days for courier delivery. Order at least 10–14 days before the anniversary to arrive on time.' },
    ],
  },
  {
    slug: 'valentines-day',
    name: "Valentine's Day Gifts",
    h1: "Valentine's Day Gifts - Romantic Bouquets & Photo Keepsakes",
    metaTitle: "Handmade Valentine's Day Gifts India | Subwikha's Hub",
    metaDescription:
      "Romantic handmade Valentine's Day gifts: chocolate bouquets, forever pipe cleaner roses, pressed-flower resin hearts and photo frames from ₹49.",
    match: (p) => p.occasion?.includes("Valentine's Day"),
    answer: (s) =>
      `${s.n} romantic handmade gifts for Valentine's Day are available at ${SITE.name}, priced ${s.range}. Choose a Chocolate Bouquet from ${rupee(299)}, a lasting Pipe Cleaner Flower Bouquet (${rupee(179)}), a Resin Heart Keychain with pressed flowers (${rupee(99)}) or a Red Rose Keychain (${rupee(49)}). Made to order in ${SITE.city}.`,
    intro: "Valentine's Day gifts do not need to be expensive to feel personal. A handmade rose that never wilts, a bouquet packed with their favourite chocolates, or a Spotify-code Polaroid frame built around your song says more than anything off a supermarket shelf.",
    faqs: [
      { q: "What is a lasting alternative to fresh Valentine's roses?", a: `Our Pipe Cleaner Flower Bouquet (${rupee(179)}) and Red Rose Keychain (${rupee(49)}) are handcrafted with layered petals that never wilt or need water.` },
      { q: "Can you hide my name if it is a Valentine's surprise?", a: 'Yes - at checkout, choose "This is a gift" to add a custom message card and optionally hide your sender name on the packing slip.' },
    ],
  },
  {
    slug: 'wedding',
    name: 'Wedding Gifts',
    h1: 'Wedding Gifts - Personalized Couple Frames & Handmade Bouquets',
    metaTitle: "Handmade Wedding & Couple Gifts India | Subwikha's Hub",
    metaDescription:
      'Personalized wedding gifts for couples in India: A4 couple collage frames, custom bouquets and resin photo keepsakes made to order from ₹199.',
    match: (p) =>
      p.occasion?.includes('Wedding')
      || (p.occasion?.includes('Anniversary') && ['frames', 'bouquets', 'coasters'].includes(p.category)),
    answer: (s) =>
      `${s.n} handmade wedding and couple gifts are available at ${SITE.name}, priced ${s.range}. The A4 Wedding & Couple Frame (${rupee(499)}) pairs a colour cutout photo of the couple with a vintage black-and-white collage and both printed names, while handmade bouquets and engraved photo coasters make lasting reception keepsakes.`,
    intro: 'A wedding gift stands out when it belongs exclusively to the couple. Instead of generic boxed tableware, a framed wedding portrait with both names, an engraved resin photo coaster or a handmade bouquet stays memorable.',
    faqs: [
      { q: 'Which frame is best as a wedding gift for a couple?', a: `The A4 Wedding & Couple Frame (${rupee(499)}) is made specifically for weddings, combining a main couple portrait with a vintage collage and both names printed.` },
      { q: 'Can you deliver a wedding gift directly to the couple?', a: 'Yes - enter the recipient address at checkout, and delivery is calculated by PIN code across Coimbatore, Tamil Nadu and India.' },
    ],
  },
  {
    slug: 'for-couples',
    name: 'Gifts for Couples',
    h1: 'Gifts for Couples - Photo Keepsakes, Bouquets & Room Decor',
    metaTitle: "Handmade Gifts for Couples Online | Subwikha's Hub",
    metaDescription: "Handmade gifts for couples: couple photo frames, resin photo keychains, custom coasters, chocolate bouquets and panda lamps for two.",
    slugs: [
      'a4-wedding-couple-frame',
      'custom-photo-frame',
      'custom-resin-photo-coaster',
      'resin-photo-keychain',
      'resin-letter-keychain',
      'custom-4x4-frame',
      'chocolate-bouquet',
      'panda-colour-changing-lamp',
      'pipe-cleaner-sunflower-pot',
    ],
    answer: (s) =>
      `${s.n} handmade gifts for couples are available at ${SITE.name}, priced ${s.range}. They cover anniversaries, weddings and Valentine's Day, and they range from the ${rupee(49)} red rose keychain to the ${rupee(499)} couple frame. What they have in common is that each one holds something only the two of you recognise - a photograph, a date, a song.`,
    intro: 'For two people, the best gifts are shared ones: a framed photo, a pair of keychains, or a bouquet you open together. Buying two of the same small gift often lands better than buying one large one.',
    faqs: [
      { q: 'Can I order matching keychains for a couple?', a: `Yes - ordering two Resin Photo Keychains (${rupee(149)} each) or two Resin Letter Keychains (${rupee(99)} each) with your initials is a popular couple pairing.` },
      { q: 'Which couple gift includes a song?', a: `The A5 Custom Photo Frame (${rupee(399)}) includes a scannable Spotify code for your chosen song alongside up to three Polaroid photos and a quote.` },
    ],
  },
  {
    slug: 'for-him',
    name: 'Gifts for Him',
    h1: 'Gifts for Him - Handmade & Personalized Picks',
    metaTitle: "Handmade & Custom Gifts for Him | Subwikha's Hub",
    metaDescription: 'Thoughtful handmade gifts for him: evil eye bell keychain, resin photo keychain, photo and birthday frames and photo coasters from ₹99, delivered across India.',
    slugs: FOR_HIM,
    answer: (s) =>
      `${s.n} handmade gift picks for him are available at ${SITE.name}, priced ${s.range}. The Evil Eye Bell Keychain (${rupee(99)}) is the practical end of the list, the Resin Photo Keychain (${rupee(149)}) is the one that travels with him every day, and the personalized photo frames (${rupee(399)}–${rupee(499)}) are the ones that end up on a wall.`,
    intro: 'Useful or sentimental beats generic: a keychain he carries daily, or a frame that puts a shared memory on his desk rather than in a cupboard.',
    faqs: [
      { q: 'What is a practical personalized gift for a boyfriend or husband?', a: `The Resin Photo Keychain (${rupee(149)}), Evil Eye Bell Keychain (${rupee(99)}) and Custom Resin Photo Coaster (${rupee(259)}) with an engraved date are easy everyday keepsakes.` },
      { q: 'Can I customize a birthday frame for him in a dark theme?', a: `Yes - the Custom A4 Birthday Frame (${rupee(499)}) is available in a dark black-background theme as well as pastel.` },
    ],
  },
  {
    slug: 'for-her',
    name: 'Gifts for Her',
    h1: 'Gifts for Her - Bouquets, Keepsakes & Cute Lamps',
    metaTitle: "Handmade Gifts for Her Online | Subwikha's Hub",
    metaDescription: 'Handmade gifts for her: chocolate and pipe cleaner bouquets, resin heart and rose keychains, a panda lamp and a photo frame from ₹49, delivered across India.',
    slugs: FOR_HER,
    answer: (s) =>
      `${s.n} handmade gift picks for her are available at ${SITE.name}, priced ${s.range}. A Chocolate Bouquet (from ${rupee(299)}) if she likes flowers, the Pipe Cleaner Flower Bouquet (${rupee(179)}) if she would rather it did not wilt, the Resin Heart Keychain (${rupee(99)}) if she likes small things, and the Panda Colour-Changing Lamp (${rupee(399)}).`,
    intro: 'Flowers that never wilt, a bouquet with chocolates inside, or a small resin heart with real pressed flowers in it - gifts that are personal without being expensive.',
    faqs: [
      { q: 'What are the best gifts for a girlfriend or wife under ₹500?', a: `A Chocolate Bouquet (from ${rupee(299)}), the A5 Custom Photo Frame (${rupee(399)}), the Panda Colour-Changing Lamp (${rupee(399)}) and the Pipe Cleaner Flower Bouquet (${rupee(179)}) all sit under ${rupee(500)}.` },
      { q: 'Can I choose the chocolates and flower colour for her bouquet?', a: 'Yes - you can note your chocolate preference or pipe cleaner flower colour at checkout or share it with us on Instagram after ordering.' },
    ],
  },
  {
    slug: 'for-friends',
    name: 'Friendship Gifts',
    h1: 'Friendship Gifts - Cute Keychains, Pots & Keepsakes',
    metaTitle: "Handmade Friendship Gifts Online India | Subwikha's Hub",
    metaDescription:
      'Thoughtful friendship gifts under ₹500: resin photo keychains, pipe cleaner sunflower pots, daisy keychains and custom frames delivered across India.',
    match: (p) => p.occasion?.includes('Friendship Day'),
    answer: (s) =>
      `${s.n} handmade friendship gifts are available at ${SITE.name}, priced ${s.range}. Pick a ${rupee(49)} Pipe Cleaner Flower or Pink Daisy Keychain, a ${rupee(99)} Resin Letter Keychain, a ${rupee(129)} Pipe Cleaner Sunflower Pot for their desk, or a ${rupee(149)} Resin Photo Keychain carrying your favourite snapshot together.`,
    intro: 'Good gifts for friends are playful, easy to keep on a desk or backpack, and personal without feeling overdone. From ₹49 handmade daisy keychains to matching photo charms, every piece is crafted to order.',
    faqs: [
      { q: 'What are the best friendship gifts under ₹200?', a: `Pipe cleaner flower and daisy keychains (${rupee(49)}), Resin Letter Keychains (${rupee(99)}), the Pipe Cleaner Sunflower Pot (${rupee(129)}) and the Resin Photo Keychain (${rupee(149)}) are all under ${rupee(200)}.` },
      { q: 'Can I order matching gifts for a group of friends?', a: 'Yes - you can order multiple quantities in one cart or combine 2 to 4 gifts in our Hamper Builder for 10% off.' },
    ],
  },
  {
    slug: 'housewarming',
    name: 'Housewarming Gifts',
    h1: 'Housewarming Gifts - Custom Coasters, Frames & Desk Pots',
    metaTitle: "Handmade Housewarming Gifts in India | Subwikha's Hub",
    metaDescription:
      'Unique handmade housewarming gifts: custom resin photo coasters, 4×4 desk frames, pipe cleaner sunflower pots and cute night lights from ₹129.',
    match: (p) => p.occasion?.includes('Housewarming') || ['lighting', 'pots'].includes(p.category),
    answer: (s) =>
      `${s.n} handmade housewarming and home-decor gifts are available at ${SITE.name}, priced ${s.range}. Highlights include the Custom Resin Photo Coaster on a wooden easel (${rupee(259)}), compact 4×4 custom frames (${rupee(179)}–${rupee(199)}), the Pipe Cleaner Sunflower Pot (${rupee(129)}) and USB-rechargeable bedside night lights (${rupee(129)}–${rupee(399)}).`,
    intro: 'A new home needs small warm details on shelves, bedside tables and coffee tables. These handmade coasters, compact quote frames, everlasting sunflower pots and soft night lamps fit any room without taking up clutter.',
    faqs: [
      { q: 'What is a unique handmade housewarming gift under ₹300?', a: `The Custom Resin Photo Coaster (${rupee(259)}) with a wooden easel and engraved date, or a Custom 4×4 Frame (${rupee(179)}) with a housewarming quote or devotional print.` },
      { q: 'Do the sunflower pots or night lights require maintenance?', a: 'No - the pipe cleaner sunflower pot never needs water, and both animal night lights are USB rechargeable.' },
    ],
  },
  {
    slug: 'under-200',
    name: 'Gifts Under ₹200',
    h1: 'Gifts Under ₹200 - Affordable Handmade & Custom Picks',
    metaTitle: "Handmade Personalized Gifts Under ₹200 | Subwikha's Hub",
    metaDescription:
      'Affordable handmade gifts under ₹200 in India: pipe cleaner roses from ₹49, resin charms ₹99, resin photo keychains ₹149 and 4×4 frames ₹179.',
    match: (p) => priceOf(p).high <= 200,
    answer: (s) =>
      `${s.n} handmade gifts at ${SITE.name} cost ${rupee(200)} or less, ranging ${s.range}. Pipe cleaner flower, daisy and rose keychains start at ${rupee(49)}; resin letter, heart, globe and evil-eye bell keychains are ${rupee(99)}; animal night lights and sunflower pots are ${rupee(129)}; and photo keychains, flower bouquets and 4×4 frames stay under ${rupee(200)}.`,
    intro: 'You do not need a big budget to give something handmade and personal. Whether you are buying return gifts, friendship keepsakes or a small birthday add-on, every item here is crafted to order in Coimbatore for ₹199 or less.',
    faqs: [
      { q: 'Can I get a custom photo gift under ₹200?', a: `Yes - the Resin Photo Keychain (${rupee(149)}), Custom 4×4 Frame (${rupee(179)}) and Personalized 4×4 Photo Frame (${rupee(199)}) all include your own photo under ${rupee(200)}.` },
      { q: 'What is the lowest-priced handmade gift available?', a: `Our Pipe Cleaner Flower Keychain, Pink Daisy Keychain and Red Rose Keychain are each ${rupee(49)} and take 2–4 business days to make.` },
    ],
  },
  {
    slug: 'under-500',
    name: 'Gifts Under ₹500',
    h1: 'Gifts Under ₹500 - Handmade Keepsakes on a Budget',
    metaTitle: "Affordable Handmade Gifts Under ₹500 | Subwikha's Hub",
    metaDescription: 'Handmade gifts under ₹500: keychains from ₹49, resin charms, photo frames, night lights and flower bouquets made in Coimbatore, delivered across India.',
    match: (p) => priceOf(p).high < 500,
    answer: (s) =>
      `${s.n} handmade gifts at ${SITE.name} cost under ${rupee(500)} in every size option, ranging ${s.range}. Pipe cleaner keychains start at ${rupee(49)}, resin keychains are ${rupee(99)}, and photo frames, night lights and bouquets all stay below ${rupee(500)}. Most of them can carry a photo, a name or a message.`,
    intro: 'A small budget does not mean a generic gift. Everything under ₹500 here is still handmade, and several pieces carry a photograph - which is more personal than most of what costs more.',
    details: [
      { h: 'What you can personalize under ₹500', items: [
        `Pipe Cleaner Flower, Pink Daisy and Red Rose Keychains (${rupee(49)}): choose the flower colour at checkout.`,
        `Resin Letter Keychain (${rupee(99)}): choose any letter — a charm with glitter, pressed flowers or a marble swirl.`,
        `Resin Photo Keychain (${rupee(149)}): your photograph set in clear resin on a silver keyring.`,
        `Custom 4×4 Frame (${rupee(179)}): a desk frame with your photo, quote or design printed inside.`,
        `Pipe Cleaner Flower Bouquet (${rupee(179)}): choose the flower colour and bouquet size.`,
        `Custom Resin Photo Coaster (${rupee(259)}): your photo with gold and silver foil, engraved name or date, on a wooden easel.`,
        `Custom Photo Frame (${rupee(399)}): Polaroid photos, calligraphy name, quote and a Spotify scan code.`,
        `Chocolate Bouquet (${rupee(299)}–${rupee(499)} small/medium): roses and chocolates with a personalized message card.`,
      ] },
    ],
    faqs: [
      { q: 'What are the best handmade gifts between ₹200 and ₹500?', a: `Standout picks between ₹200 and ₹500 include the Custom Resin Photo Coaster (${rupee(259)}), A5 Custom Photo Frame (${rupee(399)}), Panda Colour-Changing Lamp (${rupee(399)}), and A4 Birthday or Wedding Frames (${rupee(499)}).` },
      { q: 'Is delivery included in the ₹500 price?', a: `Delivery is calculated by PIN code at checkout — from ${rupee(SITE.deliveryChargeFrom)} in local Coimbatore areas or free if you collect from our studio.` },
      { q: 'Which gifts under ₹500 include a photo?', a: `The Resin Photo Keychain (${rupee(149)}), Custom 4×4 Frame (${rupee(179)}), Custom Resin Photo Coaster (${rupee(259)}) and A5 Custom Photo Frame (${rupee(399)}) all carry your own photograph.` },
    ],
  },
  {
    slug: 'under-1000',
    name: 'Gifts Under ₹1000',
    h1: 'Gifts Under ₹1000 - Premium Handmade Picks',
    metaTitle: "Premium Handmade Gifts Under ₹1000 in India | Subwikha's Hub",
    metaDescription: 'Premium handmade gifts under ₹1000: personalized frames, chocolate bouquets in three sizes and a colour-changing panda lamp, delivered across India.',
    // The upper-mid tier of the catalog. Every item is under ₹1000;
    // this page focuses on the ₹300+ pieces so it isn't a duplicate of the under-₹500 page.
    match: (p) => priceOf(p).high >= 300,
    answer: (s) =>
      `${s.n} premium handmade gifts at ${SITE.name} cost under ${rupee(1000)}, priced ${s.range}. They are the personalized photo, birthday and wedding frames (${rupee(399)}–${rupee(499)}), the Panda Colour-Changing Lamp (${rupee(399)}) and chocolate bouquets in small, medium and large sizes (${rupee(299)}–${rupee(699)}). Made to order in ${SITE.city} and delivered across ${SITE.countryName}.`,
    intro: 'When the occasion calls for something bigger, these are the pieces worth opening in front of someone. Still well under ₹1,000, and still made for one particular person.',
    faqs: [
      { q: 'Can I build a gift hamper under ₹1000?', a: 'Yes - pick 2 to 4 gifts in our Hamper Builder (such as a ₹399 photo frame plus a ₹299 chocolate bouquet or ₹149 resin keychain) and receive an automatic 10% bundle discount.' },
      { q: 'Can I pay in part and pay the rest on delivery?', a: 'Yes - at checkout via Razorpay you can pay 100% upfront, or choose a 25% or 50% advance and pay the remaining balance in cash on delivery.' },
    ],
  },
];

// Resolve a page's product list (live products only, so an out-of-stock item is never
// promoted on a landing page).
/**
 * The products a category or gift landing page shows.
 *
 * `catalogue` is the list to pick from. It defaults to the static catalogue,
 * and the build passes the merged static + Firestore list, so a product an
 * admin created is listed on its category page too - and so the page's
 * ItemList schema lists exactly the products the page shows.
 */
export function productsForPage(page, catalogue = products) {
  const inStock = catalogue.filter((p) => p.inStock !== false);
  const find = (slug) => catalogue.find((p) => p.slug === slug);
  const list = page.slugs ? page.slugs.map(find).filter(Boolean) : inStock.filter(page.match);
  return list.filter((p) => p.inStock !== false);
}

// ─────────────────────────── Blog guides ───────────────────────────
export const BLOG_DATE = '2026-09-24';

const link = (slug) => `/product/${slug}`;

export const blogPosts = [
  {
    slug: 'chocolate-bouquet-vs-flower-bouquet',
    title: 'Chocolate vs Flower Bouquet: Which Gift Is Better?',
    metaTitle: "Chocolate vs Flower Bouquet: Which Wins? | Subwikha's Hub",
    metaDescription: 'Chocolate bouquet or flower bouquet? Compare price, lifespan, customization and best occasions for a chocolate and a pipe cleaner flower bouquet in India.',
    date: BLOG_DATE,
    image: '/images/bouquet-1.webp',
    imageAlt: 'Handmade chocolate bouquet with red roses wrapped in black and gold paper',
    answer:
      `Choose a chocolate bouquet if you want a gift that is part flowers and part treat; choose a pipe cleaner flower bouquet if you want something that never wilts and stays as a keepsake. At ${SITE.name}, chocolate bouquets start at ${rupee(299)} and pipe cleaner flower bouquets cost ${rupee(179)}.`,
    sections: [
      { h: 'The short comparison', table: {
        head: ['', 'Chocolate bouquet', 'Pipe cleaner flower bouquet'],
        rows: [
          ['Price', '₹299 (small), ₹499 (medium), ₹699 (large)', '₹179'],
          ['What is inside', 'Red roses, white flowers, baby\'s breath and chocolates of your choice', 'A handcrafted pipe cleaner flower with layered petals, leaves and stem'],
          ['How long it lasts', 'Fresh flowers last a few days; the chocolates are eaten', 'Never wilts and needs no watering - keeps indefinitely'],
          ['Customization', 'Size, chocolate choice, personalized message card', 'Flower colour, bouquet size, wrapping style'],
          ['Made in', '3–5 business days', '3–5 business days'],
          ['Best for', 'Birthdays, anniversaries, Valentine\'s Day', 'Anniversaries, Valentine\'s Day, birthdays, "just because"'],
        ],
      } },
      { h: 'When a chocolate bouquet is the better gift', paras: [
        'A chocolate bouquet suits moments that call for something to enjoy right away - a birthday surprise, a proposal, an anniversary dinner. It combines the look of a flower bouquet with chocolates the receiver can share, and the personalized message card makes it feel written for them.',
        'It is also the better choice when you want size options: the small bouquet is ₹299, the medium ₹499 and the large ₹699, so you can match the gift to the occasion.',
      ] },
      { h: 'When a pipe cleaner flower bouquet is the better gift', paras: [
        'A pipe cleaner bouquet is handmade from pipe cleaners, so it never wilts. That makes it ideal for long-distance gifting, for people who don\'t have time for flower care, and for anyone who wants to keep the gift on a desk or shelf for years.',
        'At ₹179 it is also the more budget-friendly option, and you can pick the flower colour, size and wrapping style.',
      ] },
      { h: 'Can you give both?', paras: [
        'Yes - the Build a Hamper tool lets you combine 2 to 4 gifts and takes 10% off the bundle, so a chocolate bouquet plus a lasting keepsake is an easy pairing.',
      ] },
    ],
    related: ['chocolate-bouquet', 'pipe-cleaner-flower-bouquet'],
  },
  {
    slug: 'anniversary-gift-ideas-india',
    title: 'Anniversary Gifts in India: 10 Handmade Ideas Under ₹700',
    metaTitle: "Anniversary Gift Ideas in India Under ₹700 | Subwikha's Hub",
    metaDescription:
      'Ten handmade anniversary gift ideas in India under ₹700: photo frames, resin photo keychains, chocolate bouquets, rose keychains and more, all made to order.',
    date: BLOG_DATE,
    image: '/images/frame-6.webp',
    imageAlt: 'A4 wedding and couple photo frame with a vintage black and white memory collage',
    answer:
      `The best anniversary gifts are the ones that carry your shared memories. Ten handmade ideas, all under ${rupee(700)}: a couple photo frame, a resin photo keychain, a chocolate bouquet, a resin heart keychain, a red rose keychain, a pipe cleaner bouquet, a resin photo coaster, a panda lamp, a 4×4 frame and a custom hamper.`,
    sections: [
      { h: 'Photo-based gifts', paras: ['Anything that holds a photo of the two of you is the safest anniversary choice.'], list: [
        { slug: 'a4-wedding-couple-frame', note: 'a large couple cutout on a vintage black & white memory collage with your names printed.' },
        { slug: 'custom-photo-frame', note: 'Polaroid-style photos, a calligraphy title, a quote and a Spotify code for "your song".' },
        { slug: 'resin-photo-keychain', note: 'your photo preserved in clear resin on a keyring you can carry every day.' },
        { slug: 'custom-resin-photo-coaster', note: 'a photo coaster with gold and silver foil, engraved with a date or name, on a mini easel.' },
        { slug: 'custom-4x4-frame', note: 'a small frame with a custom printed photo or quote for a desk or shelf.' },
      ] },
      { h: 'Romantic and sweet gifts', list: [
        { slug: 'chocolate-bouquet', note: 'roses and chocolates in one bouquet, with a personalized message card.' },
        { slug: 'pipe-cleaner-flower-bouquet', note: 'a bouquet that never wilts, so the anniversary flowers last all year.' },
        { slug: 'resin-heart-keychain', note: 'a heart-shaped resin charm with real pressed flowers.' },
        { slug: 'red-rose-keychain', note: 'a layered pipe cleaner rose - a tiny, budget-friendly "I love you".' },
        { slug: 'panda-colour-changing-lamp', note: 'a cuddly lamp that glows in 7 colours for a cosy bedside.' },
      ] },
      { h: 'Making it a set', paras: [
        'Not sure which one? Combine two or three with the Build a Hamper tool (10% off bundles of 2–4 gifts) - for example a framed photo plus a chocolate bouquet.',
        `Most photo gifts take 5–7 business days to make, so order about two weeks before the date to allow for courier delivery.`,
      ] },
    ],
    related: ['a4-wedding-couple-frame', 'custom-photo-frame', 'chocolate-bouquet'],
  },
  {
    slug: 'how-resin-art-gifts-are-made',
    title: 'How Resin Art Gifts Are Made: Keychains, Coasters & Photo Keepsakes',
    metaTitle: "How Resin Art Gifts Are Made, Step by Step | Subwikha's Hub",
    metaDescription:
      'See how resin art gifts are made, from setting a photo or pressed flower in a mould to curing and finishing, and why custom resin pieces take 3–7 business days.',
    date: BLOG_DATE,
    image: '/images/resin-coaster-1.webp',
    imageAlt: 'Custom resin photo coaster with gold and silver foil on a mini wooden easel',
    answer:
      `Resin art gifts are made by setting a photo, pressed flower or foil inside a mould, pouring clear resin over it, letting it cure fully, then finishing the edges. That is why custom pieces from ${SITE.name} take 3–5 business days for resin keychains and 5–7 business days for photo pieces.`,
    // TODO(owner): this describes the general resin-casting process. Add the specifics of
    // your own workflow (moulds, resin type, curing time, finishing) to make it first-hand.
    sections: [
      { h: 'Step 1: Design and prepare the piece', paras: [
        'Everything starts with what goes inside: a customer\'s photo, a real pressed flower, a letter, or metallic foil flakes. Photos are printed at the right size for the charm or coaster, and flowers are pressed and dried beforehand so they don\'t spoil inside the resin.',
      ] },
      { h: 'Step 2: Set it in a mould and pour', paras: [
        'The items are arranged in a mould shaped like the final piece - a heart, a globe, a letter or a round coaster. Clear resin is then mixed and poured slowly so it covers the design without trapping air bubbles.',
      ] },
      { h: 'Step 3: Cure', paras: [
        'Resin has to cure completely before it can be handled, which is the main reason handmade resin gifts take days rather than hours. Rushing this step leaves a soft or cloudy finish.',
      ] },
      { h: 'Step 4: Finish and pack', paras: [
        'Once cured, the piece is released from the mould, the edges are smoothed, and hardware such as a keyring is attached. Coasters can be engraved with a name or date and are displayed on a small wooden easel; everything is gift-packed.',
      ] },
      { h: 'How long resin gifts take at Subwikha\'s Hub', table: {
        head: ['Gift', 'Price', 'Making time'],
        rows: [
          ['Resin letter, heart and globe keychains', '₹99', '3–5 business days'],
          ['Resin photo keychain', '₹149', '5–7 business days'],
          ['Custom resin photo coaster', '₹259', '5–7 business days'],
        ],
      } },
      { h: 'Caring for resin art', paras: [
        'Keep resin pieces away from prolonged direct sunlight, heat and harsh chemicals, and wipe them with a soft, dry cloth to keep the shine.',
      ] },
    ],
    related: ['resin-photo-keychain', 'custom-resin-photo-coaster', 'resin-heart-keychain'],
  },
  ...localBlogPosts,
];

export const blogBySlug = (slug) => blogPosts.find((b) => b.slug === slug);
export const categoryBySlug = (slug) => categoryPages.find((c) => c.slug === slug);
export const giftBySlug = (slug) => giftPages.find((g) => g.slug === slug);
export const blogLink = link;
export { PRICE_RANGE, priceText, daysText };

// ─────────────────────────── Product FAQs ───────────────────────────
// Derived only from fields already in products.js, so nothing is invented.
export function buildProductFaqs(p) {
  const faqs = [];
  faqs.push({
    q: `How much does the ${p.name} cost?`,
    a: p.priceVariants?.length
      ? `The ${p.name} is ${priceText(p)} depending on size: ${p.priceVariants.map((v) => `${v.label} ${rupee(v.price)}`).join(', ')}. Delivery charges are worked out from your PIN code at checkout.`
      : `The ${p.name} costs ${rupee(p.price)}. Delivery charges are worked out from your PIN code at checkout - ${rupee(SITE.deliveryChargeFrom)} for nearby studio zones, ${rupee(SITE.deliveryChargeOuter)} for outer city areas, ${rupee(SITE.deliveryChargeState)} across ${SITE.region}, ${rupee(SITE.deliveryChargeIndia)} elsewhere in India, or collect it free from our studio.`,
  });
  faqs.push({
    q: `How long does the ${p.name} take to make and deliver?`,
    a: `It is made to order in ${daysText(p)}, followed by courier delivery of about ${SITE.transitTime} across ${SITE.countryName}.`,
  });
  faqs.push({
    q: `Can the ${p.name} be customized?`,
    a: p.customizable
      ? `Yes. ${(p.customOptions || []).length ? `You can customize: ${p.customOptions.map((o) => o.label.toLowerCase()).join(', ')}. ` : ''}Send your details with the order or by Instagram DM to ${SITE.instagramHandle}.`
      : `This design is sold as shown and is not customizable. Choose the ${p.variants?.length ? 'available option (' + p.variants.join(', ') + ')' : 'design'} at checkout.`,
  });
  if (p.includes?.length) {
    faqs.push({ q: `What is included with the ${p.name}?`, a: `${p.includes.join('; ')}.` });
  }
  return faqs;
}
