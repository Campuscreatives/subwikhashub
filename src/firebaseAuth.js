// Firebase Authentication, kept apart from src/firebase.js on purpose.
//
// `getAuth()` creates a hidden auth iframe (about 93 KB of script) the moment
// the module is imported. The storefront never signs anybody in - it only
// reads Firestore - so importing auth from src/firebase.js meant every
// product page downloaded that iframe in the middle of its LCP window, for
// nothing.
//
// Only the admin panel (and the sign-in pages) actually authenticate, and
// those are in their own lazy chunks, so keeping auth in its own module
// means the iframe is only ever fetched when someone really needs to sign in.
import { getAuth } from 'firebase/auth';
import { app } from './firebase';

export const auth = getAuth(app);
