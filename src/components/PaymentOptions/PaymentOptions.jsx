import { useMemo } from 'react';
import { splitPayment, describePayment, PAYMENT_METHOD } from '../../lib/paymentPlan';
import styles from './PaymentOptions.module.css';

/**
 * The payment options on the checkout page.
 *
 * Three choices, and the two amounts each one produces are worked out by
 * `splitPayment` - the same function the server uses. So the figure on the
 * screen is the figure that gets charged.
 *
 * The customer picks a PERCENTAGE. They never pick an amount: the amount is
 * worked out from the order total, so there is nothing here that a tampered
 * request could change.
 */
export default function PaymentOptions({ total, value, onChange }) {
  const options = useMemo(() => (
    [
      { percent: 25, icon: '🌱', title: '25% Advance + 75% on Delivery', note: 'Pay a quarter now, the rest when it arrives.' },
      { percent: 50, icon: '⚖️', title: '50% Advance + 50% on Delivery', note: 'Pay half now, the rest when it arrives.' },
      { percent: 100, icon: '✓', title: '100% Full Payment', note: 'Pay everything now - nothing to pay on delivery.' },
    ].map((o) => {
      const plan = describePayment(splitPayment(total, o.percent));
      return { ...o, ...plan };
    })
  ), [total]);

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>How would you like to pay?</legend>
      <div className={styles.options} role="radiogroup" aria-label="Payment option">
        {options.map((opt) => {
          const selected = value === opt.percent;
          const isFull = opt.paymentMethod === PAYMENT_METHOD.FULL_PREPAID;
          return (
            <label
              key={opt.percent}
              className={`${styles.option}${selected ? ' ' + styles.optionSelected : ''}`}
            >
              <input
                type="radio"
                name="paymentOption"
                className={styles.input}
                value={opt.percent}
                checked={selected}
                onChange={() => onChange(opt.percent)}
              />
              <span className={styles.icon} aria-hidden="true">{opt.icon}</span>
              <span className={styles.body}>
                <span className={styles.title}>{opt.title}</span>
                <span className={styles.note}>{opt.note}</span>
                <span className={styles.amounts}>
                  <span className={styles.now}>
                    <span className={styles.nowLabel}>Pay now</span>
                    <span className={styles.nowValue}>₹{opt.amountDueNow.toLocaleString('en-IN')}</span>
                  </span>
                  {!isFull && (
                    <span className={styles.later}>
                      <span className={styles.laterLabel}>On delivery</span>
                      <span className={styles.laterValue}>₹{opt.amountDueOnDelivery.toLocaleString('en-IN')}</span>
                    </span>
                  )}
                  {isFull && (
                    <span className={styles.later}>
                      <span className={styles.laterLabel}>On delivery</span>
                      <span className={styles.laterValue}>Nothing to pay</span>
                    </span>
                  )}
                </span>
              </span>
              <span className={styles.tick} aria-hidden="true" />
            </label>
          );
        })}
      </div>
      <p className={styles.footnote}>
        The advance is charged now by UPI, card, net banking or wallet. The balance, if any,
        is collected in cash when your order is delivered.
      </p>
    </fieldset>
  );
}
