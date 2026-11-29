// Builds small versions of every product photograph and records their real
// widths in src/data/imageVariants.json.
//
// A product card shows its photo at about 180 px on a phone and 300 px on a
// desktop, but the file being downloaded was 1080 px wide and 80–160 KB.
// Thirty-eight of those on the shop page was 2.8 MB of download and, worse,
// 2.8 MB of main-thread image decoding before the page could finish
// painting. With these variants the browser picks the 300 px file and the
// decoding cost falls by roughly five times.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'public/images';
const WIDTHS = [300, 600, 1200];
const manifest = {};

const files = fs.readdirSync(DIR).filter(f => /\.webp$/i.test(f));
for (const f of files) {
  const src = path.join(DIR, f);
  const meta = await sharp(src).metadata();
  const base = f.replace(/\.webp$/i, '');
  const entry = {};
  for (const w of WIDTHS) {
    if (w >= meta.width) continue;
    const out = path.join(DIR, `${base}-${w}.webp`);
    await sharp(src).resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 74, effort: 5, smartSubsample: true }).toFile(out);
    const outMeta = await sharp(out).metadata();
    entry[String(outMeta.width)] = Math.round(fs.statSync(out).size / 1024);
  }
  entry[String(meta.width)] = Math.round(fs.statSync(src).size / 1024);
  manifest[`/images/${f}`] = entry;
}
fs.writeFileSync('src/data/imageVariants.json', JSON.stringify(manifest, null, 0));
const sample = Object.entries(manifest).slice(0, 3);
console.log('variants for', Object.keys(manifest).length, 'images');
for (const [k, v] of sample) console.log(' ', k, JSON.stringify(v));
