// Who is allowed into the admin panel.
//
// The admin account is identified by BOTH of the things Firebase gives it: its
// email and its user id (UID).
//
// The email is what the rules were written around, but an email can be changed
// on the account, and the UID cannot — so accepting either means a renamed
// account still gets in, and nothing else does. The UID also survives the
// email being typed differently in the login form, which is the single most
// common reason a working admin suddenly cannot sign in.
//
// These two values are mirrored literally in firestore.rules and storage.rules,
// because a Firestore rule cannot import JavaScript. Change one, change all
// three.
//
// Neither value is a secret. A UID is an identifier, not a credential — it is
// printed in the Firebase console, and the rules file that contains it is
// published anyway.
export const ADMIN_ACCOUNT_EMAIL = 'dreamcraftersevents@gmail.com';
export const ADMIN_ACCOUNT_UID = 'rEJHReTBKEaXKatiee0J09ZDffK2';

/**
 * True when this Firebase user is the shop's own admin account.
 *
 * Accepts the Firebase user object itself, or a plain { uid, email } pair.
 */
export function isAdminUser(user) {
  if (!user) return false;
  if (user.uid && user.uid === ADMIN_ACCOUNT_UID) return true;
  const email = (user.email || '').toString().trim().toLowerCase();
  return email !== '' && email === ADMIN_ACCOUNT_EMAIL.toLowerCase();
}
