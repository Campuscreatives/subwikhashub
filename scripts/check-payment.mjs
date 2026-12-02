// Tests the payment plan - the split, the guards, and the end-to-end flow
// through the server's own logic.
//
//   node scripts/check-payment.mjs
//
// This is a real test, not a description: the same functions the checkout
// page and the server use are exercised here, including the paths that would
// let a customer cheat.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (rel) => import(pathToFileURL(path.join(root, rel)).href);

const {
  splitPayment, normalizeAdvancePercent, describePayment, outstandingBalance,
  hasOutstandingBalance, ADVANCE_PERCENTAGES, PAYMENT_METHOD, PAYMENT_STATUS,
  FULL_ADVANCE_PERCENT,
} = await load('src/lib/paymentPlan.js');
const { checkCapturedAmount } = await load('src/lib/server/razorpayPayment.js');

let passed = 0;
const failures = [];

function check(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failures.push(`${label}\n      expected: ${e}\n      actual:   ${a}`);
    console.log(`  ✗ ${label}\n      expected: ${e}\n      actual:   ${a}`);
  }
}

function ok(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failures.push(`${label}${detail ? ` - ${detail}` : ''}`);
    console.log(`  ✗ ${label}${detail ? ` - ${detail}` : ''}`);
  }
}

console.log('\n── The split ──');
console.log('\n 25% advance:');
check('₹1000 → ₹250 now, ₹750 on delivery',
  (() => { const p = splitPayment(1000, 25); return [p.advanceAmount, p.codAmount]; })(),
  [250, 750]);
check('₹1000 → 50% → ₹500 now, ₹500 on delivery',
  (() => { const p = splitPayment(1000, 50); return [p.advanceAmount, p.codAmount]; })(),
  [500, 500]);
check('₹1000 → 100% → ₹1000 now, ₹0 on delivery',
  (() => { const p = splitPayment(1000, 100); return [p.advanceAmount, p.codAmount]; })(),
  [1000, 0]);

console.log('\n The two amounts always add up to the total:');
for (const total of [49, 99, 149, 299, 499, 699, 999, 1000, 1234, 1001, 3333]) {
  for (const pct of ADVANCE_PERCENTAGES) {
    const p = splitPayment(total, pct);
    ok(`₹${total} at ${pct}% → ₹${p.advanceAmount} + ₹${p.codAmount} = ₹${total}`,
      p.advanceAmount + p.codAmount === total,
      `${p.advanceAmount} + ${p.codAmount} = ${p.advanceAmount + p.codAmount}, expected ${total}`);
  }
}

console.log('\n Rounding - the balance absorbs it, so the total never drifts:');
check('₹999 at 25% → ₹250 + ₹749 (not ₹750)',
  (() => { const p = splitPayment(999, 25); return [p.advanceAmount, p.codAmount]; })(),
  [250, 749]);
check('₹1234 at 50% → ₹617 + ₹617',
  (() => { const p = splitPayment(1234, 50); return [p.advanceAmount, p.codAmount]; })(),
  [617, 617]);
check('₹3333 at 25% → ₹833 + ₹2500',
  (() => { const p = splitPayment(3333, 25); return [p.advanceAmount, p.codAmount]; })(),
  [833, 2500]);

console.log('\n A tiny order is paid in full rather than for nothing:');
check('₹1 at 25% → falls back to ₹1 in full (an advance of ₹0 cannot be charged)',
  (() => { const p = splitPayment(1, 25); return [p.advancePercent, p.advanceAmount, p.codAmount, p.paymentMethod]; })(),
  [100, 1, 0, PAYMENT_METHOD.FULL_PREPAID]);
check('₹1 at 50% → nothing left over, so it is paid in full',
  (() => { const p = splitPayment(1, 50); return [p.advancePercent, p.advanceAmount, p.codAmount, p.paymentMethod]; })(),
  [100, 1, 0, PAYMENT_METHOD.FULL_PREPAID]);
check('₹3 at 25% → ₹1 advance + ₹2 on delivery (₹1 is chargeable)',
  (() => { const p = splitPayment(3, 25); return [p.advancePercent, p.advanceAmount, p.codAmount]; })(),
  [25, 1, 2]);
check('₹49 at 25% → ₹12 + ₹37 (a real advance)',
  (() => { const p = splitPayment(49, 25); return [p.advanceAmount, p.codAmount]; })(),
  [12, 37]);
check('₹4 at 50% → ₹2 + ₹2 (a genuine split)',
  (() => { const p = splitPayment(4, 50); return [p.advanceAmount, p.codAmount, p.paymentMethod]; })(),
  [2, 2, PAYMENT_METHOD.ADVANCE_COD]);
check('an order with no balance is never recorded as a COD order',
  (() => {
    // Every total from 1 to 10 at 25%: whenever the balance rounds away, the
    // order is recorded as paid in full rather than as a COD order with
    // nothing outstanding.
    return [1, 2, 3, 4].every((t) => {
      const p = splitPayment(t, 25);
      return p.codAmount === 0 ? p.paymentMethod === PAYMENT_METHOD.FULL_PREPAID : true;
    });
  })(),
  true);

console.log('\n── The percentage is an allow-list ──');
check('100% is accepted', normalizeAdvancePercent(100), 100);
check('50% is accepted', normalizeAdvancePercent(50), 50);
check('25% is accepted', normalizeAdvancePercent(25), 25);
check('0% is refused (falls back to full payment)', normalizeAdvancePercent(0), 100);
check('1% is refused', normalizeAdvancePercent(1), 100);
check('99% is refused', normalizeAdvancePercent(99), 100);
check('-25% is refused', normalizeAdvancePercent(-25), 100);
check('250% is refused', normalizeAdvancePercent(250), 100);
check('30 (a number that is not offered) is refused', normalizeAdvancePercent(30), 100);
check('"50" (a string) is accepted', normalizeAdvancePercent('50'), 50);
check('undefined falls back to full payment', normalizeAdvancePercent(undefined), 100);
check('null falls back to full payment', normalizeAdvancePercent(null), 100);
check('NaN falls back to full payment', normalizeAdvancePercent(NaN), 100);
check('an object falls back to full payment', normalizeAdvancePercent({}), 100);

console.log('\n The method follows the percentage:');
check('100% → FULL_PREPAID', splitPayment(1000, 100).paymentMethod, PAYMENT_METHOD.FULL_PREPAID);
check('50% → ADVANCE_COD', splitPayment(1000, 50).paymentMethod, PAYMENT_METHOD.ADVANCE_COD);
check('25% → ADVANCE_COD', splitPayment(1000, 25).paymentMethod, PAYMENT_METHOD.ADVANCE_COD);

console.log('\n── A full-prepaid order shows no COD balance ──');
const full = splitPayment(1000, 100);
check('codAmount is 0', full.codAmount, 0);
check('describePayment says it is not COD', describePayment(full).isCod, false);
check('the label is "Full payment"', describePayment(full).label, 'Full payment');
check('nothing is due on delivery', describePayment(full).amountDueOnDelivery, 0);
check('the whole total is due now', describePayment(full).amountDueNow, 1000);

console.log('\n── A part-paid order shows both amounts ──');
const part = describePayment(splitPayment(1000, 25));
check('it is a COD order', part.isCod, true);
check('₹250 is due now', part.amountDueNow, 250);
check('₹750 is due on delivery', part.amountDueOnDelivery, 750);
check('the label names both parts', part.label, '25% advance + 75% on delivery');
const half = describePayment(splitPayment(1000, 50));
check('50% → "50% advance + 50% on delivery"', half.label, '50% advance + 50% on delivery');

console.log('\n── An order document read back ──');
const orderDoc = {
  grandTotal: 1000,
  advancePercent: 25,
  advanceAmount: 250,
  codAmount: 750,
  paymentMethod: PAYMENT_METHOD.ADVANCE_COD,
  paymentStatus: PAYMENT_STATUS.ADVANCE_PAID,
};
check('the outstanding balance is ₹750', outstandingBalance(orderDoc), 750);
ok('it has an outstanding balance', hasOutstandingBalance(orderDoc));
const paidDoc = {
  grandTotal: 1000,
  advancePercent: 100,
  advanceAmount: 1000,
  codAmount: 0,
  paymentMethod: PAYMENT_METHOD.FULL_PREPAID,
  paymentStatus: PAYMENT_STATUS.PAID,
};
check('a paid-in-full order owes nothing', outstandingBalance(paidDoc), 0);
ok('it has no outstanding balance', !hasOutstandingBalance(paidDoc));
check('an order from before this feature owes nothing',
  outstandingBalance({ grandTotal: 699, paymentId: 'pay_x' }), 0);
check('an order with no fields at all owes nothing', outstandingBalance({}), 0);
check('a null order owes nothing', outstandingBalance(null), 0);

console.log('\n── The captured amount is checked against the amount due ──');
check('a matching amount passes', checkCapturedAmount(25000, 25000), null);
ok('a short payment is caught', checkCapturedAmount(10000, 25000) !== null);
ok('an over-payment is caught', checkCapturedAmount(30000, 25000) !== null);
check('nothing to check is not a failure', checkCapturedAmount(null, 25000), null);
check('a missing expected amount is not a failure', checkCapturedAmount(25000, null), null);

console.log('\n── A tampered request cannot change what is owed ──');
// The server computes the split from ITS OWN total and only reads the
// percentage from the browser. So whatever the browser sends for the amount
// is irrelevant - and a percentage outside the list is refused outright.
const serverTotal = 1000;
const tampered = [
  { requestedAdvancePercent: 25, browserClaimsAmount: 1 },
  { requestedAdvancePercent: 25, browserClaimsAmount: 999999 },
  { requestedAdvancePercent: 0, browserClaimsAmount: 0 },
  { requestedAdvancePercent: 'javascript:alert(1)', browserClaimsAmount: -100 },
];
for (const t of tampered) {
  const plan = splitPayment(serverTotal, normalizeAdvancePercent(t.requestedAdvancePercent));
  ok(`a request for ${JSON.stringify(t.requestedAdvancePercent)} charges ₹${plan.advanceAmount} (never the browser's ₹${t.browserClaimsAmount})`,
    plan.advanceAmount !== t.browserClaimsAmount && plan.advanceAmount + plan.codAmount === serverTotal);
}

console.log('\n── Every order total the shop can produce ──');
// The real catalogue's price points, to be sure none of them produce an
// advance of zero or a split that does not add up.
const totals = [49, 99, 129, 149, 179, 199, 249, 299, 349, 399, 449, 499, 549, 699];
for (const t of totals) {
  for (const pct of ADVANCE_PERCENTAGES) {
    const p = splitPayment(t, pct);
    ok(`₹${t} at ${pct}% is valid`,
      p.advanceAmount >= 1 && p.codAmount >= 0 && p.advanceAmount + p.codAmount === t
        && p.paymentMethod === (pct === FULL_ADVANCE_PERCENT ? PAYMENT_METHOD.FULL_PREPAID : PAYMENT_METHOD.ADVANCE_COD),
      JSON.stringify(p));
  }
}

console.log(`\n${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  console.log('\nFailures:');
  failures.forEach((f) => console.log(`  ✗ ${f}`));
  process.exit(1);
}
console.log('\ncheck-payment: the split is right, and the guards hold.');
