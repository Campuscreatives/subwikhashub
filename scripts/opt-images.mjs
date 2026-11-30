import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const dir = 'public/images';
const files = fs.readdirSync(dir).filter(f => /\.webp$/i.test(f));
let before = 0, after = 0;
for (const f of files) {
  const p = path.join(dir, f);
  const src = fs.readFileSync(p);
  before += src.length;
  const out = await sharp(src)
    .webp({ quality: 74, effort: 6, smartSubsample: true })
    .toBuffer();
  // Only keep the smaller file - never make an image bigger.
  if (out.length < src.length) {
    fs.writeFileSync(p, out);
    after += out.length;
    console.log(String(Math.round(src.length/1024)).padStart(4) + 'KB -> ' + String(Math.round(out.length/1024)).padStart(3) + 'KB  ' + f);
  } else {
    after += src.length;
    console.log('   kept   ' + f);
  }
}
console.log('TOTAL ' + Math.round(before/1024) + 'KB -> ' + Math.round(after/1024) + 'KB');
