// What people see when something fails. Translations are in translations.js.
export const MESSAGES = {
  'auth/invalid-credential': 'That email and password do not match. Try again or reset your password.',
  'auth/email-already-in-use': 'That email already has an account. Choose Sign in instead.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': 'Check the email address and try again.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/unauthorized-domain': 'This web address is not allowed to sign people in yet. The owner needs to add it in Firebase (README, step 2).',
  'auth/operation-not-allowed': 'This way of signing in is not turned on yet. The owner can turn it on in Firebase (README, step 2).',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  unavailable: 'No connection. Check your internet and try again.',
  'permission-denied': 'You do not have permission to do that.',
  'rules-old': 'This is not turned on yet. The owner needs to publish the newest rules in Firebase (README, step 2).',
  'resource-exhausted': 'The community has reached its free limit for today. Try again tomorrow.',
};
