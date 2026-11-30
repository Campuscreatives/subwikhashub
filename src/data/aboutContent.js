// About-page copy, shared by src/pages/About/About.jsx (visitors) and the build-time
// prerender (crawlers), so the two can't drift. Real facts only - the founding story,
// timeline and 50+ order count come from the existing About page; nothing here is new
// business information.
import { SITE } from './site.js';

export const storyParagraphs = [
  "Subwikha's Hub started in 2024 with something we could make at a table in Coimbatore: a chocolate bouquet for a friend, then a few more for whoever asked. They were not complicated. They were just personal, and that turned out to be the part people cared about.",
  "The first orders came from friends and family, and their encouragement is the reason this is a business rather than a hobby. Every one of them asked for something slightly different - a different colour, a different photo, a name on a keychain - and each of those requests taught us something we could use the next time.",
  "Then it stopped for about ten months. We had finished a run of orders, and we sat with the question of whether this could actually grow into something that lasted. We did not have an answer, and for a while we did not make anything at all.",
  "What brought it back was the making itself: the pipe cleaner bouquets, the resin pieces, the frames we started designing around people's photographs. We came back with a wider range, clearer prices and a better idea of what we could make well - and the same reason we started, which was to give someone a gift that had their own handwriting on it.",
];
export const storyHighlight =
  'Fifty-odd orders in, and still going. Most of them taught us something about how a gift should look, how long it should take and what a customer actually wanted - not what we assumed they wanted. There is a long way to go, and we are glad to be walking it.';
export const storyThanks = 'Thank you for being part of it. ❤';

export const milestones = [
  { year: '2024', label: 'The first gifts', text: 'The shop opens in Coimbatore. The earliest pieces were made for friends and family, and their feedback set the standard for everything after.' },
  { year: '~10 months', label: 'The pause', text: 'A break after the first run of orders, spent working out whether the business could grow. The making stopped; the interest did not.' },
  { year: 'Comeback', label: 'Starting again', text: 'Back with a wider range: pipe cleaner flowers, resin art, custom frames and bouquets, with plain prices and honest making times on every listing.' },
  { year: '50+', label: 'Orders so far', text: 'Fifty-odd orders delivered across India, most of them personalized. Each one is a photograph, a name or a date that somebody handed to somebody else.' },
];

export const values = [
  { symbol: '◈', title: 'Made by hand', text: 'Every gift is poured, pressed, printed or wrapped by us in Coimbatore. Nothing is bought in and repackaged, which is why a keychain and a frame take different amounts of time.' },
  { symbol: '◇', title: 'Yours to change', text: 'Photos, names, dates, colours, chocolate choices and messages are all yours to decide. We send a draft of the design before we start, so nothing is a surprise later.' },
  { symbol: '◆', title: 'Honest about time', text: 'Each product page says how many business days it takes. A photo frame takes longer than a keychain because the print has to be made and the resin has to cure, and we would rather say so than rush it.' },
  { symbol: '◉', title: 'Straight about delivery', text: 'The delivery charge is worked out from your PIN code before you pay, and there is no free-shipping promise we cannot keep. If your PIN code is not on our list yet, we will say so at checkout.' },
];

// Built from the product data (what each product's own description says it is made of) -
// no process details beyond what the catalog already states.
export const howItsMade = [
  { h: 'Pipe cleaner flowers', t: 'Petals are layered one at a time around a wire stem, then the flower is wrapped or set into a fabric pot. Because the stem is wire and the petals are pipe cleaners, it never wilts and never needs watering.' },
  { h: 'Resin art', t: 'Your photo, a pressed flower or a piece of foil is set in a mould and covered with resin, which then has to cure before the charm can be handled. That waiting is why resin keychains take 3–5 business days and photo pieces 5–7.' },
  { h: 'Chocolate bouquets', t: 'Fresh roses, white flowers and baby\'s breath are arranged by hand with the chocolates you choose, then wrapped in black and gold paper and tied with a red ribbon. The flowers are cut fresh, so it is worth giving within a day or two of it arriving.' },
  { h: 'Photo frames and keepsakes', t: 'Each frame is designed for its order - your photos, names, dates and message - then printed, assembled and gift-packed. No two orders of the same frame come out identical, because the layout follows the pictures you send.' },
];

export const aboutFacts = [
  ['Founded', String(SITE.founded)],
  ['Founder', SITE.founder],
  ['Based in', `${SITE.city}, ${SITE.region}, ${SITE.countryName}`],
  ['Orders delivered', `${SITE.ordersDelivered} and counting`],
  ['Delivers to', `All of ${SITE.countryName}`],
];
