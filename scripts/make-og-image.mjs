// Generates public/og-image.jpg - the 1200×630 social/link-preview card (product collage +
// brand identity) used as og:image / twitter:image on every page. The logo stays a logo (Organization
// schema); this is the share image. Re-run after changing product photos:  node scripts/make-og-image.mjs
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const img = (n) => path.join(root, 'public', 'images', n);

const W = 1200, H = 630;
const GOLD = '#c9a84c';

// 2×2 collage on the right (each tile 250×250 with a gap), text panel on the left.
const tile = 262, gap = 14;
const gridX = W - 2 * tile - gap - 44;
const gridY = (H - 2 * tile - gap) / 2;
const photos = ['bouquet-1.webp', 'frame-1.webp', 'resin-coaster-1.webp', 'lamp-1.webp'];

const tiles = await Promise.all(photos.map(async (f) =>
  sharp(img(f)).resize(tile, tile, { fit: 'cover', position: 'attention' })
    .composite([{ input: Buffer.from(`<svg width="${tile}" height="${tile}"><rect x="1" y="1" width="${tile - 2}" height="${tile - 2}" rx="10" fill="none" stroke="${GOLD}" stroke-opacity="0.55" stroke-width="2"/></svg>`) }])
    .png().toBuffer()));

/* The brand identity, exactly as it appears on the site: the interlocked SH
   ligature, the artwork's own lettering beside it (which carries the pen-nib
   as its "I"), and the ribbon laid flat as the rule underneath.

   These are the very same files the header uses, so a link preview and the
   page it points at are recognisably the same shop. */
const pub = (n) => path.join(root, 'public', n);

async function piece(file, height) {
  if (!fs.existsSync(pub(file))) return null;
  const m = await sharp(pub(file)).metadata();
  const width = Math.round((m.width / m.height) * height);
  const input = await sharp(pub(file))
    .resize({ width, height, fit: 'contain' })
    .png()
    .toBuffer();
  return { input, width, height };
}

const LIG_H = 118;
const NAME_H = 40;
const lig = await piece('logo-ligature-gold.webp', LIG_H);
const name = await piece('logo-name-gold.webp', NAME_H);

const LOCKUP_X = 62;
const LOCKUP_Y = 132;
const ligW = lig ? lig.width : 0;
const nameX = lig ? LOCKUP_X + ligW + 26 : LOCKUP_X;
const nameW = name ? name.width : 0;
const lockupW = (lig ? ligW + 26 : 0) + nameW;
const RULE_Y = LOCKUP_Y + LIG_H + 16;

const svg = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a0a0a"/><stop offset="1" stop-color="#1a1508"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="14" fill="none" stroke="${GOLD}" stroke-opacity="0.5" stroke-width="2"/>
  <text x="${LOCKUP_X}" y="${RULE_Y + 34}" font-family="Georgia, 'Times New Roman', serif" font-size="26" font-style="italic" fill="#e8e0d0">Where Memories Become Gifts</text>
  <text x="${LOCKUP_X}" y="${RULE_Y + 88}" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#e8e0d0">Handmade customized gifts</text>
  <text x="${LOCKUP_X}" y="${RULE_Y + 122}" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#e8e0d0">Chocolate bouquets · Resin art</text>
  <text x="${LOCKUP_X}" y="${RULE_Y + 156}" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#e8e0d0">Photo frames · Keychains</text>
  <text x="${LOCKUP_X}" y="572" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="2" fill="${GOLD}">COIMBATORE · DELIVERED ACROSS INDIA</text>
</svg>`);

const composites = tiles.map((input, i) => ({
  input,
  left: Math.round(gridX + (i % 2) * (tile + gap)),
  top: Math.round(gridY + Math.floor(i / 2) * (tile + gap)),
}));

// The ligature and the name, the name sitting on the ligature's baseline.
if (lig) composites.push({ input: lig.input, left: LOCKUP_X, top: LOCKUP_Y });
if (name) {
  composites.push({
    input: name.input,
    left: nameX,
    top: Math.round(LOCKUP_Y + LIG_H - NAME_H - 22),
  });
}

// The ribbon, laid flat as the rule beneath - the same stroke that leaves
// the S on the site.
const rulePath = pub('logo-rule.webp');
if (fs.existsSync(rulePath)) {
  const rule = await sharp(rulePath)
    .resize({ width: Math.max(lockupW, 300), height: 9, fit: 'fill' })
    .png()
    .toBuffer();
  composites.push({ input: rule, left: LOCKUP_X, top: RULE_Y });
}

await sharp(svg)
  .composite(composites)
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(root, 'public', 'og-image.jpg'));

console.log('wrote public/og-image.jpg (1200×630)');
