// The Firestore SDK, loaded on demand.
//
// Importing 'firebase/firestore' statically puts 162 KB of SDK into the
// initial bundle. Because the app shell imports the storefront modules, that
// SDK was downloaded and parsed BEFORE React could paint anything — which is
// why the LCP element's resource had loaded in 70ms but did not paint until
// 8.6 seconds later on a throttled phone.
//
// Every storefront module (the hooks, the chat widget, the gallery, the gift
// reminder) goes through this instead. The SDK is fetched when a page
// actually needs it, and the shop's own content is already in the HTML long
// before that.
//
// The admin pages keep their direct imports — they are already in their own
// lazy chunks, so nothing is gained by changing them.
//
//   const { getDocs, collection } = await loadFirestore();
//   const db = await loadDb();

let firestorePromise = null;
let dbPromise = null;

/** The firestore/firestore module namespace. */
export function loadFirestore() {
  if (!firestorePromise) firestorePromise = import('firebase/firestore');
  return firestorePromise;
}

/**
 * The Firestore instance.
 *
 * It is created from the app in src/firebase.js, which is imported here
 * dynamically so that the Firebase SDK itself is not in the initial bundle.
 */
export function loadDb() {
  if (!dbPromise) {
    dbPromise = Promise.all([import('../firebase.js'), loadFirestore()])
      .then(([core, fs]) => fs.getFirestore(core.app));
  }
  return dbPromise;
}
