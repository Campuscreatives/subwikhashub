// Single source of truth for FAQ content.
//
// Used by:
//   src/pages/FAQ/FAQ.jsx        - the visible accordion
//   src/lib/seo.js               - the FAQPage JSON-LD
//   scripts/prerender.mjs        - the crawlable /faq HTML and llms-full.txt
//   api/chat.js                  - grounds the chatbot's answers
//
// ONE FILE, so the answer a visitor reads, the answer a crawler reads, the
// answer a search engine is told about and the answer the chatbot gives can
// never disagree.
//
// ── How the answers are written ────────────────────────────────────────────
//
// Every answer leads with the answer itself, in the first sentence or two,
// and then explains. That is what an answer engine quotes: it takes the
// passage that answers the question and cites it. A paragraph of scene-setting
// before the answer gets the whole thing skipped.
//
// The questions are written the way a person would type them into an AI
// assistant - "how long does delivery take", "can I pay cash on delivery" -
// rather than the way a catalogue is indexed. The wording is the same in the
// visible page, in the schema and in the chatbot, so the thing a machine
// quotes is the thing a human reads.
//
// Nothing here is invented. Every price, time, charge and policy below is
// also stated somewhere else on the site, and the numbers are pulled from the
// same source files the rest of the site uses.
import { SITE, PRICE_RANGE, DELIVERY_SUMMARY, rupee } from './site.js';
import { products } from './products.js';

// ── The categories ────────────────────────────────────────────────────────
//
// The order is the order a customer actually asks in: what is this place,
// what can I get, how do I order it, how long, how much, what if something
// goes wrong. It is also the order the questions appear in the schema, and
// in llms-full.txt.
export const FAQ_CATEGORIES = [
  {
    id: 'about',
    label: 'About the shop',
    blurb: 'What Subwikha\'s Hub is, where it is, and who makes the gifts.',
    questions: [
      {
        q: 'What is Subwikha\'s Hub?',
        a: `Subwikha's Hub is a handmade gift studio in ${SITE.city}, ${SITE.region}, founded in ${SITE.founded}. It makes and sells handcrafted gifts including chocolate bouquets, resin art (keychains, coasters, photo pieces), personalized photo frames, pipe cleaner flower bouquets, fridge magnets and colour-changing night lights, all made to order.`,
      },
      {
        q: 'Where is Subwikha\'s Hub based and where do you deliver?',
        a: `Subwikha's Hub is based in ${SITE.city}, ${SITE.region}, ${SITE.countryName}, and delivers to addresses all over ${SITE.countryName}. ${DELIVERY_SUMMARY}`,
      },
      {
        q: 'Are the gifts handmade or bought in and repackaged?',
        a: 'Every gift is made to order by hand. Nothing is bought in and repackaged: the chocolate is arranged, the resin is mixed and cast, the frames are printed and framed, and the flowers are hand-made. That is also why each piece takes a little time and cannot be returned once it is made for you.',
      },
      {
        q: 'How long has the shop been running?',
        a: `Subwikha's Hub was founded in ${SITE.founded} in ${SITE.city}. The shop has delivered ${SITE.ordersDelivered} orders since then, most of them personalized.`,
      },
      {
        q: 'How can I contact Subwikha\'s Hub?',
        a: `Three ways, and all of them reach a person: call or WhatsApp ${SITE.phoneDisplay}, Instagram DM to ${SITE.instagramHandle}, or the contact form on the website. They reply within 24 hours, ${SITE.supportHours}.`,
      },
    ],
  },
  {
    id: 'ordering',
    label: 'Ordering & customization',
    blurb: 'How to order, and how to make a gift yours.',
    questions: [
      {
        q: 'How do I order a custom gift?',
        a: `Pick a gift on the Shop page, add it to your cart and pay securely through Razorpay at checkout. Photo-based gifts take your photo as part of the order; for other custom details (colour, size, chocolate choice, names or engraving text) message ${SITE.instagramHandle} on Instagram after ordering. Each product page lists exactly what can be customized.`,
      },
      {
        q: 'How do I customize my order or send my photo?',
        a: 'It depends on the product, and each product page says which applies. Photos can be uploaded and framed on the product page or at checkout. Other details - size, colour, chocolate choice, names, engraving text - you send to @subwikhahub on Instagram after ordering. We send a draft of the design back and wait for your okay before we start making it.',
      },
      {
        q: 'Can I add my own photo to a gift?',
        a: 'Yes - you can add your own photo to a gift. Resin photo keychains, resin photo coasters, custom photo frames, wedding and birthday frames, and fridge magnets are all made with your own photos. You share the photo with the order - on the product page, at checkout, or over Instagram DM, as the product page says - along with any names, dates or messages you want on the piece.',
      },
      {
        q: 'When do you start making my order?',
        a: 'After payment is confirmed. If your gift needs a photo or a design, we wait for it and for your approval of the draft before crafting starts. Once crafting has begun the order can no longer be cancelled.',
      },
      {
        q: 'Can I build a custom gift hamper with multiple items?',
        a: 'Yes - the Build a Hamper tool lets you pick 2 to 4 handcrafted gifts and combines them into one hamper with an automatic 10% discount on the bundle.',
      },
      {
        q: 'Do you have a referral programme?',
        a: 'Yes - after your order you get a referral code. When a friend uses it at checkout their delivery charge is waived. The code is on your order confirmation screen.',
      },
    ],
  },
  {
    id: 'delivery',
    label: 'Making time & delivery',
    blurb: 'How long each gift takes, and what delivery costs.',
    questions: [
      {
        q: 'How long does it take to make and deliver an order?',
        a: 'Since every item is handmade to order, processing time depends on the product: 2-4 business days for pipe cleaner keychains, metal keychains, and night lights; 3-5 business days for chocolate bouquets, flower pots, fridge magnets, and resin keychains; and 5-7 business days for custom photo frames, resin photo keychains, and resin photo coasters, since those involve custom photo printing or casting. Delivery time is added on top of processing time. During festive or peak gifting periods, processing may take 1-2 extra days.',
      },
      {
        q: 'How long does resin art take?',
        a: 'Resin keychains (letter, heart and globe designs) take 3-5 business days to make. Custom photo resin pieces - resin photo keychains and resin photo coasters - take 5-7 business days because the photo has to be printed and cast, and resin needs time to cure. Courier delivery is added on top.',
      },
      {
        q: 'Does Subwikha\'s Hub ship across India?',
        a: 'Yes - Subwikha\'s Hub delivers across India. Delivery charges are worked out from your PIN code at checkout - ₹45 for local areas around Coimbatore (Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti & nearby), ₹90 for outer Coimbatore areas, ₹150 for the rest of Tamil Nadu and ₹200 for the rest of India. You can also collect your order free from our studio if you are in our main area. Exact delivery time depends on your location and comes in addition to the handmade processing time for your specific product.',
      },
      {
        q: 'Can I collect my order from the studio instead of having it delivered?',
        a: 'Yes, and collection is free. Direct pickup is available for customers in our main area around Coimbatore (Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti and nearby). Choose Direct Pickup at checkout and we will have your order ready within the product\'s making time.',
      },
      {
        q: 'What does delivery cost?',
        a: `Delivery charges are worked out from your PIN code at checkout: ${rupee(SITE.deliveryChargeFrom)} for local areas around ${SITE.city}, ${rupee(SITE.deliveryChargeOuter)} for outer ${SITE.city}, ${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region}, ${rupee(SITE.deliveryChargeIndia)} elsewhere in ${SITE.countryName}, and free if you collect from the studio or use a referral code.`,
      },
      {
        q: 'How do I track my order?',
        a: 'Use the Track Order page on the website with your Order ID and the phone number used at checkout. Tracking details are also shared via Instagram DM once an order is dispatched.',
      },
    ],
  },
  {
    id: 'payment',
    label: 'Payment & pricing',
    blurb: 'What payment methods are accepted, and what things cost.',
    questions: [
      {
        q: 'What payment methods does Subwikha\'s Hub accept?',
        a: 'Subwikha\'s Hub accepts UPI, credit/debit cards, net banking, and wallets, all processed securely through Razorpay, which is PCI-DSS compliant. You can either pay the whole order at checkout, or pay an advance of 25% or 50% now and pay the remaining balance in cash when your order is delivered.',
      },
      {
        q: 'Is cash on delivery available?',
        a: 'Yes - cash on delivery is available for the remaining balance of a part-paid order. At checkout you can choose to pay a 25% or 50% advance online and pay the rest in cash at handover, or pay 100% online and owe nothing on delivery. Cash on delivery is never the whole order, and an order is confirmed only after the advance payment has gone through.',
      },
      {
        q: 'How do partial payments work - what do I pay now and what later?',
        a: 'At checkout you choose one of three options: 25% advance + 75% on delivery, 50% advance + 50% on delivery, or 100% paid in full. Only the advance is charged online, and the balance - if there is one - is collected in cash when your order is delivered. The two amounts always add up to your order total, including the delivery charge, and you see both before you pay.',
      },
      {
        q: 'Is my payment and personal information safe?',
        a: 'Yes - your payment and personal information are safe. Payments are processed by Razorpay, which is PCI-DSS compliant, and Subwikha\'s Hub never stores card or payment details on its own servers. Customer information (name, email, phone, address) is collected only to fulfil the order and is never sold or shared for marketing purposes.',
      },
      {
        q: 'What is the price range of your gifts?',
        a: `Gifts at ${SITE.name} range from ${PRICE_RANGE}. Pipe cleaner keychains start at ₹49; resin keychains are ₹99-₹149; frames are ₹179-₹499; night lights are ₹129-₹399; and chocolate bouquets are ₹299 (small), ₹499 (medium) or ₹699 (large).`,
      },
      {
        q: "What's the best anniversary gift under ₹1000?",
        a: 'Popular anniversary picks under ₹1000 are the Custom Photo Frame (₹399), the A4 Wedding & Couple Frame (₹499), a Chocolate Bouquet (from ₹299), a Resin Photo Keychain (₹149) and a Resin Heart Keychain (₹99). Frames and photo keepsakes suit couples best because they carry your own pictures.',
      },
    ],
  },
  {
    id: 'returns',
    label: 'Returns, cancellations & refunds',
    blurb: 'What happens if something is wrong, late or unwanted.',
    questions: [
      {
        q: 'Can I return or exchange an item?',
        a: 'No - because every item is custom-made by hand for that specific order, Subwikha\'s Hub does not accept returns or exchanges on customized products such as photo keychains, personalized items, or custom bouquets. If an order arrives damaged or incorrect, contact them within 48 hours of delivery with photos for a replacement or refund.',
      },
      {
        q: 'Can I cancel my order after placing it?',
        a: 'Yes, but only within 12 hours of placing the order and only before production has started. Once crafting has begun, the order can no longer be cancelled. To cancel, message @subwikhahub on Instagram as soon as possible.',
      },
      {
        q: 'How long do refunds take?',
        a: 'Approved refunds (for damaged items or valid cancellations) are processed back to the original payment method within 5-7 business days.',
      },
      {
        q: 'What if my order arrives damaged or is not what I ordered?',
        a: 'Reach out within 48 hours of delivery and send photos. We will make it right: either a replacement or a refund, depending on the situation. This is the one exception to the no-returns policy, and it is handled by a person.',
      },
    ],
  },
  {
    id: 'gifting',
    label: 'Choosing & caring for a gift',
    blurb: 'Helpful answers for picking the right gift and looking after it.',
    questions: [
      {
        q: 'How do I care for resin art?',
        a: 'Keep resin keychains and coasters away from prolonged direct sunlight, heat and harsh chemicals, and wipe them gently with a soft, dry cloth. Avoid dropping them on hard surfaces. Use coasters for occasional display or light use rather than as hot-mug mats.',
      },
      {
        q: 'How do I choose the right gift for someone?',
        a: 'Answer three questions - the occasion, the budget and the style - and the Gift Finder will recommend one. If you would rather browse, the Shop page lists every gift with its price and how long it takes, and the Categories page groups them by occasion, recipient and budget.',
      },
      {
        q: 'Do you make gift hampers for birthdays and weddings?',
        a: 'Yes - the Build a Hamper tool combines 2 to 4 gifts into one hamper with 10% off the bundle. For weddings and other large orders, message us on Instagram so we can plan it around the date.',
      },
      {
        q: 'Can I send a surprise gift without the recipient knowing?',
        a: 'Yes - you can send a gift order to someone else, keep your own name off the gift message, and have us hide your identity on the packing slip. The recipient gets the gift without knowing who it was from - details are collected at checkout.',
      },
      {
        q: 'Can you deliver a gift directly to the recipient instead of to me?',
        a: 'Yes - a gift order is delivered to the recipient\'s address, and the delivery charge is worked out from the recipient\'s PIN code, not yours. The price is the same whether the gift travels across town or across India.',
      },
    ],
  },
];

/**
 * Every question, flattened, in the order they appear.
 *
 * This is what the schema, the chatbot and the crawl files use - one flat
 * list, so there is exactly one place the questions live.
 *
 * Each one also carries the category it belongs to and its position inside
 * that category. The page uses the pair to build the id of a question
 * (`faq-<category>-<index>`), which is what lets a "related question"
 * suggestion jump straight to it.
 */
export const FAQS = FAQ_CATEGORIES.flatMap((category) =>
  category.questions.map((question, index) => ({
    ...question,
    category: category.id,
    index,
  })),
);

/**
 * Questions the customer is likely to ask next, given the one they just
 * opened. Keyed by category id, so the suggestion is always a question from
 * the same part of the shop - which is where a follow-up question usually is.
 */
export const RELATED_QUESTIONS = {
  about: ['ordering', 'delivery'],
  ordering: ['delivery', 'payment'],
  delivery: ['ordering', 'returns'],
  payment: ['ordering', 'gifting'],
  returns: ['delivery', 'ordering'],
  gifting: ['ordering', 'payment'],
};

/**
 * The id a question's accordion item carries on the page.
 *
 * One function, so the link a "related question" builds and the id the
 * accordion renders can never drift apart.
 */
export const faqId = (categoryId, index) => `faq-${categoryId}-${index}`;

/**
 * The questions offered as "related" for a given question: the other
 * questions in its own category first, then the neighbouring categories.
 * Falls back to the rest of the catalogue, so there is always something to
 * suggest.
 *
 * Each suggestion carries its category and its index, so the page can move
 * the reader to exactly that question - opening it, not just linking to it.
 * The question being read is never suggested back to the reader.
 */
export function relatedFor(categoryId, limit = 3, excludeQuestion = null) {
  const withPosition = (c) => c.questions.map((q, index) => ({ ...q, category: c.id, index }));
  const sameCategory = withPosition(FAQ_CATEGORIES.find((c) => c.id === categoryId) || { id: categoryId, questions: [] });
  const neighbours = (RELATED_QUESTIONS[categoryId] || [])
    .map((id) => FAQ_CATEGORIES.find((c) => c.id === id))
    .filter(Boolean)
    .flatMap(withPosition);

  const seen = new Set(excludeQuestion ? [excludeQuestion] : []);
  const out = [];
  for (const q of [...sameCategory, ...neighbours, ...FAQS]) {
    if (seen.has(q.q)) continue;
    seen.add(q.q);
    out.push(q);
    if (out.length >= limit) break;
  }
  return out;
}

/** The category a question belongs to, by its text. */
export function categoryOf(question) {
  return FAQ_CATEGORIES.find((c) => c.questions.some((q) => q.q === question));
}

/**
 * The price range of the gifts that can be bought right now.
 *
 * The catalogue says ₹49-₹699, but one product (the Custom Fridge Magnet)
 * is out of stock, so the range a customer can actually spend today is
 * narrower. Both are true; this one is the honest one for a shopper.
 */
const livePrices = products
  .filter((p) => p.inStock !== false)
  .flatMap((p) => [p.price, ...(p.priceVariants || []).map((v) => v.price)]);
export const LIVE_PRICE_RANGE =
  `${rupee(Math.min(...livePrices))}-${rupee(Math.max(...livePrices))}`;
