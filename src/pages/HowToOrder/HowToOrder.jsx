import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../seo/content';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { SITE, rupee } from '../../data/site';
import styles from './HowToOrder.module.css';

/**
 * How to order, in the order it actually happens.
 *
 * Every number on this page comes from src/data/site.js - the delivery
 * charges are the same ones the checkout computes from the PIN code - so the
 * page cannot drift away from what a customer is actually charged.
 */
const STEPS = [
  {
    n: '01',
    title: 'Choose your gift',
    body: `Browse the shop, pick a category, or let the gift finder choose for you. Prices run from ${rupee(49)} and every listing shows exactly what is included, how long it takes to make and what it arrives in.`,
    cta: { to: '/shop', label: 'Browse the shop' },
  },
  {
    n: '02',
    title: 'Pay securely on the website',
    body: 'Pay by UPI, card, net banking or any wallet through Razorpay - the whole order, or a 25% or 50% advance with the balance in cash on delivery. The order is confirmed the moment the payment goes through - no waiting for a reply.',
    cta: { to: '/faq', label: 'Payment questions' },
  },
  {
    n: '03',
    title: 'Share your customization',
    body: 'For anything personalized - a photo, a name, a date, a message - send it to us on Instagram. We send you a draft of the design back, and we only start making it once you have said yes.',
    cta: { to: SITE.instagramUrl, label: `Message ${SITE.instagramHandle}`, external: true },
  },
  {
    n: '04',
    title: 'We make it by hand',
    body: `Your gift is made to order in our ${SITE.city} studio - resin poured and cured, photos printed and framed, bouquets assembled and wrapped. Most pieces take 3–5 business days; the photo pieces take 5–7 because the photograph has to be printed and the resin has to cure.`,
    cta: { to: '/shop', label: 'See what we make' },
  },
  {
    n: '05',
    title: 'Wrapped, and on its way',
    body: `It is wrapped in premium paper with a ribbon and a handwritten card, then couriered. Delivery across India takes about ${SITE.transitTime} after dispatch, and you can follow your order's progress from the Track Order page at any time.`,
    cta: { to: '/track-order', label: 'Track an order' },
  },
];

const DELIVERY_ROWS = [
  ['Main Coimbatore areas', `${rupee(SITE.deliveryChargeFrom)}`, 'Free collection from the studio'],
  ['Outer Coimbatore', `${rupee(SITE.deliveryChargeOuter)}`, 'Delivered to your door'],
  ['Elsewhere in Tamil Nadu', `${rupee(SITE.deliveryChargeState)}`, 'Delivered to your door'],
  ['Elsewhere in India', `${rupee(SITE.deliveryChargeIndia)}`, `Courier, about ${SITE.transitTime}`],
];

export default function HowToOrder() {
  return (
    <div className={`page-container ${styles.page}`}>
      <Seo head={staticHeads.howToOrder()} />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <Breadcrumbs LinkComp={Link} items={[{ name: 'Home', path: '/' }, { name: 'How to Order', path: '/how-to-order' }]} />
        <span className={styles.eyebrow}>How to Order</span>
        <h1 className={styles.heroTitle}>How to order handmade gifts — from our studio to their hands</h1>
        <p className={styles.heroText}>
          Five steps, none of them complicated. You choose the gift, you tell us what to put on
          it, and we do the rest - made by hand, wrapped properly, and delivered anywhere in India.
        </p>
        <div className={styles.heroBtns}>
          <Link to="/shop" className="btn-gold">Start with the shop</Link>
          <Link to="/gift-finder" className="btn-outline">Not sure what to pick?</Link>
        </div>
      </section>

      {/* ── The steps ────────────────────────────────────────────────────── */}
      <section className={styles.steps}>
        {STEPS.map(s => (
          <div key={s.n} className={styles.step}>
            <span className={styles.stepNum}>{s.n}</span>
            <div className={styles.stepText}>
              <h2 className={styles.stepTitle}>{s.title}</h2>
              <p className={styles.stepBody}>{s.body}</p>
              <a
                className={styles.stepLink}
                href={s.cta.external ? s.cta.to : s.cta.to}
                target={s.cta.external ? '_blank' : undefined}
                rel={s.cta.external ? 'noopener noreferrer' : undefined}
              >
                {s.cta.label} →
              </a>
            </div>
          </div>
        ))}
      </section>

      {/* ── What you need to send us ─────────────────────────────────────── */}
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <span className="section-label">Personalized gifts</span>
          <h2 className={styles.panelTitle}>What to have ready</h2>
          <div className="divider" />
        </div>
        <div className={styles.needGrid}>
          {[
            ['Your photo', 'The one you want printed. The more pixels, the better - send the original file, not a screenshot of a screenshot.'],
            ['The words', 'Names, dates, a message, a quote, a song title. Tell us exactly what should be written.'],
            ['The delivery PIN code', 'This decides the delivery charge, and it is shown before you pay.'],
          ].map(([title, body]) => (
            <div key={title} className={styles.needCard}>
              <h3 className={styles.needTitle}>{title}</h3>
              <p className={styles.needBody}>{body}</p>
            </div>
          ))}
        </div>
        <p className={styles.panelFoot}>
          Not sure what to send? Send us the idea in words on{' '}
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">{SITE.instagramHandle}</a>{' '}
          and we will tell you what we need.
        </p>
      </section>

      {/* ── Delivery charges ─────────────────────────────────────────────── */}
      <section className={styles.panelAlt}>
        <div className={styles.panelHead}>
          <span className="section-label">Delivery</span>
          <h2 className={styles.panelTitle}>What delivery costs</h2>
          <div className="divider" />
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Where</th>
                <th scope="col">Charge</th>
                <th scope="col">How</th>
              </tr>
            </thead>
            <tbody>
              {DELIVERY_ROWS.map(([where, charge, how]) => (
                <tr key={where}>
                  <th scope="row">{where}</th>
                  <td>{charge}</td>
                  <td>{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.panelFoot}>
          The charge is worked out from your PIN code at checkout, before you pay, and it is the
          same on every order. Read the full <Link to="/shipping">shipping policy</Link>.
        </p>
      </section>

      {/* ── Questions ────────────────────────────────────────────────────── */}
      <section className={styles.qa}>
        <div className={styles.panelHead}>
          <span className="section-label">Before you order</span>
          <h2 className={styles.panelTitle}>Three things people ask</h2>
          <div className="divider" />
        </div>
        <div className={styles.qaList}>
          {[
            ['Can I change the design after ordering?', 'Yes - that is what the draft is for. Tell us what you would like changed on Instagram and we will revise it before anything is made.'],
            ['How long will my order take?', `Most gifts are ready in 3–5 business days and personalized photo pieces in 5–7. Courier delivery across India then takes about ${SITE.transitTime}.`],
            ['Can I cancel or return a customized gift?', 'You can cancel within 12 hours of ordering. Because customized pieces are made for one person, we cannot take them back - but a damaged or incorrect item is replaced or refunded if you tell us within 48 hours of delivery.'],
          ].map(([q, a]) => (
            <div key={q} className={styles.qaItem}>
              <h3 className={styles.qaQ}>{q}</h3>
              <p className={styles.qaA}>{a}</p>
            </div>
          ))}
        </div>
        <div className={styles.qaFoot}>
          <Link to="/faq" className="btn-outline">All questions</Link>
          <Link to="/contact" className="btn-gold">Talk to us</Link>
        </div>
      </section>
    </div>
  );
}
