import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../seo/content';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { SITE } from '../../data/site';
import { categoryPages, giftPages } from '../../data/seoContent';
import { srcFor, srcsetFor } from '../../lib/imageSrcset';
import styles from './Categories.module.css';

/**
 * The photo and the one line that goes with each card. The names, the
 * descriptions and the destinations all come from src/data/seoContent.js -
 * the same source the individual landing pages are built from - so this index
 * can never disagree with the pages it points at.
 */
const CATEGORY_ART = {
  bouquets: { img: '/images/bouquet-1.webp', note: 'Chocolate and pipe cleaner bouquets' },
  'photo-frames': { img: '/images/frame-1.webp', note: 'Frames designed around your photographs' },
  'resin-art': { img: '/images/resin-1.webp', note: 'Resin poured by hand, one piece at a time' },
  keychains: { img: '/images/resin-photo-1.webp', note: 'Small gifts with a lot of meaning' },
  'night-lights': { img: '/images/lamp-1.webp', note: 'Cute lamps and colour-changing lights' },
  'pipe-cleaner-flowers': { img: '/images/pipe-bouquet-1.webp', note: 'Flowers that never wilt' },
  personalized: { img: '/images/frame-2.webp', note: 'Your name, your photo, your message' },
  'photo-gifts': { img: '/images/resin-coaster-1.webp', note: 'Frames, coasters and photo keychains' },
};

const GIFT_ART = {
  birthday: { img: '/images/bouquet-3.webp', note: 'For the day they are thinking of you' },
  anniversary: { img: '/images/frame-2.webp', note: 'For the two of you' },
  'valentines-day': { img: '/images/resin-3.webp', note: 'Forever roses, hearts and chocolates' },
  wedding: { img: '/images/frame-6.webp', note: 'Couple frames and celebration bouquets' },
  'for-couples': { img: '/images/sunflower-pot-1.webp', note: 'Gifts that belong to both of you' },
  'for-her': { img: '/images/cute-panda-7-2.webp', note: 'Pretty things, made to order' },
  'for-him': { img: '/images/evil-eye-2.webp', note: 'Useful, and personal' },
  'for-friends': { img: '/images/pipe-2.webp', note: 'Playful keepsakes for best friends' },
  housewarming: { img: '/images/resin-coaster-1.webp', note: 'Coasters, desk frames and lamps' },
  'under-200': { img: '/images/pipe-1.webp', note: 'Handmade keepsakes from ₹49' },
  'under-500': { img: '/images/resin-2.webp', note: 'Thoughtful gifts on a smaller budget' },
  'under-1000': { img: '/images/resin-photo-2.webp', note: 'A little more room to be generous' },
};

function Card({ to, label, note, img }) {
  return (
    <Link to={to} className={styles.card}>
      <div className={styles.imgWrap}>
        <img
          src={srcFor(img)}
          srcSet={srcsetFor(img)}
          sizes="(max-width: 720px) 46vw, (max-width: 1024px) 30vw, 280px"
          alt={`${label} — ${note}`}
          width="600"
          height="600"
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          className={styles.img}
        />
      </div>
      <div className={styles.body}>
        <h3 className={styles.label}>{label}</h3>
        <p className={styles.note}>{note}</p>
        <span className={styles.cta}>Explore →</span>
      </div>
    </Link>
  );
}

export default function Categories() {
  return (
    <div className={`page-container ${styles.page}`}>
      <Seo head={staticHeads.categories()} />

      <section className={styles.hero}>
        <Breadcrumbs LinkComp={Link} items={[{ name: 'Home', path: '/' }, { name: 'Categories', path: '/categories' }]} />
        <span className={styles.eyebrow}>Categories</span>
        <h1 className={styles.heroTitle}>Browse Our Handmade Gift Categories</h1>
        <p className={styles.heroText}>
          Start with an occasion, or with the kind of thing you are looking for. Every gift we make
          is handmade in {SITE.city} and delivered across India.
        </p>
      </section>

      <section className={styles.group}>
        <div className={styles.groupHead}>
          <span className="section-label">By Occasion</span>
          <h2 className={styles.groupTitle}>Who is it for, and when?</h2>
          <div className="divider" />
        </div>
        <div className={styles.grid}>
          {giftPages.map(g => (
            <Card
              key={g.slug}
              to={`/gifts/${g.slug}`}
              label={g.name}
              note={GIFT_ART[g.slug]?.note || g.name}
              img={GIFT_ART[g.slug]?.img || '/images/bouquet-1.webp'}
            />
          ))}
        </div>
      </section>

      <section className={`${styles.group} ${styles.groupAlt}`}>
        <div className={styles.groupHead}>
          <span className="section-label">By Gift Type</span>
          <h2 className={styles.groupTitle}>What kind of gift?</h2>
          <div className="divider" />
        </div>
        <div className={styles.grid}>
          {categoryPages.map(c => (
            <Card
              key={c.slug}
              to={`/category/${c.slug}`}
              label={c.name}
              note={CATEGORY_ART[c.slug]?.note || c.name}
              img={CATEGORY_ART[c.slug]?.img || '/images/bouquet-1.webp'}
            />
          ))}
        </div>
        <div className={styles.foot}>
          <Link to="/shop" className="btn-outline">See every gift</Link>
        </div>
      </section>
    </div>
  );
}
