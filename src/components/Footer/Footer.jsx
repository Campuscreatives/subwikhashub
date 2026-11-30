import { Link } from 'react-router-dom';
import { trackEvent } from '../../lib/analytics';
import { SITE, CITY_LINE } from '../../data/site';
import { categoryPages, giftPages } from '../../data/seoContent';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.glow} />
      <div className={styles.inner}>
        <div className={styles.brand}>
          {/* The full brand artwork — monogram, name and tagline — cut from
              public/logo.png by scripts/make-brand-assets.mjs. If that file
              is not there yet, the master logo is used instead. */}
          <img
            src="/logo-lockup.webp"
            alt="Subwikha's Hub — Where Memories Become Gifts"
            className={styles.logo}
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/logo.png'; }}
          />
          <p className={styles.desc}>
            A handmade gift studio in Coimbatore. Chocolate bouquets, resin art, custom photo
            frames and keychains, made to order and delivered across India.
          </p>
          {/* NAP (name, address/city, contact) — matches the Organization/Store JSON-LD exactly.
              Phone is omitted until a real number is set in src/data/site.js. */}
          <address className={styles.nap}>
            {SITE.name}<br />
            {CITY_LINE}<br />
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            {SITE.phone && <><br /><a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay || SITE.phone}</a></>}
          </address>
          <div className={styles.socials}>
            <a href="https://www.instagram.com/subwikhahub" target="_blank" rel="noopener noreferrer" className={styles.social} aria-label="Instagram" onClick={() => trackEvent('instagram_click', { location: 'footer' })}>
              <InstagramIcon />
            </a>
          </div>
        </div>

        <div className={styles.col}>
          <h5 className={styles.colTitle}>Quick Links</h5>
          <ul className={styles.list}>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/shop">Shop All</Link></li>
            <li><Link to="/about">Our Story</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
            <li><Link to="/faq">FAQ</Link></li>
            <li><Link to="/gift-finder">Gift Finder Quiz</Link></li>
            <li><Link to="/game">Play &amp; Win</Link></li>
            <li><Link to="/track-order">Track Order</Link></li>
            <li><Link to="/feedback">Share Your Feedback</Link></li>
            <li><Link to="/reviews">Customer Reviews</Link></li>
            <li><Link to="/gift-shops-in-coimbatore">Gift Shops in Coimbatore</Link></li>
            <li><Link to="/blog">Gift Guides</Link></li>
            <li><Link to="/hamper">Build a Hamper</Link></li>
          </ul>
        </div>

        <div className={styles.col}>
          <h5 className={styles.colTitle}>Categories</h5>
          <ul className={styles.list}>
            {categoryPages.map(c => (
              <li key={c.slug}><Link to={`/category/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <h5 className={styles.colTitle}>Gifts By Occasion</h5>
          <ul className={styles.list}>
            {giftPages.map(g => (
              <li key={g.slug}><Link to={`/gifts/${g.slug}`}>{g.name}</Link></li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <h5 className={styles.colTitle}>Policies</h5>
          <ul className={styles.list}>
            <li><Link to="/shipping">Shipping Info</Link></li>
            <li><Link to="/returns">Returns & Exchange</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/terms">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={styles.divider} />
        <div className={styles.bottomRow}>
          <p>© {new Date().getFullYear()} Subwikha's Hub. All rights reserved.</p>
          <div className={styles.payments}>
            <span>Secured by</span>
            <span className={styles.razorpay}>Razorpay</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}
