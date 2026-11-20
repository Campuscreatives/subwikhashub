// Checks that every relative import in the project resolves to a real file.
//
// Why this exists: a broken import like `import { SITE } from '../site.js'`
// (when the file is actually `src/data/site.js`) is invisible to `vite build`
// — the client bundle never touches it — but it breaks the Vercel serverless
// function build, which fails the DEPLOYMENT (not the build). That is a
// miserable way to find out, because the build log looks perfectly green.
//
// This runs as `prebuild`, so a wrong path fails the local build in a second
// instead of failing a production deploy.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(SELF), '..');
const dirs = ['src', 'api', 'scripts'];
const extensions = ['.js', '.jsx', '.mjs'];
const problems = [];
let checked = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walk(full);
    } else if (extensions.includes(path.extname(entry.name))) {
      checkFile(full);
    }
  }
}

function checkFile(file) {
  // This file contains the import pattern itself as example text — scanning it
  // would report its own regex literals as broken imports.
  if (path.resolve(file) === path.resolve(SELF)) return;
  const src = fs.readFileSync(file, 'utf8')
    // Comments are prose, not code — an example path in a comment ("a broken
    // import like `from '../site.js'`") must not be reported as a real import.
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  // `from './x'` and `import('./x')` — relative specifiers only.
  const importRe = /(?:from\s+|import\s*\(\s*)['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = importRe.exec(src)) !== null) {
    const spec = m[1];
    checked++;
    const base = path.resolve(path.dirname(file), spec);
    const candidates = [
      base,
      `${base}.js`,
      `${base}.jsx`,
      `${base}.mjs`,
      path.join(base, 'index.js'),
      path.join(base, 'index.jsx'),
    ];
    if (!candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile())) {
      problems.push(`${path.relative(root, file)}  ->  ${spec}`);
    }
  }
}

for (const d of dirs) {
  const dir = path.join(root, d);
  if (fs.existsSync(dir)) walk(dir);
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} broken import(s):`);
  problems.forEach((p) => console.error(`  ${p}`));
  console.error('\nThese would break the Vercel serverless function build (the client build would not catch them).\n');
  process.exit(1);
}

console.log(`✓ ${checked} relative imports all resolve`);
