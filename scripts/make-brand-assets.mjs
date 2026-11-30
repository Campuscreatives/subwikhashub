// Builds every brand asset from the one master file, public/logo.png.
//
// The master is one drawing, and it is worth being precise about what is in
// it, because everything below is cut along its own lines:
//
//   • an interlocked SH ligature — the shop's initials, in one letterform;
//   • a brush stroke that leaves the S and sweeps right, tapering to a point
//     — the gesture of something being written by hand and then given away;
//   • the artwork's own lettering, "SUBW⟨nib⟩KHA'S HUB", in which the "I" is
//     not a letter but a fountain-pen nib;
//   • the tagline, "WHERE MEMORIES BECOME GIFTS".
//
// The site does not use the master file directly: it is a 2000×2000 canvas
// with a great deal of empty margin around it, so dropping it into a header
// gives either a blurry smudge or a picture with half of it cut off. Instead
// the drawing is taken apart, and each part is asked to do one job:
//
//   logo-ligature-gold.webp  the SH monogram          → the mark
//   logo-nib-gold.webp       the pen-nib              → the "I" of the name
//   logo-rule.webp           the brush stroke, laid   → the rule that ties
//                            flat and tapering          the mark to the name
//   logo-name-gold.webp      the artwork's lettering  → the share card
//   logo-square.png          the whole thing, square  → the schema logo
//   favicon.ico / favicon-16x16.png / favicon-32x32.png / favicon-48x48.png
//   apple-touch-icon.png / favicon.svg / safari-pinned-tab.svg
//
// The cuts are found by looking at the picture, not by guessing coordinates:
// rows that hold no ink at all are the gaps between the parts, and the
// artwork is split at those gaps. Change logo.png and re-run this and the
// assets follow it.
//
// One more thing happens here. The master is champagne gold (#c9a872); the
// site is gold #d4af37. Close enough to be friends, far enough apart to be
// strangers — as they were, the mark looked like it belonged somewhere else.
// So the gold is restated in the site's own colour, keeping the artwork's
// shading and its white keyline. Nothing is redrawn. Only the colour is
// restated, so the mark and the type are finally the same material.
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
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (grey[y * W + x] > INK) rowInk[y]++;
  }
}

const artTop = rowInk.findIndex((n) => n > 0);
const artBottom = H - 1 - [...rowInk].reverse().findIndex((n) => n > 0);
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
const bands = [];
{
  const gaps = gapsIn(artTop, artBottom).filter((g) => g.length >= minGap);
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

/** The vertical ink runs in one column, within a band of rows. */
function columnRuns(x, from, to) {
  const runs = [];
  let start = -1;
  for (let y = from; y <= to; y++) {
    const ink = grey[y * W + x] > INK;
    if (ink && start === -1) start = y;
    if (!ink && start !== -1) { runs.push([start, y - 1]); start = -1; }
  }
  if (start !== -1) runs.push([start, to]);
  return runs;
}

/** The horizontal extent of the ink inside a band of rows. */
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
  return { left: right === -1 ? 0 : left, right };
}

/* ── Where does the ligature end and the brush stroke begin? ──────────────
   The stroke leaves the S and runs to the right edge of the artwork. It is
   recognisable because, for its whole length, a column through it holds a
   single stroke of even height — whereas the letters hold several runs, or
   one that changes shape. So the stroke is found by walking left from the
   edge and stopping where that stops being true.

   The cut lands a few pixels before the split, so the last curl of the S is
   kept with the letter rather than cut off mid-stroke. */
function findStrokeSplit(from, to) {
  const maxStroke = Math.round((to - from) * 0.1);
  let split = xRangeOf(from, to).right;
  for (let x = split; x >= 0; x--) {
    const runs = columnRuns(x, from, to);
    if (runs.length !== 1) break;
    if (runs[0][1] - runs[0][0] + 1 > maxStroke) break;
    split = x;
  }
  return split;
}

const markSpan = xRangeOf(markBand.from, markBand.to);
const strokeSplit = findStrokeSplit(markBand.from, markBand.to);
// A few pixels of overlap, so the S's terminal curl stays whole.
const ligatureRight = strokeSplit - 6;
const ligatureLeft = markSpan.left;
const strokeLeft = ligatureRight + 1;
const strokeRight = markSpan.right;

/* ── Where is the nib? ────────────────────────────────────────────────────
   In the wordmark, the "I" of SUBWIKHA is not a letter — it is a fountain-pen
   nib, and it is taller than the letters around it, reaching past their
   cap-height and below their baseline. It is also a shape of its own, not
   joined to any letter, which is what makes it easy to pick out: it is the
   only thing in the band that reaches the top of it.

   The nib is drawn in two pieces — the spearhead, and the shaft below it —
   with its own decoration between, so the pieces have to be gathered back
   together. The band is broken into its separate shapes, the one that
   reaches highest is taken as the spearhead, and everything that sits
   directly under it is added to it. */
function findNib(from, to) {
  // Label the ink in the band into separate shapes (8-connected).
  const label = new Int32Array(W * (to - from + 1)).fill(-1);
  const shapes = [];
  const stack = [];
  for (let y = from; y <= to; y++) {
    for (let x = 0; x < W; x++) {
      if (grey[y * W + x] <= INK) continue;
      if (label[(y - from) * W + x] !== -1) continue;
      const id = shapes.length;
      const shape = { left: x, right: x, top: y, bottom: y };
      stack.push([x, y]);
      label[(y - from) * W + x] = id;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        if (cx < shape.left) shape.left = cx;
        if (cx > shape.right) shape.right = cx;
        if (cy < shape.top) shape.top = cy;
        if (cy > shape.bottom) shape.bottom = cy;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= W || ny < from || ny > to) continue;
            if (grey[ny * W + nx] <= INK) continue;
            if (label[(ny - from) * W + nx] !== -1) continue;
            label[(ny - from) * W + nx] = id;
            stack.push([nx, ny]);
          }
        }
      }
      shapes.push(shape);
    }
  }
  // The spearhead is the shape that reaches the highest.
  const head = shapes.reduce((a, b) => (b.top < a.top ? b : a), shapes[0]);
  // Gather in everything sitting directly under it.
  let group = { left: head.left, right: head.right, top: head.top, bottom: head.bottom };
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of shapes) {
      if (s.left > group.right || s.right < group.left) continue;      // not under it
      if (s.top < group.top) continue;                                 // above it
      if (s.top > group.bottom + 14) continue;                         // too far below
      if (s.bottom <= group.bottom && s.top >= group.top) continue;    // already in
      group.left = Math.min(group.left, s.left);
      group.right = Math.max(group.right, s.right);
      group.top = Math.min(group.top, s.top);
      group.bottom = Math.max(group.bottom, s.bottom);
      grew = true;
    }
  }
  return group;
}

/* ── Cutting, colouring, writing ────────────────────────────────────────── */

/**
 * Turns a black canvas into transparency.
 *
 * The artwork is gold and cream on black, which is the brand — but a black
 * box cannot sit on a light surface, and it cannot be laid over a photograph
 * without a visible rectangle. So the black becomes transparent: the
 * brightness of each pixel decides how opaque it is, and the gold and the
 * cream outline keep their own colour.
 */
async function toTransparent(srcBuf) {
  const { data, info } = await sharp(srcBuf)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const alpha = Buffer.alloc(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * channels];
    const g = data[i * channels + 1];
    const b = data[i * channels + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // ×2.2 makes the gold fully opaque while the soft edge around it stays
    // soft; pure black stays pure transparent.
    alpha[i] = Math.min(255, Math.round(lum * 2.2));
  }
  return sharp(data, { raw: { width, height, channels } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .webp({ quality: 92, effort: 6 })
    .toBuffer();
}

/**
 * The artwork, restated in the site's own gold.
 *
 * The fill becomes the brand gold, keeping its own shading (a pixel's
 * brightness scales the gold rather than replacing it), and the white keyline
 * is left alone, because that crisp white edge is what makes the drawing look
 * like gold foil rather than a flat sticker.
 */
const GOLD = [212, 175, 55];   // --gold

async function toBrandGold(srcBuf) {
  const { data, info } = await sharp(srcBuf)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * channels];
    const g = data[i * channels + 1];
    const b = data[i * channels + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const alpha = Math.min(255, Math.round(lum * 2.2));
    if (Math.min(r, g, b) > 225) {
      // The white keyline stays white.
      out[i * 4] = 255; out[i * 4 + 1] = 255; out[i * 4 + 2] = 255;
    } else {
      // The artwork's gold sits at about 172 luminance; brighter gold keeps
      // its brightness, darker gold darkens in step.
      const k = Math.min(1.3, lum / 172);
      out[i * 4] = Math.min(255, Math.round(GOLD[0] * k));
      out[i * 4 + 1] = Math.min(255, Math.round(GOLD[1] * k));
      out[i * 4 + 2] = Math.min(255, Math.round(GOLD[2] * k));
    }
    out[i * 4 + 3] = alpha;
  }
  return sharp(out, { raw: { width, height, channels: 4 } })
    .webp({ quality: 92, effort: 6 })
    .toBuffer();
}

/** The ink bounds of a region of the master artwork. */
function trimInk(left, top, width, height) {
  let L = Infinity, R = -1, T = Infinity, B = -1;
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) {
      if (grey[y * W + x] > INK) {
        if (x < L) L = x;
        if (x > R) R = x;
        if (y < T) T = y;
        if (y > B) B = y;
      }
    }
  }
  if (R === -1) throw new Error('no ink in that region');
  return { left: L, right: R, top: T, bottom: B };
}

/**
 * Cuts a region out of the master artwork, trims it to its ink, and writes it
 * in the site's gold with the black turned into transparency.
 */
async function writeRegion(file, region, width) {
  const { left, top, width: rw, height: rh } = region;
  const b = trimInk(left, top, rw, rh);
  const cut = await sharp(SRC)
    .extract({ left: b.left, top: b.top, width: b.right - b.left + 1, height: b.bottom - b.top + 1 })
    .resize({ width })
    .png()
    .toBuffer();
  fs.writeFileSync(pub(file), await toBrandGold(cut));
  return { file, width, height: Math.round((b.bottom - b.top + 1) * (width / (b.right - b.left + 1))) };
}

/* ── The parts ──────────────────────────────────────────────────────────── */

const ligature = await writeRegion('logo-ligature-gold.webp', {
  left: ligatureLeft,
  top: markBand.from,
  width: ligatureRight - ligatureLeft + 1,
  height: markBand.to - markBand.from + 1,
}, 420);

const nibSpan = findNib(nameBand.from, nameBand.to);
if (!nibSpan) throw new Error('could not find the pen-nib in the wordmark');
const nib = await writeRegion('logo-nib-gold.webp', {
  left: nibSpan.left,
  top: nameBand.from,
  width: nibSpan.right - nibSpan.left + 1,
  height: nameBand.to - nameBand.from + 1,
}, 96);

// The artwork's own lettering, cut from the same picture.
const nameSpan = xRangeOf(nameBand.from, nameBand.to);
const nameCut = await sharp(SRC)
  .extract({
    left: nameSpan.left,
    top: nameBand.from,
    width: nameSpan.right - nameSpan.left + 1,
    height: nameBand.to - nameBand.from + 1,
  })
  .resize({ width: 760 })
  .png()
  .toBuffer();
fs.writeFileSync(pub('logo-name-gold.webp'), await toBrandGold(nameCut));

/* ── The rule ──────────────────────────────────────────────────────────────
   The brush stroke that leaves the S is the brand's own gesture: it starts
   heavy and lifts off to a point. Laid flat, it is a calligraphic rule — the
   same stroke, running under the name, fading away at the far end instead of
   ending in a hard edge.

   The hook where the stroke leaves the S is trimmed off, because that is
   where the letterform takes over; what remains is the pure taper. */
const strokeBand = trimInk(strokeLeft, markBand.from, strokeRight - strokeLeft + 1, markBand.to - markBand.from + 1);
const strokeCut = await sharp(SRC)
  .extract({
    left: strokeBand.left,
    top: strokeBand.top,
    width: strokeBand.right - strokeBand.left + 1,
    height: strokeBand.bottom - strokeBand.top + 1,
  })
  .resize({ width: 560 })
  .png()
  .toBuffer();
const strokeGold = await toBrandGold(strokeCut);
const strokeMeta = await sharp(strokeGold).metadata();
const rule = await sharp(strokeGold)
  .extract({
    left: Math.round(strokeMeta.width * 0.16),
    top: 0,
    width: Math.round(strokeMeta.width * 0.84),
    height: strokeMeta.height,
  })
  .resize({ width: 1200, height: 24, fit: 'fill' })
  .webp({ quality: 92, effort: 6 })
  .toBuffer();
fs.writeFileSync(pub('logo-rule.webp'), rule);

/* ── The square logo, for the schema and for anything that needs one ─────
   Search engines want a square logo for an organisation, and the master
   file is a square canvas with the whole drawing on it. So the drawing is
   trimmed to its ink and centred on a black square — the same picture, just
   with the dead margin taken off. */
const fullSpan = xRangeOf(artTop, artBottom);
const squareSide = 1000;
const artwork = await sharp(SRC)
  .extract({
    left: fullSpan.left,
    top: artTop,
    width: fullSpan.right - fullSpan.left + 1,
    height: artBottom - artTop + 1,
  })
  .resize({ width: Math.round(squareSide * 0.86), height: Math.round(squareSide * 0.86), fit: 'inside' })
  .png()
  .toBuffer();
const artworkMeta = await sharp(artwork).metadata();
await sharp({
  create: { width: squareSide, height: squareSide, channels: 3, background: BLACK },
})
  .composite([{
    input: artwork,
    left: Math.round((squareSide - artworkMeta.width) / 2),
    top: Math.round((squareSide - artworkMeta.height) / 2),
  }])
  .png({ compressionLevel: 9 })
  .toFile(pub('logo-square.png'));

/* ── Favicons ──────────────────────────────────────────────────────────────
   All of them are cut from the ligature, because the wordmark is unreadable
   at 16 pixels and a favicon should be the mark. */
async function tile(size, { scale = 0.88, ring = false } = {}) {
  const inner = Math.round(size * scale);
  // The favicon is cut from the ligature, not from the full mark. The full
  // mark carries the long brush stroke that leaves the S, and at 16 pixels
  // that stroke takes most of the width and shrinks the letters to a smudge.
  // The ligature on its own is the initials, and that is what a favicon
  // should be.
  const glyph = await sharp(pub('logo-ligature-gold.webp'))
    .resize({ height: inner, fit: 'inside' })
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

/* favicon.svg — the ligature, embedded as a PNG inside an SVG so that it
   stays crisp at whatever size the browser asks for. The PNG is palettised
   and kept small, because a favicon is fetched on every page. */
const markBuf = await sharp(pub('logo-ligature-gold.webp')).png().toBuffer();
const markMeta = await sharp(markBuf).metadata();
const markSvgPng = await sharp(markBuf)
  .resize({ height: 256 })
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
console.log(`  artwork          rows ${artTop}–${artBottom}, columns ${fullSpan.left}–${fullSpan.right}`);
console.log(`  ligature         columns ${ligatureLeft}–${ligatureRight}`);
console.log(`  brush stroke     columns ${strokeLeft}–${strokeRight}`);
console.log(`  pen-nib          columns ${nibSpan.left}–${nibSpan.right}`);
console.log(`  wordmark         rows ${nameBand.from}–${nameBand.to}`);
console.log(`  logo-ligature-gold.webp  ${ligature.width}×${ligature.height}`);
console.log(`  logo-nib-gold.webp       ${nib.width}×${nib.height}`);
console.log('  logo-name-gold.webp, logo-rule.webp, logo-square.png');
console.log('  favicon.ico (16/32/48), favicon-16x16.png, favicon-32x32.png, favicon-48x48.png,');
console.log('  apple-touch-icon.png (180), favicon.svg, safari-pinned-tab.svg');
