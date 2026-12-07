// Additional gift guides, written to answer the questions people actually
// ask before they buy - "what should I get her?", "what can I afford?", "what
// can you personalize?" - and to link to the products that answer them.
//
// Plain ES module (no JSX/browser APIs) so scripts/prerender.mjs can import it in Node.
import { SITE, rupee } from './site.js';

export const BLOG_DATE = '2026-11-29';

export const localBlogPosts = [
  {
    slug: 'how-to-choose-a-birthday-gift',
    title: 'How to Choose a Birthday Gift That Fits the Person',
    metaTitle: 'How to Choose a Birthday Gift in India | Subwikha\'s Hub',
    metaDescription:
      'How to pick a birthday gift that feels personal without guessing: a simple rule for choosing by recipient, budget and occasion, plus handmade options from ₹49.',
    date: BLOG_DATE,
    image: '/images/frame-1.webp',
    imageAlt: 'Personalized photo frame with a printed picture, a title and a message',
    answer:
      `Start with what the person does every day, not with the price. For someone who cooks, choose something for the kitchen; for someone who carries a bag, a keychain; for someone who loves a specific song, a frame with the Spotify code. At ${SITE.name} every gift is made to order in ${SITE.city} from ${rupee(49)}, so the deciding factor is meaning, not shelf size.`,
    sections: [
      { h: 'The one question that decides everything', paras: [
        'Ask what they do on an ordinary Tuesday. People remember gifts that fit their habits - the mug they use every morning, the photo on their desk, the keyring on the bag they carry to work - far more than gifts that are merely impressive.',
        'So before browsing, write down three things that person reaches for daily. The gift is usually hiding in one of them.',
      ] },
      { h: 'Choose by who it is for', paras: [
        'A gift for a partner should carry something of yours - a photo, a date, a line of a song. A gift for a friend can be playful and small. A gift for a parent is usually about the house rather than about them.',
      ], list: [
        { slug: 'custom-photo-frame', note: 'for a partner - your photo, a title, a quote and a Spotify code for your song.' },
        { slug: 'chocolate-bouquet', note: 'for a partner who will eat their feelings - roses and chocolates with a message card.' },
        { slug: 'resin-photo-keychain', note: 'for a friend who carries a bag every day.' },
        { slug: 'red-rose-keychain', note: 'a tiny handmade rose from ₹49 - the low-effort, high-impact option.' },
        { slug: 'pipe-cleaner-flower-keychain', note: 'a small handmade flower that never fades.' },
        { slug: 'panda-colour-changing-lamp', note: 'for a sister or a friend who will not sleep before a call.' },
        { slug: 'custom-fridge-magnet', note: 'for anyone whose kitchen you have seen - their face on the fridge.' },
      ] },
      { h: 'Choose by how much time you have', table: {
        head: ['Making time', 'Gifts', 'Why it matters'],
        rows: [
          ['3–5 business days', 'Pipe cleaner keychains (₹49), resin letter, heart and globe keychains (₹99), fridge magnets (₹89), bouquets (₹179–₹699), night lights', 'Good for a birthday that is a week or two away.'],
          ['5–7 business days', 'Photo frames (₹179–₹499), resin photo keychains (₹149), resin photo coasters (₹259)', 'Photo gifts need time for printing and curing, so order two weeks ahead for a date.'],
        ],
      } },
      { h: 'What to avoid', paras: [
        'Avoid anything generic you could have bought on the way home - a bottle of flowers, a box of sweets, a card with a voucher in it. They read as filler, and the person can tell the difference between a gift that was chosen and a gift that was grabbed.',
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
      `The best gifts for couples hold something only the two of them recognise - one photograph, one date, one line from a song. At ${SITE.name} those are made to order in ${SITE.city}: a Polaroid-style photo frame from ${rupee(399)}, an A4 couple frame from ${rupee(499)} and a resin photo keychain from ${rupee(149)}.`,
    sections: [
      { h: 'Start with a photo, not a product', paras: [
        'If you are buying for a couple, the material matters far less than the contents. A single photograph in a handmade frame carries more meaning than an expensive object with nothing of them in it.',
        'That is why most of the gifts below are built around one photo you upload - it makes the choosing much easier, and the result much harder to forget.',
      ] },
      { h: 'Gifts that carry a memory', list: [
        { slug: 'a4-wedding-couple-frame', note: 'a large couple cutout on a vintage black & white memory collage, with your names printed.' },
        { slug: 'custom-photo-frame', note: 'Polaroid-style photos, a calligraphy title, a quote and a Spotify code for "your song".' },
        { slug: 'custom-4x4-frame', note: 'a small frame for a desk or a shelf, with your photo or a line you both know.' },
        { slug: 'resin-photo-keychain', note: 'a photo preserved in clear resin on a keyring - one to each, so the pair travels together.' },
        { slug: 'custom-resin-photo-coaster', note: 'a photo coaster with gold and silver foil, engraved with a date or a name.' },
      ] },
      { h: 'Gifts that carry a feeling', paras: [
        'Sometimes the right gift is not a memory but a mood - the anniversary dinner, the quiet evening, the thank-you that words could not manage.',
      ], list: [
        { slug: 'chocolate-bouquet', note: 'roses and chocolates with a message card written for them.' },
        { slug: 'pipe-cleaner-flower-bouquet', note: 'a bouquet that never wilts, so the anniversary flowers are still there next year.' },
        { slug: 'resin-heart-keychain', note: 'a heart-shaped resin charm with real pressed flowers.' },
      ] },
      { h: 'Making it a set', paras: [
        'Two gifts beat one expensive gift when the two of you are the subject. The Build a Hamper tool combines 2 to 4 gifts and takes 10% off the bundle - a couple frame plus a chocolate bouquet is an easy pairing.',
      ] },
      { h: 'What to write on it', paras: [
        'The text matters more than the product. A date you both remember, the first line of your song, or the thing you said that you never meant to be funny - anything specific beats anything generic.',
        'On the Polaroid-style frame you can add a title, a quote and a Spotify code, so the gift carries the words as well as the picture.',
      ] },
    ],
    related: ['a4-wedding-couple-frame', 'custom-photo-frame', 'custom-resin-photo-coaster'],
  },
  {
    slug: 'personalized-gift-ideas',
    title: 'Personalized Gifts: 9 Ideas Built Around One Person',
    metaTitle: 'Personalized Gift Ideas in Coimbatore | Subwikha\'s Hub',
    metaDescription:
      'Nine personalized gift ideas you can upload a photo and personalize: frames, keychains, coasters and magnets, made to order in Coimbatore from ₹89.',
    date: BLOG_DATE,
    image: '/images/resin-photo-1.webp',
    imageAlt: 'Resin photo keychain with a photograph set in clear resin',
    answer:
      `A personalized gift is one built around a specific person: their photo, their name, their date. At ${SITE.name} you upload the photo on the product page, position it, preview the result and add it to your cart - nine gifts start from ${rupee(89)} and are made to order in ${SITE.city}.`,
    sections: [
      { h: 'What "personalized" actually means here', paras: [
        'It means the thing is made for your photo or your words, not that a name is written on it. That is why most of the gifts below take a photo rather than a name: a name can be anyone\'s, but a photograph is unmistakably yours.',
        'On every product page you can upload the photo, drag and pinch to frame it, and watch the preview update before you commit. Nothing is guessed on our side - you see exactly what will be made.',
      ] },
      { h: 'The nine ideas', list: [
        { slug: 'custom-fridge-magnet', note: 'their face on the fridge - the smallest, quickest and oddly the most-missed gift.' },
        { slug: 'pipe-cleaner-flower-keychain', note: 'a handmade flower on a keyring - playful, ₹49, and it never fades.' },
        { slug: 'pink-daisy-keychain', note: 'the same idea in daisies, for someone who likes things soft.' },
        { slug: 'red-rose-keychain', note: 'a layered pipe cleaner rose - small, and unmistakably a gift.' },
        { slug: 'evil-eye-bell-keychain', note: 'a metal keychain that rings when they walk - for the practical end of the spectrum.' },
        { slug: 'resin-letter-keychain', note: 'a letter - yours or theirs - set in clear resin.' },
        { slug: 'resin-globe-keychain', note: 'a globe with a map and a place that means something to both of you.' },
        { slug: 'resin-photo-keychain', note: 'a photo in clear resin on a keyring, so the picture survives in a bag.' },
        { slug: 'custom-resin-photo-coaster', note: 'a photo coaster with gold and silver foil and an engraved date.' },
      ] },
      { h: 'How to get a good photo from a phone', paras: [
        'Use the phone\'s rear camera in daylight, near a window. Stand about an arm\'s length away so the face fills the frame without the wide-angle distortion you get from a close selfie. Turn off the flash - it flattens a face.',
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
        'A photo is half of it. The Polaroid-style frame also takes a title in calligraphy, a quote, and a Spotify code - so the frame can carry the song that reminds you of that day.',
        'Bouquets come with a message card, written exactly the way you type it, so a line you have been holding onto can be on the card instead of in a text message you delete.',
      ] },
    ],
    related: ['custom-fridge-magnet', 'resin-photo-keychain', 'custom-photo-frame'],
  },
  {
    slug: 'affordable-customized-gifts',
    title: 'Affordable Customized Gifts: What You Can Personalize Under ₹500',
    metaTitle: 'Affordable Customized Gifts India | Subwikha\'s Hub',
    metaDescription:
      'Customized gifts under ₹500 that are still made to order: photo magnets, pipe cleaner keychains, resin charms, desk frames and bouquets from ₹49 in Coimbatore.',
    date: BLOG_DATE,
    image: '/images/pipe-1.webp',
    imageAlt: 'Handmade pipe cleaner flower keychain in soft colours',
    answer:
      `Customized does not have to mean expensive. At ${SITE.name} you can personalize a gift with a photo or a message from ${rupee(49)}: fridge magnets at ${rupee(89)}, resin charms at ${rupee(99)}, a pipe cleaner bouquet at ${rupee(179)} and a 4×4 desk frame at ${rupee(179)}. Everything is still made to order in ${SITE.city}.`,
    sections: [
      { h: 'The short answer', paras: [
        'A custom gift under ₹500 is not a compromise - it is usually a better idea than a bigger generic one. Fridge magnets and keychains are personalized with a real photograph, which a ₹900 generic gift never is.',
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
          ['Cute animal night light', '₹129', 'Nothing - it is a gift as it is', '3–5 days'],
          ['Pipe cleaner sunflower pot', '₹129', 'Pot colour', '3–5 days'],
          ['Resin photo keychain', '₹149', 'Your photo', '5–7 days'],
          ['4×4 photo frame', '₹179', 'Your photo, a quote, a title', '5–7 days'],
          ['Pipe cleaner flower bouquet', '₹179', 'Flower colour, size, wrapping', '3–5 days'],
          ['Resin photo coaster', '₹259', 'Your photo, an engraved date', '5–7 days'],
          ['Chocolate bouquet', '₹299', 'Chocolate choice, size, message card', '3–5 days'],
        ],
      } },
      { h: 'Where the budget really goes', paras: [
        'The money in a handmade gift is not in the materials - it is in the hours of making and in the photo work. That is why a ₹49 keychain costs what it costs: it is made by hand, one at a time, to order.',
        'The practical consequence is that the price list is short and honest. There is no "starting from" trick: a pipe cleaner keychain is ₹49 because that is what it is.',
      ] },
      { h: 'Two cheap gifts beat one expensive one', paras: [
        'If you want the recipient to feel the effort rather than the price, two small personalized gifts land harder than one large plain one. A fridge magnet with their photo on the fridge and a resin charm in their bag is the same money as a single keychain, and it shows up in two places instead of one.',
      ] },
      { h: 'What delivery costs, so there are no surprises', paras: [
        `Delivery is ${rupee(SITE.deliveryChargeFrom)} in the main ${SITE.city} areas, ${rupee(SITE.deliveryChargeOuter)} in outer ${SITE.city}, ${rupee(SITE.deliveryChargeState)} elsewhere in ${SITE.region} and ${rupee(SITE.deliveryChargeIndia)} elsewhere in India - and free collection from the studio for customers in the main areas. The charge is worked out from your PIN code at checkout, before you pay.`,
      ] },
    ],
    related: ['pipe-cleaner-flower-keychain', 'custom-fridge-magnet', 'custom-4x4-frame'],
  },
  {
    slug: 'personalized-photo-frame-ideas',
    title: 'Personalized Photo Frame Ideas: 8 Ways to Turn One Photo into a Gift',
    metaTitle: 'Personalized Photo Frame Gift Ideas | Subwikha\'s Hub',
    metaDescription:
      'Eight ways to turn one photograph into a handmade personalized frame - Polaroid collages, wedding cutouts, desk frames and resin keepsakes, made to order in Coimbatore.',
    date: BLOG_DATE,
    image: '/images/frame-2.webp',
    imageAlt: 'Custom photo frame with a printed picture ready for personalization',
    answer:
      `One photograph is enough. At ${SITE.name} it can become a Polaroid-style collage with a title, a quote and a Spotify code (${rupee(399)}), a large A4 couple cutout (${rupee(499)}), a compact 4×4 desk frame (${rupee(179)}) or a resin coaster engraved with a date (${rupee(259)}) - each made to order in ${SITE.city}.`,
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
        'The same photo, but sealed in resin on a keyring. It travels - the picture ends up on a handbag or a backpack every day instead of on a wall.',
      ] },
      { h: '6. The birthday collage', paras: [
        'A larger A4 layout built around one photograph with a birthday message, for the many occasions where a person receives about nine of the same gift.',
      ] },
      { h: '7. The framed quote', paras: [
        'A quote or a line that only the two of you understand, set beside a photo. It turns a frame into a private joke that outsiders cannot read.',
      ] },
      { h: '8. The matched pair', paras: [
        'Two small frames - or two keychains, or two coasters - with the same design. Two people carrying the same thing is the simplest way to make a personal gift feel shared.',
      ] },
      { h: 'How to get a photo that looks right in a frame', paras: [
        'Use the rear camera in daylight near a window, and turn the flash off. Stand about an arm\'s length away: too close and the wide-angle lens stretches the face, too far and the photo is soft when it is enlarged.',
        'Send the original file, not a screenshot - a screenshot of a screenshot is what makes a printed frame look grainy. Landscape photos suit the collage frames; a portrait suits the 4×4 and the cutout.',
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
        `Photo frames take 5–7 business days to make, and courier delivery across India takes about 3–4 days after that. For a date that matters, order around two weeks ahead - or a week ahead if it is a keychain or a magnet.`,
      ] },
    ],
    related: ['custom-photo-frame', 'custom-4x4-frame', 'custom-resin-photo-coaster'],
    relatedLinks: [
      { label: 'Photo Frames', href: '/category/photo-frames' },
      { label: 'Photo Gifts', href: '/category/photo-gifts' },
      { label: 'Wedding Gifts', href: '/gifts/wedding' },
    ],
  },
  {
    slug: 'gifts-for-girlfriend-and-wife-india',
    title: 'Gifts for Girlfriend & Wife in India: Handmade Ideas That Last',
    metaTitle: "Gifts for Girlfriend & Wife in India | Subwikha's Hub",
    metaDescription:
      'Thoughtful handmade gifts for your girlfriend or wife in India: chocolate bouquets, forever pipe cleaner roses, Spotify frames and resin hearts from ₹49.',
    date: '2026-12-07',
    image: '/images/bouquet-1.webp',
    imageAlt: 'Handmade chocolate bouquet with fresh red roses wrapped in black and gold paper',
    answer:
      `The best handmade gifts for a girlfriend or wife pair romance with something personal: a Chocolate Bouquet from ${rupee(299)}, a Pipe Cleaner Flower Bouquet that never wilts (${rupee(179)}), an A5 Custom Photo Frame with a Spotify code for your song (${rupee(399)}), or a pressed-flower Resin Heart Keychain (${rupee(99)}). Made to order in ${SITE.city}.`,
    sections: [
      { h: 'How to pick by what she loves', table: {
        head: ['If she loves…', 'Best handmade gift', 'Price'],
        rows: [
          ['Chocolates and roses', 'Chocolate Bouquet (Small, Medium or Large)', '₹299–₹699'],
          ['Flowers that never fade', 'Pipe Cleaner Flower Bouquet', '₹179'],
          ['Photos and "your song"', 'A5 Custom Photo Frame with Spotify code', '₹399'],
          ['Cute bedside decor', 'Panda Colour-Changing Lamp (7 colours)', '₹399'],
          ['Small meaningful tokens', 'Resin Heart Keychain or Red Rose Keychain', '₹99 / ₹49'],
        ],
      } },
      { h: 'Why handmade beats generic store gifts', paras: [
        'A boxed perfume or off-the-shelf teddy works for anyone; a Polaroid frame with three photos of the two of you, a quote in your own words, and a Spotify scan code for your song only works for her.',
        'At Subwikha\'s Hub, every personalized order receives a design draft on Instagram before crafting begins, so you can adjust the wording or photo placement before it is printed or cast.',
      ] },
      { h: 'Pairing two gifts for a custom hamper', paras: [
        'Combining a lasting keepsake (such as the ₹399 Custom Photo Frame or ₹179 Pipe Cleaner Flower Bouquet) with a small ₹49 Red Rose Keychain or ₹149 Resin Photo Keychain gives her something to display and something to carry every day. Our Build a Hamper page automatically takes 10% off when you combine 2 to 4 items.',
      ] },
    ],
    related: ['chocolate-bouquet', 'pipe-cleaner-flower-bouquet', 'custom-photo-frame', 'panda-colour-changing-lamp', 'resin-heart-keychain'],
    relatedLinks: [
      { label: 'Gifts for Her', href: '/gifts/for-her' },
      { label: "Valentine's Day Gifts", href: '/gifts/valentines-day' },
      { label: 'Anniversary Gifts', href: '/gifts/anniversary' },
      { label: 'Build a Hamper (10% Off)', href: '/hamper' },
    ],
  },
  {
    slug: 'gifts-for-boyfriend-and-husband-india',
    title: 'Gifts for Boyfriend & Husband in India: Practical & Personal Picks',
    metaTitle: "Gifts for Boyfriend & Husband in India | Subwikha's Hub",
    metaDescription:
      'Practical and personal handmade gifts for your boyfriend or husband: resin photo keychains, evil eye bell keychains, Spotify frames and coasters from ₹99.',
    date: '2026-12-07',
    image: '/images/evil-eye-1.webp',
    imageAlt: 'Antique-finish evil eye bell keychain with engraved phoenix and blue evil eye bead',
    answer:
      `Men rarely keep clutter, so the best gifts for a boyfriend or husband are either carried daily or placed on a work desk. Top handmade picks at ${SITE.name} include the Resin Photo Keychain (${rupee(149)}), Evil Eye Bell Keychain (${rupee(99)}), Custom Resin Photo Coaster (${rupee(259)}) and Custom A4 Birthday Frame (${rupee(499)}).`,
    sections: [
      { h: 'Everyday carry vs desk keepsakes', table: {
        head: ['Gift', 'Where he uses it', 'Personalization', 'Price'],
        rows: [
          ['Resin Photo Keychain', 'Bike, car or house keys', 'Your photo in clear resin', '₹149'],
          ['Evil Eye Bell Keychain', 'Keys or backpack', 'Gold, Silver or Bronze finish', '₹99'],
          ['Resin Letter Keychain', 'Keys or bag', 'His initial + glitter/flowers', '₹99'],
          ['Custom Resin Photo Coaster', 'Work desk or coffee table', 'Photo + engraved name or date', '₹259'],
          ['A5 Custom Photo Frame', 'Desk, shelf or bedroom wall', '3 Polaroids + quote + Spotify code', '₹399'],
          ['Custom A4 Birthday Frame', 'Bedroom or studio wall', 'Birthday calendar + up to 6 photos', '₹499'],
        ],
      } },
      { h: 'What works best for a boyfriend on a budget', paras: [
        'If you want something personal under ₹200, a Resin Photo Keychain (₹149) puts a picture of the two of you on his bike or house keys every single day. Pairing it with a ₹99 Evil Eye Bell Keychain keeps the total under ₹250 while giving both protection symbolism and a shared memory.',
      ] },
      { h: 'What works best for a husband on an anniversary or birthday', paras: [
        'For milestone birthdays and anniversaries, the Custom A4 Birthday Frame (₹499 in a dark theme) highlights the exact calendar date alongside six photos, while the A4 Wedding & Couple Frame (₹499) frames a couple portrait over a vintage black-and-white memory collage.',
      ] },
    ],
    related: ['resin-photo-keychain', 'evil-eye-bell-keychain', 'custom-resin-photo-coaster', 'custom-photo-frame', 'custom-a4-birthday-frame'],
    relatedLinks: [
      { label: 'Gifts for Him', href: '/gifts/for-him' },
      { label: 'Gifts for Couples', href: '/gifts/for-couples' },
      { label: 'Birthday Gifts', href: '/gifts/birthday' },
      { label: 'Gifts Under ₹500', href: '/gifts/under-500' },
    ],
  },
  {
    slug: 'gifts-for-mother-and-father-india',
    title: "Gifts for Mother & Father in India: Mother's Day & Father's Day Ideas",
    metaTitle: "Handmade Gifts for Mother & Father India | Subwikha's Hub",
    metaDescription:
      "Meaningful handmade gifts for Mother's Day, Father's Day and parents' anniversaries: photo frames, resin photo coasters, sunflower pots and keepsakes from ₹99.",
    date: '2026-12-07',
    image: '/images/resin-coaster-1.webp',
    imageAlt: 'Custom resin photo coaster with gold and silver foil on a wooden easel',
    answer:
      `Parents appreciate gifts tied to family photos and home spaces rather than novelty gadgets. Handmade gifts for mother and father at ${SITE.name} include Custom 4×4 Frames (${rupee(179)}), Custom Resin Photo Coasters on wooden easels (${rupee(259)}), A4 Couple & Family Frames (${rupee(499)}), Pipe Cleaner Sunflower Pots (${rupee(129)}) and Evil Eye Bell Keychains (${rupee(99)}).`,
    sections: [
      { h: "Thoughtful Mother's Day and Mom birthday ideas", paras: [
        'Mothers tend to keep family photos and small desk blooms where they see them every day. A Pipe Cleaner Sunflower Pot (₹129) brings bright yellow petals to a windowsill or kitchen shelf without ever needing water, while the A5 Custom Photo Frame (₹399) holds three Polaroid family prints and a personal note.',
        'For a smaller token, a Resin Heart Keychain with real pressed flowers (₹99) or a Pink Daisy Keychain (₹49) attaches neatly to her handbag.',
      ] },
      { h: "Practical Father's Day and Dad birthday ideas", paras: [
        'Fathers usually prefer useful keepsakes over decorative clutter. The Evil Eye Bell Keychain (₹99 in antique gold, silver or bronze) works well on scooter, car or house keys, while the Custom Resin Photo Coaster (₹259) sits on his office desk with a family photo and an engraved date.',
        'A Custom 4×4 Frame (₹179) can also hold a devotional print, a family portrait, or a short message for his study table.',
      ] },
      { h: "Gifts for parents' anniversary", paras: [
        'For your parents\' wedding anniversary, the A4 Wedding & Couple Frame (₹499) combines one main colour photo with a vintage black-and-white collage of older family photos and both of their names printed on the design.',
      ] },
    ],
    related: ['custom-4x4-frame', 'custom-resin-photo-coaster', 'pipe-cleaner-sunflower-pot', 'a4-wedding-couple-frame', 'evil-eye-bell-keychain'],
    relatedLinks: [
      { label: 'Photo Gifts', href: '/category/photo-gifts' },
      { label: 'Housewarming Gifts', href: '/gifts/housewarming' },
      { label: 'Wedding & Couple Gifts', href: '/gifts/wedding' },
      { label: 'Gifts Under ₹500', href: '/gifts/under-500' },
    ],
  },
  {
    slug: 'pipe-cleaner-flowers-everlasting-bouquets',
    title: 'Pipe Cleaner Flowers & Bouquets in India: Why Everlasting Blooms Win',
    metaTitle: "Pipe Cleaner Flowers & Bouquets India | Subwikha's Hub",
    metaDescription:
      'Why handmade pipe cleaner flower bouquets and sunflower pots are trending in India: prices from ₹49, colours, durability and care compared to fresh flowers.',
    date: '2026-12-07',
    image: '/images/pipe-bouquet-1.webp',
    imageAlt: 'Handmade pipe cleaner flower bouquet with layered petals wrapped in pink paper and satin ribbon',
    answer:
      `Pipe cleaner flowers (also called chenille-stem or fuzzy-wire flowers) are handcrafted bouquets and desk blooms that never wilt or shed petals. At ${SITE.name}, pipe cleaner keychains start at ${rupee(49)}, the Pipe Cleaner Sunflower Pot is ${rupee(129)}, and a full Pipe Cleaner Flower Bouquet is ${rupee(179)}. Ready in 2–5 business days.`,
    sections: [
      { h: 'What makes pipe cleaner flowers different from artificial plastic flowers', paras: [
        'Factory-made plastic flowers often look stiff and generic. Each pipe cleaner flower is twisted, shaped and layered petal by petal by hand using soft fuzzy chenille stems, giving it a plush velvet-like texture and custom colour combinations.',
        'Because there is no water or pollen, they travel safely across India by courier and sit on hostel desks, office tables and bookshelves for years.',
      ] },
      { h: 'Pipe cleaner flower gifts available at Subwikha\'s Hub', table: {
        head: ['Product', 'What it includes', 'Customizable', 'Price'],
        rows: [
          ['Pipe Cleaner Flower Bouquet', 'Large layered bloom, leaves, paper wrap & satin ribbon', 'Flower colour & size (Small/Medium/Large)', '₹179'],
          ['Pipe Cleaner Sunflower Pot', 'Sunflower + 2 buds in a maroon heart pot', 'Ribbon colour (Red/Gold/Pink/White)', '₹129'],
          ['Pipe Cleaner Flower Keychain', 'Mini flower pot + yellow sunflower charm', 'Pink Daisy, Orange Bloom or Red Rose', '₹49'],
          ['Pink Daisy Keychain', 'Pink daisy pot + sunflower on keyring', 'Fixed handmade design', '₹49'],
          ['Red Rose Keychain', 'Layered red rose + sunflower on keyring', 'Fixed handmade design', '₹49'],
        ],
      } },
      { h: 'How to care for pipe cleaner bouquets', paras: [
        'Keep them dry and dust them lightly with a soft dry brush or gentle air blow every few months. Avoid squashing the petals inside tight luggage, and the stems can always be gently reshaped by hand.',
      ] },
    ],
    related: ['pipe-cleaner-flower-bouquet', 'pipe-cleaner-sunflower-pot', 'pipe-cleaner-flower-keychain', 'red-rose-keychain', 'pink-daisy-keychain'],
    relatedLinks: [
      { label: 'Pipe Cleaner Flowers Category', href: '/category/pipe-cleaner-flowers' },
      { label: 'Bouquets Category', href: '/category/bouquets' },
      { label: 'Gifts Under ₹200', href: '/gifts/under-200' },
    ],
  },
  {
    slug: 'gifts-under-200-india-handmade',
    title: 'Handmade Gifts Under ₹200 in India: 11 Personal Picks From ₹49',
    metaTitle: "Best Handmade Gifts Under ₹200 Guide | Subwikha's Hub",
    metaDescription:
      '12 handmade gifts under ₹200 in India: pipe cleaner rose keychains (₹49), resin letter charms (₹99), animal night lights (₹129) and photo keychains (₹149).',
    date: '2026-12-07',
    image: '/images/pipe-2.webp',
    imageAlt: 'Handmade pipe cleaner pink daisy and flower keychains priced under ₹200',
    answer:
      `Finding a personalized or handmade gift under ₹200 in India is difficult on big portals once shipping is added. At ${SITE.name}, eleven in-stock handmade gifts sit between ${rupee(49)} and ${rupee(199)}—including pipe cleaner keychains (${rupee(49)}), resin charms (${rupee(99)}), sunflower pots (${rupee(129)}), resin photo keychains (${rupee(149)}) and 4×4 frames (${rupee(179)}).`,
    sections: [
      { h: 'Every in-stock gift under ₹200 by price', table: {
        head: ['Gift', 'Price', 'Best for', 'Making time'],
        rows: [
          ['Pipe Cleaner Flower / Pink Daisy / Red Rose Keychain', '₹49', 'Return gifts, friends, Valentine tokens', '2–4 business days'],
          ['Resin Letter / Heart / Globe Keychain', '₹99', 'Birthdays, Friendship Day, couples', '3–5 business days'],
          ['Evil Eye Bell Keychain (Gold/Silver/Bronze)', '₹99', 'Rakhi, siblings, practical everyday gift', '2–4 business days'],
          ['Cute Animal Night Light (Panda/Bear/Unicorn)', '₹129', 'Kids, sisters, cosy desk decor', '2–4 business days'],
          ['Pipe Cleaner Sunflower Pot', '₹129', 'Friends, colleagues, desk gifting', '3–5 business days'],
          ['Resin Photo Keychain', '₹149', 'Best friends, couples, custom photo keepsake', '5–7 business days'],
          ['Pipe Cleaner Flower Bouquet', '₹179', 'Birthdays, anniversaries, everlasting blooms', '3–5 business days'],
          ['Custom 4×4 Frame', '₹179', 'Quotes, small photos, housewarming', '3–5 business days'],
        ],
      } },
      { h: 'Ideas for college gifts, Secret Santa and return gifts under ₹200', paras: [
        'For college Secret Santa or birthday return gifts, the ₹49 pipe cleaner keychains and ₹99 resin initial keychains let you give each person something handmade with their initial or favourite flower colour instead of a generic pen or chocolate bar.',
        'If your budget allows one standout piece at ₹149–₹179, a Resin Photo Keychain or Pipe Cleaner Flower Bouquet feels noticeably more thoughtful than mass-produced mugs.',
      ] },
    ],
    related: ['pipe-cleaner-flower-keychain', 'resin-letter-keychain', 'evil-eye-bell-keychain', 'resin-photo-keychain', 'pipe-cleaner-flower-bouquet', 'custom-4x4-frame'],
    relatedLinks: [
      { label: 'Shop Gifts Under ₹200', href: '/gifts/under-200' },
      { label: 'Friendship Gifts', href: '/gifts/for-friends' },
      { label: 'Gifts Under ₹500', href: '/gifts/under-500' },
    ],
  },
  {
    slug: 'surprise-gifts-long-distance-india',
    title: 'How to Send a Handmade Surprise Gift Across India (Without Spoiling It)',
    metaTitle: "Surprise & Long-Distance Gifts India | Subwikha's Hub",
    metaDescription:
      'How to send a handmade surprise gift across India: anonymous sender options, custom message cards, Spotify frames and PIN-code courier delivery timelines.',
    date: '2026-12-07',
    image: '/images/lamp-1.webp',
    imageAlt: 'Cute silicone animal night light packed as a surprise handmade gift',
    answer:
      `To send a surprise gift across India from ${SITE.name}, select "This is a gift" at checkout, enter the recipient's PIN code and address, type your custom gift card message and optionally hide your sender name. Gifts take 2–7 business days to craft in ${SITE.city}, plus ${SITE.transitTime} courier delivery across ${SITE.countryName}.`,
    sections: [
      { h: 'What travels safely over long distance', paras: [
        'If you are shipping to another city in Tamil Nadu or across India, choose non-perishable handmade keepsakes such as the Pipe Cleaner Flower Bouquet (₹179), A5 Custom Photo Frame (₹399), Custom Resin Photo Coaster (₹259), Resin Photo Keychain (₹149) or Panda Colour-Changing Lamp (₹399).',
        'Chocolate Bouquets (₹299–₹699) include fresh roses, so they are best suited for Coimbatore and nearby Tamil Nadu addresses where transit is shortest.',
      ] },
      { h: 'How anonymous / secret-admirer surprise orders work', paras: [
        'At checkout, tick the gifting option to enter the recipient\'s delivery details separately from your own contact details, add a handwritten card message, and choose to keep your name off the packing slip. We also keep prices off gift-wrapped parcels.',
      ] },
      { h: 'Timeline checklist so it lands on the exact week', paras: [
        'Add making time (2–4 days for keychains/lamps, 3–5 days for bouquets/4×4 frames, 5–7 days for custom photo frames and resin photo gifts) plus 3–4 days for courier transit. Ordering 10–14 days before the birthday or anniversary keeps the surprise stress-free.',
      ] },
    ],
    related: ['custom-photo-frame', 'pipe-cleaner-flower-bouquet', 'panda-colour-changing-lamp', 'resin-photo-keychain'],
    relatedLinks: [
      { label: 'How to Order', href: '/how-to-order' },
      { label: 'Shipping & Delivery Zones', href: '/shipping' },
      { label: 'Gift Finder Quiz', href: '/gift-finder' },
      { label: 'Birthday Gifts', href: '/gifts/birthday' },
    ],
  },
  {
    slug: 'personalized-gifts-in-coimbatore-guide',
    title: 'Personalized Gifts in Coimbatore: Studio Pickup, Local Delivery & Custom Orders',
    metaTitle: "Personalized Gifts in Coimbatore Guide | Subwikha's Hub",
    metaDescription:
      'How custom gift ordering works in Coimbatore: ₹45 local delivery, free studio pickup in Vadavalli and Thondamuthur, design drafts and turnaround times.',
    date: '2026-12-07',
    image: '/images/frame-6.webp',
    imageAlt: 'A4 Wedding and Couple personalized photo frame crafted in Coimbatore',
    answer:
      `Looking for personalized gifts in Coimbatore? ${SITE.name} crafts custom photo frames, chocolate bouquets, resin photo keychains, coasters and pipe cleaner flowers to order in ${SITE.city}. Local delivery is ${rupee(SITE.deliveryChargeFrom)} for main areas (Vadavalli, Thondamuthur, Selvapuram, Perur, Vedapatti), ${rupee(SITE.deliveryChargeOuter)} for outer Coimbatore, or free studio pickup.`,
    sections: [
      { h: 'Coimbatore delivery zones and studio collection', table: {
        head: ['Area', 'Delivery charge', 'Notes'],
        rows: [
          ['Main Coimbatore (Thondamuthur, Vadavalli, Selvapuram, Perur, Vedapatti & nearby)', '₹45', 'Calculated by PIN code at checkout'],
          ['Outer Coimbatore', '₹90', 'Calculated by PIN code at checkout'],
          ['Direct Studio Collection (main area)', 'Free', 'Select Direct Pickup at checkout'],
          ['Rest of Tamil Nadu / Rest of India', '₹150 / ₹200', 'Courier transit ~3–4 days after crafting'],
        ],
      } },
      { h: 'Why ordering online from a Coimbatore studio beats walking store to store', paras: [
        'Walk-in gift shops usually carry pre-printed mugs and cushions, or ask you to wait days without showing a layout preview. On Subwikha\'s Hub, you can crop and preview your photo directly on the product page, pay online (100% or 25%/50% advance with balance on delivery via Razorpay), and approve a design draft on Instagram before we start making your piece.',
      ] },
      { h: 'What Coimbatore customers order most', paras: [
        'Local buyers frequently order fresh-rose Chocolate Bouquets (₹299–₹699) for same-city celebrations, A4 Birthday and Wedding Frames (₹499) for family events, and Pipe Cleaner Flower Bouquets (₹179) or Resin Photo Keychains (₹149) for college and friendship gifting.',
      ] },
    ],
    related: ['chocolate-bouquet', 'a4-wedding-couple-frame', 'custom-a4-birthday-frame', 'custom-resin-photo-coaster', 'pipe-cleaner-flower-bouquet'],
    relatedLinks: [
      { label: 'Gift Shops in Coimbatore', href: '/gift-shops-in-coimbatore' },
      { label: 'Personalized Gifts', href: '/category/personalized' },
      { label: 'Resin Art Coimbatore', href: '/category/resin-art' },
      { label: 'Contact Studio', href: '/contact' },
    ],
  },
];

export const localBlogBySlug = (slug) => localBlogPosts.find((b) => b.slug === slug);
