// Talking to the Razorpay API from the server.
//
// Used for one thing: confirming what was actually captured.
//
// The signature check in api/verify-payment.js proves that Razorpay signed
// this payment id for this order id. What it does NOT prove is HOW MUCH was
// captured. That matters now that an order can be paid in two parts: the
// advance is charged online and the balance on delivery, so the amount that
// reached the account has to be exactly the advance the server worked out.
//
// The webhook path does not need this module - Razorpay puts the captured
// amount in the signed webhook payload. The browser-callback path needs it,
// because the browser only sends back three ids.
import { RAZORPAY_KEY_ID } from '../razorpayConfig.js';

/**
 * Fetches a payment from Razorpay.
 *
 * Returns the payment entity, or null when Razorpay could not be reached or
 * does not know the payment. A null here means "could not confirm", which is
 * NOT the same as "the payment is wrong" - the caller decides what to do
 * about it.
 */
export async function fetchRazorpayPayment(paymentId) {
  if (!paymentId || !process.env.RAZORPAY_KEY_SECRET) return null;
  try {
    const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) return null;
    const body = await res.json();
    return body && body.id ? body : null;
  } catch {
    // A network failure is not proof of anything - it is just no information.
    return null;
  }
}

/**
 * Checks a captured amount against the amount the server expected.
 *
 * Both sides are in paise (Razorpay's unit). Returns null when there is
 * nothing to check, and a short reason when the amounts disagree.
 */
export function checkCapturedAmount(capturedInPaise, expectedInPaise) {
  if (!Number.isFinite(capturedInPaise) || !Number.isFinite(expectedInPaise)) return null;
  if (capturedInPaise === expectedInPaise) return null;
  return `The amount captured (${capturedInPaise} paise) does not match the amount due (${expectedInPaise} paise).`;
}
