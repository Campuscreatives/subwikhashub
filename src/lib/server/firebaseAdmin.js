// One place where the Firebase Admin app is set up, used by every serverless
// function that reads or writes Firestore.
//
// Why this file exists: every one of those functions used to do the same three
// lines —
//     const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
//     admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
// — and every one of them failed in the same silent way. `JSON.parse(undefined)`
// throws "undefined is not valid JSON", the function's catch-all turns it into
// a 500, and the customer sees "Something went wrong" while the real problem
// (a missing or mangled environment variable) never leaves the log.
//
// Three things go wrong in practice, and all three are handled here:
//
//   1. The variable is not set at all.
//   2. The JSON was pasted with its newlines escaped as "\n" (what most
//      dashboards do to a multi-line value). The JSON then parses, but the
//      private key is one long line with a backslash-n in it, and the crypto
//      library refuses it with a message about a key it cannot read.
//   3. The value was pasted as one long line and the newlines were lost
//      entirely, so the key is broken in the same way.
//
// So: the raw JSON is accepted, a base64 version is accepted, and a private key
// whose newlines were escaped is repaired before it is used.
import admin from 'firebase-admin';

/**
 * Thrown when the service account is missing or cannot be used.
 *
 * The API handlers catch this separately, so the customer gets an honest
 * "we are having trouble taking orders right now" instead of a generic
 * apology — and the log gets the exact reason.
 */
export class FirebaseNotConfiguredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FirebaseNotConfiguredError';
    this.code = 'FIREBASE_NOT_CONFIGURED';
  }
}

/** True when the failure is a configuration problem, not a request problem. */
export function isFirebaseConfigError(err) {
  return err?.code === 'FIREBASE_NOT_CONFIGURED';
}

/**
 * Turns whatever is in the environment into a service account object.
 * Throws FirebaseNotConfiguredError with a message that says what to do.
 */
export function readServiceAccount(raw) {
  const value = (raw ?? '').toString().trim();
  if (!value) {
    throw new FirebaseNotConfiguredError(
      'FIREBASE_SERVICE_ACCOUNT is not set in the environment. Add the service account JSON '
      + 'from Firebase → Project settings → Service accounts (or a base64 copy of it) as an '
      + 'environment variable, then redeploy.',
    );
  }

  let text = value;

  // Some dashboards wrap the value in quotes when pasting a multi-line string.
  if (text.length > 1 && text.startsWith('"') && text.endsWith('"')) {
    text = text.slice(1, -1).replace(/\\"/g, '"');
  }

  // A single-line value is almost always base64 — it is the only way to keep
  // the newlines intact through a dashboard that strips them.
  if (!text.startsWith('{')) {
    const decoded = Buffer.from(text, 'base64').toString('utf8').trim();
    if (decoded.startsWith('{')) text = decoded;
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new FirebaseNotConfiguredError(
      'FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the whole service-account file '
      + '(it starts with "{") or a base64 copy of it.',
    );
  }

  if (!parsed || typeof parsed !== 'object'
    || !parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new FirebaseNotConfiguredError(
      'FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email or private_key. '
      + 'Use the full service account JSON, not just part of it.',
    );
  }

  // The escaped-newline mistake: the JSON is valid, but the key is one line
  // with a literal backslash-n in it. Putting the newlines back is all it
  // takes.
  const privateKey = String(parsed.private_key).replace(/\\n/g, '\n');

  return { ...parsed, private_key: privateKey };
}

/** The Firebase Admin app, initialised once per serverless instance. */
export function getAdminApp() {
  if (admin.apps.length) return admin.apps[0];

  const serviceAccount = readServiceAccount(
    process.env.FIREBASE_SERVICE_ACCOUNT
    || process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
    || process.env.FIREBASE_SERVICE_ACCOUNT_JSON,
  );

  try {
    return admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  } catch (err) {
    throw new FirebaseNotConfiguredError(
      'The Firebase service account was rejected: ' + (err?.message || err),
    );
  }
}

/** The Firestore instance. */
export function getDb() {
  return getAdminApp().firestore();
}
