// Fails the build if a customer-facing component reads a variable before it is
// declared.
//
// This is not a style rule. Reading a `const` before its declaration is a
// temporal-dead-zone error, and the browser throws it as
// "Cannot access 'x' before initialization" - the whole page dies, with an
// error message that names a minified variable and says nothing about the
// component that caused it.
//
// That happened on this site: the cart drawer read the free-delivery
// threshold before declaring it, and because the cart is mounted on every
// page, every page went down.
//
// The lint rule that catches it (react-hooks/immutability) reports it on a
// few admin and game files as well, where the access happens inside an effect
// callback and is therefore harmless. Those are excluded here on purpose -
// this gate is about the code every customer loads.
//
//   npm run check:tdz
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Everything a customer's browser runs, minus the admin panel and the games
// (both are separate experiences with their own rules).
const TARGETS = [
  'src/components',
  'src/context',
  'src/data',
  'src/hooks',
  'src/lib',
  'src/pages/About',
  'src/pages/Categories',
  'src/pages/Category',
  'src/pages/Checkout',
  'src/pages/Contact',
  'src/pages/FAQ',
  'src/pages/Feedback',
  'src/pages/GiftFinder',
  'src/pages/Gifts',
  'src/pages/Hamper',
  'src/pages/Home',
  'src/pages/HowToOrder',
  'src/pages/LocalLanding',
  'src/pages/OrderSuccess',
  'src/pages/Policy',
  'src/pages/ProductDetail',
  'src/pages/Reviews',
  'src/pages/Shop',
  'src/pages/TrackOrder',
  'src/pages/Wishlist',
  'src/seo',
];

let output = '';
try {
  // eslint's own binary, run with node - `npx` is a shell script on Windows
  // and does not survive execFileSync.
  //
  // The rule that matters is `no-use-before-define` with `variables: true`.
  // The React Compiler's own rule (react-hooks/immutability) reports this
  // pattern for functions used inside effects, which is harmless - and, more
  // importantly, it did NOT report the real bug: a const read during render
  // before its own declaration, which is the one that crashes the page.
  output = execFileSync(
    process.execPath,
    [
      path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js'),
      ...TARGETS,
      '--rule', JSON.stringify({ 'no-use-before-define': ['error', { variables: true, functions: false }] }),
      '--format', 'json',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] },
  );
} catch (err) {
  // eslint exits non-zero when it finds problems - that is expected here, so
  // its JSON output on stdout is what matters.
  if (err.stdout) output = err.stdout;
  else {
    console.error('check-tdz: could not run eslint');
    process.exit(1);
  }
}

let results = [];
try {
  results = JSON.parse(output);
} catch {
  console.error('check-tdz: could not read the eslint output');
  process.exit(1);
}

const problems = [];
for (const file of results) {
  for (const m of file.messages) {
    if (m.ruleId === 'no-use-before-define') {
      problems.push(`${path.relative(root, file.filePath)}:${m.line}  ${m.message}`);
    }
  }
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} read-before-declaration error(s) in customer-facing code:`);
  problems.forEach((p) => console.error(`  ${p}`));
  console.error('\nA component that does this crashes the page it is on.\n');
  process.exit(1);
}

console.log(`✓ no read-before-declaration errors in ${TARGETS.length} customer-facing paths`);
