// Additional gift guides, written to answer the questions people actually
// ask before they buy — "what should I get her?", "what can I afford?", "what
// can you personalize?" — and to link to the products that answer them.
//
// Plain ES module (no JSX/browser APIs) so scripts/prerender.mjs can import it in Node.
import { SITE, rupee } from './site.js';

export const BLOG_DATE = '2026-11-29';

export const localBlogPosts = [
  {
    slug: 'how-to-choose-a-birthday-gift',
    title: 'How to Choose the Perfect Birthday Gift: A Practical Guide',
    metaTitle: 'How to Choose the Perfect Birthday Gift | Subwikha\'s Hub',
    metaDescription:
      'How to pick a birthday gift that feels personal without guessing: a simple rule for choosing by recipient, budget and occasion, plus handmade options from ₹49.',
    date: BLOG_DATE,
    image: '/images/frame-1.webp',
    imageAlt: 'Personalized photo frame with a printed picture, a title and a message',
    answer:
      `Start with what the person does every day, not with the price. For someone who cooks, choose something for the kitchen; for someone who carries a bag, a keychain; for someone who loves a specific song, a frame with the Spotify code. At ${SITE.name} every gift is made to order in ${SITE.city} from ${rupee(49)}, so the deciding factor is meaning, not shelf size.`,
    sections: [
      { h: 'The one question that decides everything', paras: [
        'Ask what they do on an ordinary Tuesday. People remember gifts that fit their habits — the mug they use every morning, the photo on their desk, the keyring on the bag they carry to work — far more than gifts that are merely impressive.',
        'So before browsing, write down three things that person reaches for daily. The gift is usually hiding in one of them.',
      ] },
      { h: 'Choose by who it is for', paras: [
        'A gift for a partner should carry something of yours — a photo, a date, a line of a song. A gift for a friend can be playful and small. A gift for a parent is usually about the house rather than about them.',
      ], list: [
        { slug: 'custom-photo-frame', note: 'for a partner — your photo, a title, a quote and a Spotify code for your song.' },
        { slug: 'chocolate-bouquet', note: 'for a partner who will eat their feelings — roses and chocolates with a message card.' },
        { slug: 'resin-photo-keychain', note: 'for a friend who carries a bag every day.' },
        { slug: 'red-rose-keychain', note: 'a tiny handmade rose from ₹49 — the low-effort, high-impact option.' },
        { slug: 'pipe-cleaner-flower-keychain', note: 'a small handmade flower that never fades.' },
        { slug: 'panda-colour-changing-lamp', note: 'for a sister or a friend who will not sleep before a call.' },
        { slug: 'custom-fridge-magnet', note: 'for anyone whose kitchen you have seen — their face on the fridge.' },
      ] },
      { h: 'Choose by how much time you have', table: {
        head: ['Making time', 'Gifts', 'Why it matters'],
        rows: [
          ['3–5 business days', 'Pipe cleaner keychains (₹49), resin letter, heart and globe keychains (₹99), fridge magnets (₹89), bouquets (₹179–₹699), night lights', 'Good for a birthday that is a week or two away.'],
          ['5–7 business days', 'Photo frames (₹179–₹499), resin photo keychains (₹149), resin photo coasters (₹259)', 'Photo gifts need time for printing and curing, so order two weeks ahead for a date.'],
        ],
      } },
      { h: 'What to avoid', paras: [
        'Avoid anything generic you could have bought on the way home — a bottle of flowers, a box of sweets, a card with a voucher in it. They read as filler, and the person can tell the difference between a gift that was chosen and a gift that was grabbed.',
        'Avoid anything that needs them to buy something else to complete it. A frame is better with the photo already inside it.',
      ] },
      { h: 'A gift that arrives on time beats a better gift that does not', paras: [
        `Courier delivery across India takes about 3–4 days after dispatch, and everything is made to order. Work backwards from the date: add the making time, add the courier time, and order with a few days to spare. If the date is very close, a ${rupee(49)} pipe cleaner keychain that arrives on time beats a ${rupee(499)} frame that arrives on Tuesday.`,
      ] },
    ],
    related: ['custom-photo-frame', 'resin-photo-keychain', 'chocolate-bouquet'],
  },
  {
    slug: 'handmade-gifts-for-couples',
    title: 'Handmade Gifts for Couples: Ideas That Carry Something of Yours',
    metaTitle: 'Handmade Gifts for Couples in Coimbatore | Subwikha\'s Hub',
    metaDescription:
      'Handmade gifts for couples that feel personal rather than generic: photo frames, resin keepsakes and bouquets made to order in Coimbatore, with prices and making times.',
    date: BLOG_DATE,
    image: '/images/frame-6.webp',
    imageAlt: 'A4 wedding and couple photo frame with a black and white memory collage and printed names',
    answer:
      `The best gifts for couples hold something only the two of them recognise — one photograph, one date, one line from a song. At ${SITE.name} those are made to order in ${SITE.city}: a Polaroid-style photo frame from ${rupee(399)}, an A4 couple frame from ${rupee(499)} and a resin photo keychain from ${rupee(149)}.`,
    sections: [
      { h: 'Start with a photo, not a product', paras: [
        'If you are buying for a couple, the material matters far less than the contents. A single photograph in a handmade frame carries more meaning than an expensive object with nothing of them in it.',
        'That is why most of the gifts below are built around one photo you upload — it makes the choosing much easier, and the result much harder to forget.',
      ] },
      { h: 'Gifts that carry a memory', list: [
        { slug: 'a4-wedding-couple-frame', note: 'a large couple cutout on a vintage black & white memory collage, with your names printed.' },
        { slug: 'custom-photo-frame', note: 'Polaroid-style photos, a calligraphy title, a quote and a Spotify code for "your song".' },
        { slug: 'custom-4x4-frame', note: 'a small frame for a desk or a shelf, with your photo or a line you both know.' },
        { slug: 'resin-photo-keychain', note: 'a photo preserved in clear resin on a keyring — one to each, so the pair travels together.' },
        { slug: 'custom-resin-photo-coaster', note: 'a photo coaster with gold and silver foil, engraved with a date or a name.' },
      ] },
      { h: 'Gifts that carry a feeling', paras: [
        'Sometimes the right gift is not a memory but a mood — the anniversary dinner, the quiet evening, the thank-you that words could not manage.',
      ], list: [
        { slug: 'chocolate-bouquet', note: 'roses and chocolates with a message card written for them.' },
        { slug: 'pipe-cleaner-flower-bouquet', note: 'a bouquet that never wilts, so the anniversary flowers are still there next year.' },
        { slug: 'resin-heart-keychain', note: 'a heart-shaped resin charm with real pressed flowers.' },
      ] },
      { h: 'Making it a set', paras: [
        'Two gifts beat one expensive gift when the two of you are the subject. The Build a Hamper tool combines 2 to 4 gifts and takes 10% off the bundle — a couple frame plus a chocolate bouquet is an easy pairing.',
      ] },
      { h: 'What to write on it', paras: [
        'The text matters more than the product. A date you both remember, the first line of your song, or the thing you said that you never meant to be funny — anything specific beats anything generic.',
        'On the Polaroid-style frame you can add a title, a quote and a Spotify code, so the gift carries the words as well as the picture.',
      ] },
    ],
    related: ['a4-wedding-couple-frame', 'custom-photo-frame', 'custom-resin-photo-coaster'],
  },
  {
    slug: 'personalized-gift-ideas',
    title: 'Personalized Gifts: 9 Ideas That Are Made Around One Person',
    metaTitle: 'Personalized Gifts in Coimbatore | Subwikha\'s Hub',
    metaDescription:
      'Nine personalized gift ideas you can upload a photo and personalize: frames, keychains, coasters and magnets, made to order in Coimbatore from ₹89.',
    date: BLOG_DATE,
    image: '/images/resin-photo-1.webp',
    imageAlt: 'Resin photo keychain with a photograph set in clear resin',
    answer:
      `A personalized gift is one built around a specific person: their photo, their name, their date. At ${SITE.name} you upload the photo on the product page, position it, preview the result and add it to your cart — nine gifts start from ${rupee(89)} and are made to order in ${SITE.city}.`,
    sections: [
      { h: 'What "personalized" actually means here', paras: [
        'It means the thing is made for your photo or your words, not that a name is written on it. That is why most of the gifts below take a photo rather than a name: a name can be anyone\'s, but a photograph is unmistakably yours.',
        'On every product page you can upload the photo, drag and pinch to frame it, and watch the preview update before you commit. Nothing is guessed on our side — you see exactly what will be made.',
      ] },
      { h: 'The nine ideas', list: [
        { slug: 'custom-fridge-magnet', note: 'their face on the fridge — the smallest, quickest and oddly the most-missed gift.' },
        { slug: 'pipe-cleaner-flower-keychain', note: 'a handmade flower on a keyring — playful, ₹49, and it never fades.' },
        { slug: 'pink-daisy-keychain', note: 'the same idea in daisies, for someone who likes things soft.' },
        { slug: 'red-rose-keychain', note: 'a layered pipe cleaner rose — small, and unmistakably a gift.' },
        { slug: 'evil-eye-bell-keychain', note: 'a metal keychain that rings when they walk — for the practical end of the spectrum.' },
        { slug: 'resin-letter-keychain', note: 'a letter — yours or theirs — set in clear resin.' },
        { slug: 'resin-globe-keychain', note: 'a globe with a map and a place that means something to both of you.' },
        { slug: 'resin-photo-keychain', note: 'a photo in clear resin on a keyring, so the picture survives in a bag.' },
        { slug: 'custom-resin-photo-coaster', note: 'a photo coaster with gold and silver foil and an engraved date.' },
      ] },
      { h: 'How to get a good photo from a phone', paras: [
        'Use the phone\'s rear camera in daylight, near a window. Stand about an arm\'s length away so the face fills the frame without the wide-angle distortion you get from a close selfie. Turn off the flash — it flattens a face.',
        'For a frame, a portrait-orientation photo works best. For a keychain or coaster, a square crop around the face is what fits the mould.',
      ] },
      { h: 'How long each one takes', table: {
        head: ['Making time', 'Gifts'],
        rows: [
          ['3–5 business days', 'Fridge magnets, pipe cleaner keychains, resin letter, heart and globe keychains, the evil-eye bell keychain'],
          ['5–7 business days', 'Resin photo keychains, custom resin photo coasters, every photo frame'],
        ],
      } },
      { h: 'Personalizing the words as well as the picture', paras: [
        'A photo is half of it. The Polaroid-style frame also takes a title in calligraphy, a quote, and a Spotify code — so the frame can carry the song that reminds you of that day.',
        'Bouquets come with a message card, written exactly the way you type it, so a line you have been holding onto can be on the card instead of in a text message you delete.',
      ] },
    ],
    related: ['custom-fridge-magnet', 'resin-photo-keychain', 'custom-photo-frame'],
  },
  {
    slug: 'affordable-customized-gifts',
    title: 'Affordable Customized Gifts: What You Can Personalize Under ₹500',
    metaTitle: 'Affordable Customized Gifts Under ₹500 | Subwikha\'s Hub',
    metaDescription:
      'Customized gifts under ₹500 that are still made to order: photo magnets, pipe cleaner keychains, resin charms, desk frames and bouquets from ₹49 in Coimbatore.',
    date: BLOG_DATE,
    image: '/images/pipe-1.webp',
    imageAlt: 'Handmade pipe cleaner flower keychain in soft colours',
    answer:
      `Customized does not have to mean expensive. At ${SITE.name} you can personalize a gift with a photo or a message from ${rupee(49)}: fridge magnets at ${rupee(89)}, resin charms at ${rupee(99)}, a pipe cleaner bouquet at ${rupee(179)} and a 4×4 desk frame at ${rupee(179)}. Everything is still made to order in ${SITE.city}.`,
    sections: [
      { h: 'The short answer', paras: [
        'A custom gift under ₹500 is not a compromise — it is usually a better idea than a bigger generic one. Fridge magnets and keychains are personalized with a real photograph, which a ₹900 generic gift never is.',
      ] },
      { h: 'Everything under ₹500, with what you can change', table: {
        head: ['Gift', 'Price', 'What you personalize', 'Making time'],
        rows: [
          ['Pipe cleaner flower keychain', '₹49', 'Flower colour', '3–5 days'],
          ['Red rose keychain', '₹49', 'Rose colour', '3–5 days'],
          ['Custom fridge magnet', '₹89', 'Your photo', '3–5 days'],
          ['Resin letter keychain', '₹99', 'The letter, in your own handwriting', '3–5 days'],
          ['Resin heart keychain', '₹99', 'A photo or pressed flower', '3–5 days'],
          ['Resin globe keychain', '₹99', 'The map and the place', '3–5 days'],
          ['Evil-eye bell keychain', '₹99', 'Metal finish', '3–5 days'],
          ['Cute animal night light', '₹129', 'Nothing — it is a gift as it is', '3–5 days'],
          ['Pipe cleaner sunflower pot', '₹129', 'Pot colour', '3–5 days'],
          ['Resin photo keychain', '₹149', 'Your photo', '5–7 days'],
          ['4×4 photo frame', '₹179', 'Your photo, a quote, a title', '5–7 days'],
          ['Pipe cleaner flower bouquet', '₹179', 'Flower colour, size, wrapping', '3–5 days'],
          ['Resin photo coaster', '₹259', 'Your photo, an engraved date', '5–7 days'],
          ['Chocolate bouquet', '₹299', 'Chocolate choice, size, message card', '3–5 days'],
        ],
      } },
      { h: 'Where the budget really goes', paras: [
        'The money in a handmade gift is not in the materials — it is in the hours of making and in the photo work. That is why a ₹49 keychain costs what it costs: it is made by hand, one at a time, to order.',
        'The practical consequence is that the price list is short and honest. There is no "starting from" trick: a pipe cleaner keychain is ₹49 because that is what it is.',
      ] },
      { h: 'Two cheap gifts beat one expensive one', paras: [
        'If you want the recipient to feel the effort rather than the price, two small personalized gifts land harder than one large plain one. A fridge magnet with their photo on the fridge and a resin charm in their bag is the same money as a single keychain, and it shows up in two places instead of one.',
      ] },
      { h: 'What delivery costs, so there are no surprises', paras: [
        `Delivery is ${rupee(SITE.deliveryChargeFrom)} in the main ${SITE.city} areas, ${rupee(SITE.deliveryChargeOuter)} in outer ${SITE.city}, ${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region} and ${rupee(SITE.deliveryChargeIndia)} elsewhere in India — and free collection from the studio for customers in the main areas. The charge is worked out from your PIN code at checkout, before you pay.`,
      ] },
    ],
    related: ['pipe-cleaner-flower-keychain', 'custom-fridge-magnet', 'custom-4x4-frame'],
  },
  {
    slug: 'personalized-photo-frame-ideas',
    title: 'Personalized Photo Frame Ideas: 8 Ways to Turn One Photo into a Gift',
    metaTitle: 'Personalized Photo Frame Ideas | Subwikha\'s Hub',
    metaDescription:
      'Eight ways to turn one photograph into a handmade personalized frame — Polaroid collages, wedding cutouts, desk frames and resin keepsakes, made to order in Coimbatore.',
    date: BLOG_DATE,
    image: '/images/frame-2.webp',
    imageAlt: 'Custom photo frame with a printed picture ready for personalization',
    answer:
      `One photograph is enough. At ${SITE.name} it can become a Polaroid-style collage with a title, a quote and a Spotify code (${rupee(399)}), a large A4 couple cutout (${rupee(499)}), a compact 4×4 desk frame (${rupee(179)}) or a resin coaster engraved with a date (${rupee(259)}) — each made to order in ${SITE.city}.`,
    sections: [
      { h: '1. The Polaroid collage', paras: [
        'Several photos of the same person or the same day, printed in a Polaroid layout, with a calligraphy title and a quote underneath. It is the most flexible frame we make, because the layout adapts to how many photos you send.',
        'You can also add a Spotify code, so the frame and the song are the same gift.',
      ] },
      { h: '2. The couple cutout', paras: [
        'One large photo cut out from its background and set on a vintage black and white memory collage, with your names printed. It is the one to choose when the photo is the whole point.',
      ] },
      { h: '3. The 4×4 desk frame', paras: [
        'A small frame for a desk, a shelf or a bedside table. Small frames get looked at more often than large ones, because they are always within reach.',
      ] },
      { h: '4. The resin coaster', paras: [
        'The photo set in clear resin with gold and silver foil, engraved with a date or a name, displayed on a small wooden easel. It is the only one of these you would put on a table rather than a wall.',
      ] },
      { h: '5. The resin keychain', paras: [
        'The same photo, but sealed in resin on a keyring. It travels — the picture ends up on a handbag or a backpack every day instead of on a wall.',
      ] },
      { h: '6. The birthday collage', paras: [
        'A larger A4 layout built around one photograph with a birthday message, for the many occasions where a person receives about nine of the same gift.',
      ] },
      { h: '7. The framed quote', paras: [
        'A quote or a line that only the two of you understand, set beside a photo. It turns a frame into a private joke that outsiders cannot read.',
      ] },
      { h: '8. The matched pair', paras: [
        'Two small frames — or two keychains, or two coasters — with the same design. Two people carrying the same thing is the simplest way to make a personal gift feel shared.',
      ] },
      { h: 'How to get a photo that looks right in a frame', paras: [
        'Use the rear camera in daylight near a window, and turn the flash off. Stand about an arm\'s length away: too close and the wide-angle lens stretches the face, too far and the photo is soft when it is enlarged.',
        'Send the original file, not a screenshot — a screenshot of a screenshot is what makes a printed frame look grainy. Landscape photos suit the collage frames; a portrait suits the 4×4 and the cutout.',
      ] },
      { h: 'Choosing between them', table: {
        head: ['If you want…', 'Choose'],
        rows: [
          ['Several photos and some words', 'The Polaroid collage (₹399)'],
          ['One big photo, maximum impact', 'The A4 couple cutout (₹499)'],
          ['Something for a desk or a shelf', 'The 4×4 frame (₹179)'],
          ['Something to leave out on a table', 'The resin coaster (₹259)'],
          ['Something that travels with them', 'The resin keychain (₹149)'],
        ],
      } },
      { h: 'Allow enough time', paras: [
        `Photo frames take 5–7 business days to make, and courier delivery across India takes about 3–4 days after that. For a date that matters, order around two weeks ahead — or a week ahead if it is a keychain or a magnet.`,
      ] },
    ],
    related: ['custom-photo-frame', 'custom-4x4-frame', 'custom-resin-photo-coaster'],
  },
];

export const localBlogBySlug = (slug) => localBlogPosts.find((b) => b.slug === slug);
