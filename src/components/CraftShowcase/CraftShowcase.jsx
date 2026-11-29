import { useEffect, useRef, useState } from 'react';
import { srcFor, srcsetFor } from '../../lib/imageSrcset';
import styles from './CraftShowcase.module.css';

/**
 * The craft interlude — a gift that opens as you scroll.
 *
 * This used to be a WebGL scene built with Three.js: an abstract gift box that
 * opened, spun and blew itself apart with 180 confetti particles.
 *
 * It was the most expensive thing on the site for the least value:
 *
 *   • Three.js is 182 KB gzipped — the single largest JavaScript download the
 *     shop asked a visitor to make, to draw a box that looks nothing like the
 *     photographs of the gifts actually for sale.
 *   • A WebGL scene holds a rendering context, a 60 fps loop and the GPU. On a
 *     phone that is heat, battery and the reason the page stutters.
 *   • The scene was built in PINK, which is not the brand.
 *
 * What replaces it is the same idea with none of that: a CSS gift box that
 * opens as the section scrolls, revealing a REAL product photograph from the
 * catalogue. One scroll listener writes a single CSS variable — `--p`, the
 * scroll progress from 0 to 1 — and the compositor does the rest. No canvas,
 * no WebGL, no dependency, no download.
 *
 * The scroll story is the same: the section pins, the lid opens, and the gift
 * appears.
 */

const DEFAULT_TAGLINES = [
  'Handcrafted With Love',
  'Every Gift Tells a Story',
  'Free Shipping Above ₹500',
  '100% Made By Hand',
  'Wrapped With Care, Always',
];

// Picked once per mount, so a different visitor sees a different gift emerge
// rather than the same one every time.
function pickReveal(products, taglines) {
  if (products.length > 0 && Math.random() < 0.55) {
    const p = products[Math.floor(Math.random() * products.length)];
    if (p?.images?.[0]) return { type: 'product', image: p.images[0], name: p.name };
  }
  return { type: 'tagline', text: taglines[Math.floor(Math.random() * taglines.length)] };
}

export default function CraftShowcase({
  products = [],
  taglines = DEFAULT_TAGLINES,
  label = '✦ Every Gift, An Experience ✦',
  title = 'Unwrap Something Special',
  subtitle = 'Scroll to see it come together — just like every order does, by hand.',
}) {
  const wrapRef = useRef(null);
  const [reveal] = useState(() => pickReveal(products, taglines));

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      // A still frame that shows the gift already open. No listener, and no
      // 200vh band to scroll through for an animation.
      el.style.setProperty('--p', '0.62');
      return;
    }

    let raf = null;
    const update = () => {
      raf = null;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (raf === null) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className={styles.wrap} ref={wrapRef}>
      <div className={styles.pin}>
        <div className={styles.stage}>
          <GiftBox />
          <div className={styles.glow} />
          <div className={styles.reveal}>
            {reveal.type === 'product' ? (
              <>
                <img
                  src={srcFor(reveal.image)}
                  srcSet={srcsetFor(reveal.image)}
                  sizes="(max-width: 720px) 70vw, 420px"
                  alt={reveal.name}
                  width="600"
                  height="600"
                  loading="lazy"
                  decoding="async"
                  className={styles.revealImg}
                />
                <span className={styles.revealName}>{reveal.name}</span>
              </>
            ) : (
              <span className={styles.revealText}>{reveal.text}</span>
            )}
          </div>
        </div>

        <div className={styles.overlay}>
          <span className={styles.label}>{label}</span>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.sub}>{subtitle}</p>
        </div>
      </div>
    </section>
  );
}

/** The gift box: a base, a hinged lid with a ribbon and a bow. */
function GiftBox() {
  return (
    <div className={styles.box}>
      <div className={styles.boxBase} />
      <div className={styles.boxLid}>
        <span className={styles.lidRibbon} />
        <span className={styles.bow}>
          <span className={styles.bowLoop} />
          <span className={styles.bowLoop} />
          <span className={styles.bowKnot} />
        </span>
      </div>
      <div className={styles.ribbonV} />
      <div className={styles.ribbonH} />
    </div>
  );
}
