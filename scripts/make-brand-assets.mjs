// Builds every brand asset from the one master file, public/logo.png.
//
// The logo is one artwork: a gold monogram on black, with the wordmark and
// the tagline printed under it. That artwork is a single square canvas with a
// lot of empty margin around it, which is why simply putting it in the header
// gives either a blurry smudge (too small) or a picture with half of it cut
// off (cropped). Both were the complaint.
//
// So this script cuts the artwork into the parts the site actually needs —
// and only along the empty bands the artwork itself has, so nothing is
// cropped off:
//
//   logo-mark.webp      the monogram on its own        → the header mark
//   logo-name.webp      "SUBWIKHA'S HUB"              → the header wordmark
//   logo-tagline.webp   "WHERE MEMORIES BECOME GIFTS" → the header tagline
//   logo-lockup.webp    the whole thing, trimmed      → the footer
//   favicon.ico / favicon-16x16.png / favicon-32x32.png / favicon-48x48.png
//   apple-touch-icon.png / favicon.svg / safari-pinned-tab.svg
//
// The cuts are found by looking at the picture, not by guessing coordinates:
// rows that hold no ink at all are the gaps, and the artwork is split at the
// gaps. Change logo.png and re-run this and the assets follow it.
//
// Run it with:  npm run assets
// It also runs automatically before every production build, because a missing
// favicon is a broken brand. If it cannot run (no sharp, an unusual file) it
// says so and lets the build continue — the committed assets are still there.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (name) => path.join(root, 'public', name);
const SRC = pub('logo.png');

// Ink detection. The artwork is gold and cream on black, so luminance is
// enough to tell "mark" from "background".
const INK = 40;
// The mark is cut out of a black canvas, so the tile behind it is the same
// black — otherwise the mark shows up as a darker rectangle inside a lighter
// square.
const BLACK = '#000000';

/* ── ICO container ────────────────────────────────────────────────────────
   An .ico file is a small directory of image payloads. Every modern browser
   reads PNG payloads inside an .ico, which is why this packs PNGs rather
   than hand-rolling BMPs. */
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);              // reserved
  header.writeUInt16LE(1, 2);              // type 1 = icon
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = 6 + 16 * images.length;

  for (const { size, png } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);   // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1);   // height
    entry.writeUInt8(0, 2);                        // palette size
    entry.writeUInt8(0, 3);                        // reserved
    entry.writeUInt16LE(1, 4);                     // colour planes
    entry.writeUInt16LE(32, 6);                    // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...images.map(i => i.png)]);
}

/* ── Read the artwork ──────────────────────────────────────────────────── */
const { data: grey, info } = await sharp(SRC).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

const rowInk = new Array(H).fill(0);
const colInk = new Array(W).fill(0);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (grey[y * W + x] > INK) {
      rowInk[y]++;
      colInk[x]++;
    }
  }
}

const artTop = rowInk.findIndex((n) => n > 0);
const artBottom = H - 1 - [...rowInk].reverse().findIndex((n) => n > 0);
const artLeft = colInk.findIndex((n) => n > 0);
const artRight = W - 1 - [...colInk].reverse().findIndex((n) => n > 0);
const artHeight = artBottom - artTop + 1;

/* The gaps: runs of rows with no ink at all inside the artwork. */
function gapsIn(from, to) {
  const gaps = [];
  let start = -1;
  for (let y = from; y <= to; y++) {
    const empty = rowInk[y] === 0;
    if (empty && start === -1) start = y;
    if (!empty && start !== -1) {
      gaps.push({ start, end: y - 1, length: y - start });
      start = -1;
    }
  }
  if (start !== -1) gaps.push({ start, end: to, length: to - start + 1 });
  return gaps;
}

const minGap = Math.max(4, Math.round(artHeight * 0.015));

/* The artwork is separated into bands by the empty rows between its parts:
   the monogram, then the wordmark, then the tagline. Every band is kept —
   nothing is cropped off — and the parts are written out as they are. */
const gaps = gapsIn(artTop, artBottom).filter((g) => g.length >= minGap);
const bands = [];
{
  let cursor = artTop;
  for (const g of gaps) {
    bands.push({ from: cursor, to: g.start - 1 });
    cursor = g.end + 1;
  }
  bands.push({ from: cursor, to: artBottom });
}

// The monogram is the first band. The last two are the wordmark and the
// tagline — in that order, and the wordmark is the larger of the two.
const markBand = bands[0];
const nameBand = bands.length >= 3 ? bands[bands.length - 2] : bands[bands.length - 1];
const tagBand = bands.length >= 3 ? bands[bands.length - 1] : null;

/**
 * The horizontal extent of the ink inside a band of rows.
 *
 * Every row counts: a line of text starts at its widest row, not at the
 * first one, and taking the first row's edge would cut the beginning of the
 * word off.
 */
function xRangeOf(from, to) {
  let left = W;
  let right = -1;
  for (let y = from; y <= to; y++) {
    let rowLeft = -1;
    let rowRight = -1;
    for (let x = 0; x < W; x++) {
      if (grey[y * W + x] > INK) { rowLeft = x; break; }
    }
    for (let x = W - 1; x >= 0; x--) {
      if (grey[y * W + x] > INK) { rowRight = x; break; }
    }
    if (rowLeft === -1) continue;
    if (rowLeft < left) left = rowLeft;
    if (rowRight > right) right = rowRight;
  }
  return {
    left: right === -1 ? artLeft : left,
    right: right === -1 ? artRight : right,
  };
}

/**
 * Cuts a band of rows out of the master file and writes it as a webp.
 * The band is trimmed to the ink it actually contains, so no empty margin
 * is carried into the header.
 */
async function writeBand(file, from, to, width) {
  if (to < from) throw new Error(`nothing to cut for ${file}`);
  const { left, right } = xRangeOf(from, to);
  const bandWidth = right - left + 1;
  const band = await sharp(SRC)
    .extract({ left, top: from, width: bandWidth, height: to - from + 1 })
    .resize({ width })
    .webp({ quality: 92, effort: 6 })
    .toBuffer();
  fs.writeFileSync(pub(file), band);
  return { file, width, height: Math.round((to - from + 1) * (width / bandWidth)) };
}

const mark = await writeBand('logo-mark.webp', markBand.from, markBand.to, 512);
const name = await writeBand('logo-name.webp', nameBand.from, nameBand.to, 760);
const tagline = tagBand
  ? await writeBand('logo-tagline.webp', tagBand.from, tagBand.to, 760)
  : { file: 'logo-tagline.webp', width: 0, height: 0 };

const { left: lockLeft, right: lockRight } = xRangeOf(artTop, artBottom);
const lockup = await sharp(SRC)
  .extract({ left: lockLeft, top: artTop, width: lockRight - lockLeft + 1, height: artHeight })
  .resize({ width: 900 })
  .webp({ quality: 92, effort: 6 })
  .toBuffer();
fs.writeFileSync(pub('logo-lockup.webp'), lockup);

/* ── Favicons ──────────────────────────────────────────────────────────────
   All of them are cut from the monogram, because the wordmark is unreadable
   at 16 pixels and a favicon should be the mark. */
const markBuf = await sharp(pub('logo-mark.webp')).png().toBuffer();

async function tile(size, { scale = 0.88, ring = false } = {}) {
  const inner = Math.round(size * scale);
  const glyph = await sharp(markBuf)
    .resize({ width: inner, height: inner, fit: 'inside' })
    .png()
    .toBuffer();

  const layers = [];
  if (ring) {
    const inset = Math.round(size * 0.055);
    const stroke = Math.max(1, Math.round(size * 0.028));
    layers.push({
      input: Buffer.from(
        `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
        `<rect x="${inset}" y="${inset}" width="${size - inset * 2}" height="${size - inset * 2}" ` +
        `rx="${Math.round(size * 0.22)}" fill="none" stroke="#D4AF37" stroke-width="${stroke}"/></svg>`
      ),
      gravity: 'center',
    });
  }
  layers.push({ input: glyph, gravity: 'center' });

  return sharp({ create: { width: size, height: size, channels: 3, background: BLACK } })
    .composite(layers)
    .png()
    .toBuffer();
}

const icon16 = await tile(16);
const icon32 = await tile(32);
const icon48 = await tile(48);
const apple = await tile(180, { scale: 0.6, ring: true });

fs.writeFileSync(pub('favicon-16x16.png'), icon16);
fs.writeFileSync(pub('favicon-32x32.png'), icon32);
fs.writeFileSync(pub('favicon-48x48.png'), icon48);
fs.writeFileSync(pub('apple-touch-icon.png'), apple);
fs.writeFileSync(pub('favicon.ico'), packIco([
  { size: 16, png: icon16 },
  { size: 32, png: icon32 },
  { size: 48, png: icon48 },
]));

/* favicon.svg — the real mark, embedded as a PNG inside an SVG so that it
   stays crisp at whatever size the browser asks for. The PNG is palettised
   and kept small, because a favicon is fetched on every page. */
const markMeta = await sharp(markBuf).metadata();
const markSvgPng = await sharp(markBuf)
  .resize({ width: 256 })
  .png({ palette: true, quality: 92, effort: 8 })
  .toBuffer();
const markSvgMeta = await sharp(markSvgPng).metadata();
const markData = `data:image/png;base64,${markSvgPng.toString('base64')}`;
fs.writeFileSync(pub('favicon.svg'), Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
  `viewBox="0 0 ${markSvgMeta.width} ${markSvgMeta.height}" width="${markSvgMeta.width}" height="${markSvgMeta.height}">` +
  `<image href="${markData}" xlink:href="${markData}" ` +
  `width="${markSvgMeta.width}" height="${markSvgMeta.height}"/></svg>`
));

/* safari-pinned-tab.svg — Safari's mask icon is painted as a flat shape, so
   the mark is turned into its silhouette: the ink becomes the alpha, the
   colour becomes black (Safari colours it itself). */
const inkAlpha = await sharp(markBuf)
  .greyscale()
  .threshold(INK)
  .raw()
  .toBuffer({ resolveWithObject: true });
const maskPng = await sharp(Buffer.alloc(markMeta.width * markMeta.height * 3), {
  raw: { width: markMeta.width, height: markMeta.height, channels: 3 },
})
  .joinChannel(inkAlpha.data, { raw: { width: markMeta.width, height: markMeta.height, channels: 1 } })
  .png({ compressionLevel: 9 })
  .toBuffer();
const maskData = `data:image/png;base64,${maskPng.toString('base64')}`;
fs.writeFileSync(pub('safari-pinned-tab.svg'), Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
  `viewBox="0 0 ${markMeta.width} ${markMeta.height}" width="${markMeta.width}" height="${markMeta.height}">` +
  `<image href="${maskData}" xlink:href="${maskData}" ` +
  `width="${markMeta.width}" height="${markMeta.height}"/></svg>`
));

console.log('brand assets written from public/logo.png');
console.log(`  artwork          rows ${artTop}–${artBottom}, columns ${artLeft}–${artRight}`);
console.log(`  mark             rows ${markBand.from}–${markBand.to}`);
console.log(`  name             rows ${nameBand.from}–${nameBand.to}`);
console.log(`  tagline          rows ${tagBand ? `${tagBand.from}–${tagBand.to}` : 'none'}`);
console.log(`  logo-mark.webp     ${mark.width}×${mark.height}`);
console.log(`  logo-name.webp     ${name.width}×${name.height}`);
console.log(`  logo-tagline.webp  ${tagline.width}×${tagline.height}`);
console.log('  favicon.ico (16/32/48), favicon-16x16.png, favicon-32x32.png, favicon-48x48.png,');
console.log('  apple-touch-icon.png (180), favicon.svg, safari-pinned-tab.svg');
