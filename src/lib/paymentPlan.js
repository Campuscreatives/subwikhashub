// The payment plan - how an order is paid.
//
// ONE file, so the three places that have to agree can never disagree:
//   1. the checkout page  - shows what is payable now and on delivery
//   2. api/create-order.js - decides what Razorpay is actually charged
//   3. the order document  - records what was paid and what is still owed
//
// ── The rules this encodes ─────────────────────────────────────────────────
//
// A customer may pay a part of the order now and the rest on delivery:
//   25% advance + 75% on delivery
//   50% advance + 50% on delivery
//   100% now (nothing left to pay on delivery)
//
// The advance is charged through Razorpay as an ordinary online payment. The
// balance is collected in cash when the order is delivered or collected.
//
// The amount charged is ALWAYS worked out here, from the order total the
// SERVER computed. The browser sends only the percentage the customer picked -
// never an amount - so a tampered request cannot change what is owed.

// The percentages a customer may choose. This is the whole allow-list: a
// request for anything else is not honoured.
export const ADVANCE_PERCENTAGES = [25, 50, 100];

// The percentage that means "pay everything now".
export const FULL_ADVANCE_PERCENT = 100;

// The smallest advance we will charge. Razorpay's minimum is one rupee, and
// an advance of zero would be a payment for nothing.
export const MIN_ADVANCE_AMOUNT = 1;

/** How the order was paid for. */
export const PAYMENT_METHOD = {
  /** Everything was paid online. Nothing is owed on delivery. */
  FULL_PREPAID: 'FULL_PREPAID',
  /** Part was paid online; the balance is collected on delivery. */
  ADVANCE_COD: 'ADVANCE_COD',
};

/**
 * The state of the money on an order.
 *
 * Separate from the order's fulfilment `status` (paid / processing / shipped /
 * delivered), which says where the parcel is, not what has been paid.
 */
export const PAYMENT_STATUS = {
  /** Nothing has been charged yet. */
  PENDING: 'PENDING',
  /** The whole order was paid online. */
  PAID: 'PAID',
  /** The advance was paid online; the balance is owed on delivery. */
  ADVANCE_PAID: 'ADVANCE_PAID',
  /** The balance was collected on delivery - the order is fully paid. */
  COD_COLLECTED: 'COD_COLLECTED',
  /** The payment failed and was not retried. */
  FAILED: 'FAILED',
  /** The payment was abandoned or the order was cancelled. */
  CANCELLED: 'CANCELLED',
  /** The money was returned to the customer. */
  REFUNDED: 'REFUNDED',
};

/** Human-readable labels for the payment status, for the admin panel and emails. */
export const PAYMENT_STATUS_LABELS = {
  PENDING: 'Payment pending',
  PAID: 'Paid in full',
  ADVANCE_PAID: 'Advance paid - balance on delivery',
  COD_COLLECTED: 'Fully paid - balance collected',
  FAILED: 'Payment failed',
  CANCELLED: 'Payment cancelled',
  REFUNDED: 'Refunded',
};

/**
 * The percentage the customer chose, normalised to one of the allowed values.
 *
 * The browser sends this, so it is never taken at face value: anything that is
 * not one of the three offered percentages falls back to paying in full, which
 * is the option that can never leave a customer owing money they did not
 * agree to.
 */
export function normalizeAdvancePercent(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return FULL_ADVANCE_PERCENT;
  return ADVANCE_PERCENTAGES.includes(n) ? n : FULL_ADVANCE_PERCENT;
}

/**
 * Splits an order total into the part paid now and the part paid on delivery.
 *
 * The two always add up to exactly the total: the balance is whatever the
 * total is minus the advance, rather than a second rounding of the same
 * number. So a ₹999 order at 25% is ₹250 now and ₹749 on delivery - never
 * ₹250 and ₹750, which would be ₹1 too many.
 *
 * `total` is in rupees (a whole number); the advance is rounded to a whole
 * rupee, because that is the smallest unit a person can hand over in cash.
 */
export function splitPayment(total, advancePercent) {
  const grandTotal = Math.max(0, Math.round(Number(total) || 0));
  const percent = normalizeAdvancePercent(advancePercent);

  let advanceAmount = Math.round((grandTotal * percent) / 100);
  // An advance that rounds to nothing cannot be charged (Razorpay's minimum
  // is one rupee), so a tiny order is paid in full instead.
  if (percent < FULL_ADVANCE_PERCENT && advanceAmount < MIN_ADVANCE_AMOUNT) {
    return splitPayment(grandTotal, FULL_ADVANCE_PERCENT);
  }

  let codAmount = Math.max(0, grandTotal - advanceAmount);

  // A balance of zero means there is nothing to collect on delivery, so the
  // order is recorded as paid in full - not as a part-payment order with
  // nothing outstanding. That keeps the admin panel and the receipt honest:
  // an order either owes something, or it does not.
  let finalPercent = percent;
  if (codAmount === 0 && percent < FULL_ADVANCE_PERCENT) {
    finalPercent = FULL_ADVANCE_PERCENT;
    advanceAmount = grandTotal;
  }

  const paymentMethod = finalPercent >= FULL_ADVANCE_PERCENT
    ? PAYMENT_METHOD.FULL_PREPAID
    : PAYMENT_METHOD.ADVANCE_COD;

  return {
    advancePercent: finalPercent,
    advanceAmount,
    codAmount,
    paymentMethod,
    grandTotal,
  };
}

/**
 * The same split, in the words the customer reads.
 *
 * Used by the checkout page (to show the two amounts), the order-success
 * receipt, the emails and the admin panel - so the numbers on the screen and
 * the numbers in the order are produced by the same function.
 */
export function describePayment(plan) {
  if (!plan) return null;
  const { advancePercent, advanceAmount, codAmount, grandTotal, paymentMethod } = plan;
  const isCod = paymentMethod === PAYMENT_METHOD.ADVANCE_COD && codAmount > 0;
  return {
    advancePercent,
    advanceAmount,
    codAmount,
    grandTotal,
    paymentMethod,
    isCod,
    label: isCod
      ? `${advancePercent}% advance + ${100 - advancePercent}% on delivery`
      : 'Full payment',
    amountDueNow: advanceAmount,
    amountDueOnDelivery: codAmount,
  };
}

/**
 * What is still owed on an order document.
 *
 * Reads the fields the order was written with, and falls back to nothing owed
 * for orders placed before partial payment existed - so an old order is never
 * shown a balance it never agreed to.
 */
export function outstandingBalance(order) {
  if (!order) return 0;
  if (order.paymentMethod === PAYMENT_METHOD.ADVANCE_COD) {
    const cod = Number(order.codAmount);
    if (Number.isFinite(cod) && cod > 0) return cod;
  }
  return 0;
}

/** True when the order still has a balance to collect on delivery. */
export function hasOutstandingBalance(order) {
  return outstandingBalance(order) > 0;
}
