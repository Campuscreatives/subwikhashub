import { useEffect, useRef } from 'react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { PRICE_MIN, rupee, SITE } from '../../data/site';
import { products, testimonials } from '../../data/products';
import ProductCard from '../../components/ProductCard/ProductCard';
import UgcGallery from '../../components/UgcGallery/UgcGallery';
import HeroShowcase from '../../components/HeroShowcase/HeroShowcase';
import CraftShowcase from '../../components/CraftShowcase/CraftShowcase';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import { srcFor, srcsetFor } from '../../lib/imageSrcset';
import styles from './Home.module.css';

// The real customer reviews are fetched from the server, so this chunk is
// loaded separately and never delays the homepage's first paint.
const ReviewsSection = lazy(() => import('../../components/Reviews/ReviewsSection'));

const OCCASION_PILLS = [
  { to: '/gifts/birthday', label: 'Birthday' },
  { to: '/gifts/anniversary', label: 'Anniversary' },
  { to: '/gifts/valentines-day', label: "Valentine's" },
  { to: '/gifts/wedding', label: 'Wedding' },
  { to: '/gifts/for-her', label: 'For Her' },
  { to: '/gifts/for-him', label: 'For Him' },
  { to: '/gifts/for-couples', label: 'For Couples' },
  { to: '/gifts/for-friends', label: 'Friends' },
  { to: '/category/personalized', label: 'Personalized' },
  { to: '/gifts/under-200', label: 'Under ₹200' },
  { to: '/gifts/under-500', label: 'Under ₹500' },
  { to: '/gifts/under-1000', label: 'Under ₹1000' },
];

/**
 * The eight ways in.
 *
 * Every card is a real landing page that already exists and is already
 * indexed - a visitor who taps one lands on a page written for that exact
 * search, not on a filter of the shop.
 */
const CATEGORY_CARDS = [
  { to: '/gifts/birthday', label: 'Birthday Gifts', img: '/images/bouquet-1.webp', note: 'Bouquets, frames and keepsakes' },
  { to: '/gifts/anniversary', label: 'Anniversary Gifts', img: '/images/frame-1.webp', note: 'For the two of you' },
  { to: '/gifts/for-her', label: 'Gifts for Her', img: '/images/cute-panda-7-1.webp', note: 'Bouquets, charms and lamps' },
  { to: '/gifts/for-him', label: 'Gifts for Him', img: '/images/evil-eye-1.webp', note: 'Keychains, frames and coasters' },
  { to: '/category/photo-frames', label: 'Photo Gifts', img: '/images/frame-3.webp', note: 'Your photographs, framed' },
  { to: '/category/personalized', label: 'Personalized Gifts', img: '/images/4x4frame.webp', note: 'With a name, photo or message' },
  { to: '/shop', label: 'Handmade Gifts', img: '/images/resin-1.webp', note: 'Every gift, made to order' },
  { to: '/hamper', label: 'Build a Hamper', img: '/images/pipe-bouquet-1.webp', note: 'Pick 2–4 gifts, save 10%' },
];

/** The four promises the shop actually keeps. */
const TRUST_POINTS = [
  {
    title: 'Made by Hand, To Order',
    body: 'Every gift is made in our Coimbatore studio - poured, pressed, printed or wrapped by us, never bought in and repackaged.',
  },
  {
    title: 'Your Photo, Your Words',
    body: 'Send us a photo, a name or a message and we will send you a draft of the design first. We only start once you have said yes.',
  },
  {
    title: 'Delivery Across India',
    body: 'Made to order, then couriered anywhere in India. The delivery charge is worked out from your PIN code before you pay.',
  },
  {
    title: 'Wrapped and Ribboned',
    body: 'Wrapped in paper with a ribbon and a handwritten card, so the moment they open the box is part of the gift.',
  },
];

/** Three steps, in the order they actually happen. */
const HOW_IT_WORKS = [
  {
    n: '01',
    title: 'Choose Your Gift',
    body: 'Browse the shop or let the gift finder do it for you. Every piece is priced plainly, and you can see exactly what is included.',
  },
  {
    n: '02',
    title: 'Share Your Customization',
    body: 'Send us your photo, names, dates and message on Instagram. We reply with a draft of the design for you to approve.',
  },
  {
    n: '03',
    title: 'Receive Your Special Gift',
    body: `We make it by hand, wrap it and courier it to you. Across India, delivery takes about ${SITE.transitTime} after dispatch.`,
  },
];

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${visible ? styles.revealVisible : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const heroBgRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      if (heroBgRef.current) {
        heroBgRef.current.style.transform = `translateY(${window.scrollY * 0.28}px)`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The best sellers are the real catalogue's highest-rated pieces that are
  // actually in stock - never a hand-picked list that could go out of date.
  const bestSellers = products
    .filter(p => p.inStock !== false)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0))
    .slice(0, 6);

  return (
    <div className={styles.home}>
      <Seo head={staticHeads.home()} />

      {/* ── 1. HERO ────────────────────────────────────────────────────── */}
      <section className={`${styles.hero} on-dark`}>
        <div ref={heroBgRef} className={styles.heroBg} />
        <HeroShowcase />
        <div className={styles.heroOverlay} />

        <div className={styles.heroContent}>
          <span className={styles.heroLabel}>✦ {SITE.tagline} ✦</span>
          <h1 className={styles.heroTitle}>Personalized gifts, made by hand in Coimbatore</h1>
          <p className={styles.heroSub}>
            Chocolate bouquets, custom photo frames and resin keepsakes - made to order for
            the person you have in mind, and delivered anywhere in India.
          </p>
          <div className={styles.heroBtns}>
            <Link to="/gift-finder" className="btn-gold">Find Their Perfect Gift</Link>
            <Link to="/shop" className="btn-outline">Browse All Gifts</Link>
          </div>
          <p className={styles.heroNote}>
            From {rupee(PRICE_MIN)} · Delivery charged by PIN code · Free collection from our studio
          </p>
        </div>
      </section>

      {/* ── A quiet brand strip between the hero and the content ───────── */}
      <div className={styles.marqueeWrap} aria-hidden="true">
        <div className={styles.marquee}>
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i}>
              Made to order in Coimbatore &nbsp;✦&nbsp; Your photos, your words &nbsp;✦&nbsp;
              Wrapped and ribboned &nbsp;✦&nbsp; Delivered across India &nbsp;✦&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* ── Occasion quick-browse ────────────────────────────────────────── */}
      <div className={styles.occasionStrip}>
        <span className={styles.occasionLabel}>What&rsquo;s the occasion?</span>
        <div className={styles.occasionPills}>
          {OCCASION_PILLS.map(({ to, label }) => (
            <Link key={to} to={to} className={styles.occasionPill}>{label}</Link>
          ))}
        </div>
      </div>

      {/* ── 2. SHOP BY OCCASION ─────────────────────────────────────────── */}
      <section className={styles.section}>
        <RevealSection>
          <div className={styles.sectionHead}>
            <span className="section-label">Shop by Occasion</span>
            <h2 className={styles.sectionTitle}>Find the gift that fits</h2>
            <div className="divider" />
          </div>
        </RevealSection>

        <div className={styles.catGrid}>
          {CATEGORY_CARDS.map(({ to, label, img, note }, i) => (
            <RevealSection key={label} delay={i * 60}>
              <Link to={to} className={styles.catCard}>
                <div className={styles.catImgWrap}>
                  <img
                    src={srcFor(img)}
                    srcSet={srcsetFor(img)}
                    sizes="(max-width: 720px) 46vw, (max-width: 1024px) 30vw, 280px"
                    alt={`${label} - handmade gifts from ${SITE.city}`}
                    width="600"
                    height="600"
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                    className={styles.catImg}
                  />
                </div>
                <div className={styles.catBody}>
                  <h3 className={styles.catLabel}>{label}</h3>
                  <p className={styles.catNote}>{note}</p>
                </div>
              </Link>
            </RevealSection>
          ))}
        </div>

        <div className={styles.sectionFoot}>
          <Link to="/shop" className="btn-outline">View All Gifts</Link>
        </div>
      </section>

      {/* ── 3. BEST SELLERS ────────────────────────────────────────────── */}
      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <RevealSection>
          <div className={styles.sectionHead}>
            <span className="section-label">Most Loved Gifts</span>
            <h2 className={styles.sectionTitle}>The ones that made someone&rsquo;s day</h2>
            <div className="divider" />
          </div>
        </RevealSection>

        <div className={styles.productGrid}>
          {bestSellers.map((p, i) => (
            <RevealSection key={p.slug} delay={i * 70}>
              <ProductCard product={p} eager={i < 2} />
            </RevealSection>
          ))}
        </div>

        <div className={styles.sectionFoot}>
          <Link to="/shop" className="btn-outline">View All Gifts</Link>
        </div>
      </section>

      {/* ── The craft interlude: the premium panel between the browsing
             sections. It stays exactly where it was - it is the piece of the
             site that shows the work being made. ───────────────────────── */}
      <CraftShowcase products={products} />

      {/* ── 4. WHY CHOOSE US ────────────────────────────────────────────── */}
      <section className={styles.section}>
        <RevealSection>
          <div className={styles.sectionHead}>
            <span className="section-label">What Makes Us Different</span>
            <h2 className={styles.sectionTitle}>Every detail matters when it&rsquo;s a gift</h2>
            <div className="divider" />
          </div>
        </RevealSection>

        <div className={styles.trustGrid}>
          {TRUST_POINTS.map((t, i) => (
            <RevealSection key={t.title} delay={i * 70}>
              <div className={styles.trustCard}>
                <span className={styles.trustNum}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className={styles.trustTitle}>{t.title}</h3>
                <p className={styles.trustBody}>{t.body}</p>
              </div>
            </RevealSection>
          ))}
        </div>
      </section>

      {/* ── 5. HOW IT WORKS ─────────────────────────────────────────────── */}
      <section className={`${styles.section} ${styles.stepsBand} on-dark`}>
        <RevealSection>
          <div className={styles.sectionHead}>
            <span className={styles.sectionLabelLight}>From Your Idea to Their Door</span>
            <h2 className={styles.sectionTitleLight}>Three easy steps, made personal</h2>
            <div className="divider" />
          </div>
        </RevealSection>

        <div className={styles.stepsGrid}>
          {HOW_IT_WORKS.map((s, i) => (
            <RevealSection key={s.n} delay={i * 90}>
              <div className={styles.step}>
                <span className={styles.stepNum}>{s.n}</span>
                <h3 className={styles.stepTitle}>{s.title}</h3>
                <p className={styles.stepBody}>{s.body}</p>
              </div>
            </RevealSection>
          ))}
        </div>

        <div className={styles.sectionFoot}>
          <Link to="/how-to-order" className="btn-outline">See the full process</Link>
        </div>
      </section>

      {/* ── 6. CUSTOMER REVIEWS ─────────────────────────────────────────── */}
      <section className={styles.section}>
        <RevealSection>
          <div className={styles.sectionHead}>
            <span className="section-label">Customer Reviews</span>
            <h2 className={styles.sectionTitle}>In their words</h2>
            <div className="divider" />
          </div>
        </RevealSection>

        <div className={styles.reviewGrid}>
          {testimonials.slice(0, 3).map((t, i) => (
            <RevealSection key={t.id} delay={i * 80}>
              <figure className={styles.reviewCard}>
                <div className={styles.reviewStars}>{'★'.repeat(t.rating)}</div>
                <blockquote className={styles.reviewText}>“{t.text}”</blockquote>
                <figcaption className={styles.reviewWho}>
                  <span className={styles.reviewName}>{t.name}</span>
                  <span className={styles.reviewGift}>{t.gift}</span>
                </figcaption>
              </figure>
            </RevealSection>
          ))}
        </div>

        <div className={styles.sectionFoot}>
          <Link to="/reviews" className="btn-outline">Read all reviews</Link>
        </div>

        {/* The verified reviews straight from the database - the same section
            the product pages and /reviews use. */}
        <Suspense fallback={null}>
          <ReviewsSection limit={3} showLink={false} heading="Verified reviews" />
        </Suspense>

        {/* Photographs sent in by customers, when there are any. */}
        <UgcGallery />
      </section>

      {/* ── 7. FINAL CTA ───────────────────────────────────────────────── */}
      <section className={`${styles.finalCta} on-dark`}>
        <RevealSection>
          <div className={styles.finalInner}>
            <span className={styles.sectionLabelLight}>One more thing</span>
            <h2 className={styles.finalTitle}>Have Someone Special in Mind?</h2>
            <p className={styles.finalText}>
              Answer three quick questions - occasion, budget, style - and we will point you at
              the gift they will actually like.
            </p>
            <Link to="/gift-finder" className="btn-gold">Find a Gift</Link>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
