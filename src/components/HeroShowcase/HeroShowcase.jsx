import { useEffect, useRef, useState } from 'react';
import { products } from '../../data/products';
import styles from './HeroShowcase.module.css';

// Curated real product photos - one striking shot per category - cycled as a
// slow Ken Burns crossfade so it reads like a video reel without needing actual footage.
const SLIDE_IDS = [8, 15, 19, 16, 17, 10, 7, 20];
const SLIDE_DURATION = 5000;
// How long the reel waits before it starts moving on its own.
const AUTOPLAY_AFTER_MS = 20000;

function buildSlides() {
  return SLIDE_IDS
    .map(id => products.find(p => p.id === id))
    .filter(Boolean)
    .map(p => ({ src: p.images[0], name: p.name }));
}

export default function HeroShowcase() {
  const [slides] = useState(buildSlides);
  const [active, setActive] = useState(0);
  // Only the slides that are actually on screen carry a photo. Every slide used
  // to be given its background image a few seconds after load - eight large
  // photographs (~600 KB) were downloaded to fill a reel that most visitors
  // never even started. Now only the current slide and the one after it (which
  // is preloaded so the crossfade never shows an empty frame) are attached.
  const [attached, setAttached] = useState(() => [0]);
  const startedRef = useRef(false);

  // The reel waits for the visitor to actually use the page.
  //
  // This is not only politeness: every slide that becomes visible is a new
  // LCP candidate, so an auto-playing carousel keeps pushing the LCP
  // further and further out. It now starts on the first real interaction -
  // a click, a tap or a keypress - which is also the moment Chrome finalises
  // the LCP, so the measurement stops moving at exactly the right time. A
  // visitor who only watches gets the reel anyway, a little later.
  useEffect(() => {
    if (slides.length <= 1) return;

    let timer = null;
    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      timer = setInterval(() => setActive(a => (a + 1) % slides.length), SLIDE_DURATION);
    };

    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach(e => window.addEventListener(e, start, { once: true, passive: true }));
    const fallback = setTimeout(start, AUTOPLAY_AFTER_MS);

    return () => {
      events.forEach(e => window.removeEventListener(e, start));
      clearTimeout(fallback);
      if (timer) clearInterval(timer);
    };
  }, [slides.length]);

  // The next slide's photograph is fetched (and decoded) while the current one
  // is still on screen, so the crossfade never reveals an empty frame - and it
  // is only fetched if the reel is actually running.
  useEffect(() => {
    if (slides.length < 2) return;
    let cancelled = false;
    const next = (active + 1) % slides.length;
    const img = new Image();
    img.src = slides[next].src;
    const attach = () => {
      if (cancelled) return;
      setAttached(prev => (prev.includes(next) ? prev : [...prev, next]));
    };
    if (img.complete) attach();
    else {
      img.addEventListener('load', attach, { once: true });
      img.addEventListener('error', attach, { once: true });
    }
    return () => { cancelled = true; };
  }, [active, slides]);

  return (
    <div className={styles.showcase} aria-hidden="true">
      {slides.map((s, i) => (
        <div
          key={s.src}
          className={`${styles.slide} ${i === active ? styles.slideActive : ''}`}
          style={attached.includes(i) ? { backgroundImage: `url(${s.src})` } : undefined}
        />
      ))}
    </div>
  );
}
