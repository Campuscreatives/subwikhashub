// The checks that run before every production build.
//
//   check-imports.mjs      a broken import must stop the build
//   make-brand-assets.mjs  the logo and the favicons, cut from public/logo.png
//
// The second one is allowed to fail. A machine without sharp, or a logo file
// in an unexpected shape, must not stop a deploy - the committed assets are
// already in public/ and are what the site ships.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// "assets" runs only the brand assets - used before `npm run dev`, where a
// broken import should not stop the dev server from starting.
const mode = process.argv[2] || 'all';

const steps = mode === 'assets'
  ? [{ file: 'make-brand-assets.mjs', fatal: false }]
  : [
    { file: 'check-imports.mjs', fatal: true },
    { file: 'check-tdz.mjs', fatal: true },
    { file: 'make-brand-assets.mjs', fatal: false },
  ];

for (const step of steps) {
  const result = spawnSync(process.execPath, [path.join(here, step.file)], { stdio: 'inherit' });
  if (result.status === 0) continue;
  if (step.fatal) {
    console.error(`prebuild: ${step.file} failed`);
    process.exit(result.status || 1);
  }
  console.warn(`prebuild: ${step.file} did not finish - using the committed brand assets`);
}

process.exit(0);
