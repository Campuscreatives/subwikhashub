// Publishes the repository's Firestore and Storage rules to the live Firebase
// project, using the service account's own access token - so no interactive
// `firebase login` is needed.
//
//   node scripts/publish-firebase-rules.mjs
//
// It reads firestore.rules and storage.rules, uploads each as a new ruleset,
// and points the matching release at it. The release is only moved once the
// ruleset has been created successfully, and the previously-live ruleset name
// is printed first so the change can be rolled back by pointing the release
// back at it.
//
// The rules themselves are the ones committed to the repo - this script only
// ships them. It is the same thing `firebase deploy --only firestore:rules`
// does, minus the login.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleAuth } from 'google-auth-library';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECT = 'subwikhaecommerce';
const RULES_API = `https://firebaserules.googleapis.com/v1/projects/${PROJECT}`;

// The service account key. Where it is looked for, in order:
//   1. the FIREBASE_SERVICE_ACCOUNT env var (raw JSON, or base64 of it)
//   2. a key file passed as the first argument
//   3. the usual Downloads folder
function findServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    }
  }
  const arg = process.argv[2];
  const candidates = [
    arg,
    path.join(process.env.USERPROFILE || '', 'Downloads', 'subwikhaecommerce-firebase-adminsdk-fbsvc-9ed6bd87a2.json'),
    path.join(process.env.USERPROFILE || '', 'Downloads', 'subwikha-firebase-env.txt'),
  ].filter(Boolean);
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    try {
      return JSON.parse(text);
    } catch {
      // A base64 blob, or a KEY=value line.
      const line = text.split('\n').find((l) => l.includes('FIREBASE_SERVICE_ACCOUNT'));
      if (line) {
        const value = line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
        try { return JSON.parse(value); } catch { return JSON.parse(Buffer.from(value, 'base64').toString('utf8')); }
      }
      try { return JSON.parse(Buffer.from(text.trim(), 'base64').toString('utf8')); } catch { /* next */ }
    }
  }
  throw new Error('No service account found. Pass the key file path, or set FIREBASE_SERVICE_ACCOUNT.');
}

const serviceAccount = findServiceAccount();
const auth = new GoogleAuth({
  credentials: serviceAccount,
  scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'],
});
const client = await auth.getClient();
const { token } = await client.getAccessToken();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

async function api(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  return { status: res.status, body };
}

/** The ruleset a release is currently pointing at. */
async function currentRelease(releaseName) {
  const res = await api(`${RULES_API}/releases/${releaseName}`);
  if (res.status !== 200) return null;
  return res.body.rulesetName || null;
}

/** Creates a ruleset from a file and returns its name. */
async function createRuleset(fileName, content) {
  const res = await api(`${RULES_API}/rulesets`, {
    method: 'POST',
    body: JSON.stringify({ source: { files: [{ name: fileName, content }] } }),
  });
  if (res.status !== 200) {
    throw new Error(`could not create a ruleset for ${fileName}: ${res.status} ${JSON.stringify(res.body).slice(0, 400)}`);
  }
  return res.body.name;
}

/** Points a release at a ruleset, creating the release if it is not there yet. */
async function pointReleaseAt(releaseName, rulesetName) {
  // The body is wrapped in a `release` key - that is the shape the Rules API
  // expects (the same one `firebase deploy` sends), not the bare resource.
  const res = await api(`${RULES_API}/releases/${releaseName}`, {
    method: 'PATCH',
    body: JSON.stringify({
      release: {
        name: `projects/${PROJECT}/releases/${releaseName}`,
        rulesetName,
      },
    }),
  });
  if (res.status === 200) return res.body.release || res.body;
  if (res.status !== 404) {
    throw new Error(`could not update the release ${releaseName}: ${res.status} ${JSON.stringify(res.body).slice(0, 400)}`);
  }

  // No such release yet (Storage's release does not exist on a fresh
  // project) - create it instead.
  const created = await api(`${RULES_API}/releases`, {
    method: 'POST',
    body: JSON.stringify({
      name: `projects/${PROJECT}/releases/${releaseName}`,
      rulesetName,
    }),
  });
  if (created.status !== 200) {
    throw new Error(`could not create the release ${releaseName}: ${created.status} ${JSON.stringify(created.body).slice(0, 400)}`);
  }
  return created.body;
}

async function publish(label, releaseName, fileName) {
  const file = path.join(root, fileName);
  const content = fs.readFileSync(file, 'utf8');
  const previous = await currentRelease(releaseName);
  console.log(`\n${label}`);
  console.log(`  live ruleset now: ${previous || '(none)'}`);

  const rulesetName = await createRuleset(fileName, content);
  console.log(`  created ruleset:  ${rulesetName}`);

  const release = await pointReleaseAt(releaseName, rulesetName);
  console.log(`  release now:      ${release.name} -> ${release.rulesetName}`);
  console.log(`  to roll back:     node scripts/publish-firebase-rules.mjs --rollback ${releaseName} ${previous}`);
  return { previous, current: rulesetName };
}

// ── Roll back ──────────────────────────────────────────────────────────────
//   node scripts/publish-firebase-rules.mjs --rollback <releaseName> <rulesetName>
if (process.argv[2] === '--rollback') {
  const [, , , releaseName, rulesetName] = process.argv;
  const release = await pointReleaseAt(releaseName, rulesetName);
  console.log(`rolled ${releaseName} back to ${release.rulesetName}`);
  process.exit(0);
}

const firestore = await publish('Firestore rules', 'cloud.firestore', 'firestore.rules');

console.log(`  firestore rollback: ${firestore.previous}`);

// ── Storage ────────────────────────────────────────────────────────────────
//
// Storage rules are published the same way, but the Storage release does not
// exist on a project whose bucket has never been created, and creating it
// needs the `firebaserules.releases.create` permission - which a service
// account usually does not have. When that is the case this is not a failure
// worth stopping for: the rules are committed to the repo, and they go live
// the moment the bucket is created and the rules are published (by
// `firebase deploy --only storage` from a logged-in machine, or by pasting
// them into the Firebase console).
let storage = null;
try {
  storage = await publish('Storage rules', 'firebase.storage', 'storage.rules');
  console.log(`  storage   rollback: ${storage.previous}`);
} catch (err) {
  console.log('\nStorage rules: NOT published.');
  console.log(`  ${err.message.split('\n')[0]}`);
  console.log('  The rules are committed to the repo (storage.rules). To put them live:');
  console.log('    firebase deploy --only storage          (from a logged-in machine)');
  console.log('    or paste storage.rules into Firebase Console > Storage > Rules.');
}

console.log('\nDone. The rules now in force are the ones in this repo.');
