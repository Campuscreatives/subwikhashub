// Turns the downloaded Firebase service-account JSON into the single line you
// paste into Vercel.
//
// Why this exists: the service account file is a multi-line JSON, and most
// dashboards mangle multi-line values — they strip the newlines, or turn them
// into a literal "\n". A mangled private key is rejected by the crypto
// library with a message that means nothing to whoever is holding the
// dashboard. Base64 survives any paste.
//
// It never writes the key into this repository — the file lives in your
// Downloads folder and the output goes to your clipboard/terminal only.
//
//   npm run service-account                 → finds the file and prints it
//   npm run service-account path/to/file    → uses that file
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REQUIRED = ['project_id', 'client_email', 'private_key'];

function looksLikeServiceAccount(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.trim().startsWith('{')) return null;
    const parsed = JSON.parse(raw);
    if (!REQUIRED.every((k) => parsed[k])) return null;
    return parsed;
  } catch {
    return null;
  }
}

function findDownloaded() {
  const dirs = [
    path.join(os.homedir(), 'Downloads'),
    path.join(os.homedir(), 'Desktop'),
    path.join(os.homedir(), 'Documents'),
  ];
  const found = [];
  for (const dir of dirs) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (!/\.json$/i.test(name)) continue;
      const file = path.join(dir, name);
      try {
        if (!fs.statSync(file).isFile()) continue;
      } catch {
        continue;
      }
      const parsed = looksLikeServiceAccount(file);
      if (parsed) found.push({ file, mtime: fs.statSync(file).mtimeMs, email: parsed.client_email });
    }
  }
  found.sort((a, b) => b.mtime - a.mtime);
  return found;
}

const arg = process.argv[2];
let file = null;
let parsed = null;

if (arg) {
  file = path.resolve(arg);
  parsed = looksLikeServiceAccount(file);
  if (!parsed) {
    console.error(`That file is not a Firebase service account (it needs ${REQUIRED.join(', ')}).`);
    console.error('Download it from Firebase → Project settings → Service accounts → Generate new private key.');
    process.exit(1);
  }
} else {
  const candidates = findDownloaded();
  if (!candidates.length) {
    console.log('No service account JSON found in your Downloads, Desktop or Documents folder.');
    console.log('');
    console.log('To get one:');
    console.log('  1. Open https://console.firebase.google.com');
    console.log('  2. Pick the project "subwikhaecommerce"');
    console.log('  3. ⚙ Project settings → Service accounts → Generate new private key');
    console.log('  4. A JSON file downloads. Then run: npm run service-account');
    process.exit(1);
  }
  file = candidates[0].file;
  parsed = looksLikeServiceAccount(file);
  console.log(`Found: ${file}`);
  if (candidates.length > 1) {
    console.log('(other service accounts found: ' + candidates.slice(1).map((c) => path.basename(c.file)).join(', ') + ')');
  }
}

// Base64 of the file, with Windows line endings normalised first so the key
// inside it keeps its real newlines.
const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
const base64 = Buffer.from(raw, 'utf8').toString('base64');

console.log('');
console.log('Service account: ' + parsed.client_email);
console.log('Project:         ' + parsed.project_id);
console.log('');
console.log('─── paste this whole line into Vercel → Settings → Environment Variables ───');
console.log('');
console.log(base64);
console.log('');
console.log('─── end ───');
console.log('');
console.log('Name:  FIREBASE_SERVICE_ACCOUNT');
console.log('Value: the single line above');
console.log('Scope: Production (and Preview, if you want previews to work too)');
console.log('');
console.log('Then redeploy. The code accepts the raw JSON too — but base64 is the');
console.log('only form that cannot be mangled by the dashboard.');
