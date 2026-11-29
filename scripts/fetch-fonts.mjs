// Downloads the two brand fonts from Google Fonts into public/fonts/ and writes
// the @font-face rules for them.
//
// Why: the site loaded its fonts from fonts.googleapis.com with a
// non-blocking stylesheet, so the text was painted in the fallback face and
// then swapped when the webfont arrived. On the homepage that swap moved the
// hero — the single biggest layout shift on the site (0.088 of a 0.102 total
// CLS). Hosting the fonts ourselves, referenced from the render-blocking
// stylesheet, means they are usually there before the first paint, so there is
// no swap to shift anything — and it saves a third-party connection.
import fs from 'node:fs';
import path from 'node:path';

const CSS_URL = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600;1,700&family=Nunito:wght@300;400;500;600;700&display=swap';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const OUT = 'public/fonts';
const KEEP = ['latin', 'latin-ext'];

fs.mkdirSync(OUT, { recursive: true });

const css = await (await fetch(CSS_URL, { headers: { 'User-Agent': UA } })).text();
const blocks = css.split('@font-face').slice(1);

const rules = [];
for (const raw of blocks) {
  const block = '@font-face' + raw.split('}')[0] + '}';
  const family = /font-family:\s*'([^']+)'/.exec(block)?.[1];
  const style = /font-style:\s*([^;]+);/.exec(block)?.[1].trim() || 'normal';
  const weight = /font-weight:\s*([^;]+);/.exec(block)?.[1].trim() || '400';
  const url = /url\((https:[^)]+)\)/.exec(block)?.[1];
  const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1] || '';
  const comment = /\/\*\s*([a-z-]+)\s*\*\//.exec(raw)?.[1] || '';
  if (!family || !url) continue;
  if (!KEEP.includes(comment)) continue;

  const file = `${family.toLowerCase().replace(/\s+/g, '-')}-${style}-${comment}.woff2`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) { console.log('FAIL', url); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(path.join(OUT, file), buf);
  console.log(`${file}  ${Math.round(buf.length / 1024)}KB  (${family} ${style} ${weight})`);
  rules.push({ family, style, weight, file, range });
}

// One @font-face per file. The files are variable fonts, so the weight range
// is declared rather than one rule per weight.
const out = `/* Subwikha's Hub brand fonts, hosted here rather than pulled from
   fonts.googleapis.com. See scripts/fetch-fonts.mjs for why. */
${rules.map(r => `@font-face {
  font-family: '${r.family}';
  font-style: ${r.style};
  font-weight: ${r.weight};
  font-display: swap;
  src: url('/fonts/${r.file}') format('woff2');
  unicode-range: ${r.range};
}`).join('\n')}
`;
fs.writeFileSync('src/styles/fonts.css', out);
console.log('\nwrote src/styles/fonts.css with', rules.length, 'rules');
