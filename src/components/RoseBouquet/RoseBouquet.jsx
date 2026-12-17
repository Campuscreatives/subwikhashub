import { useEffect, useRef } from 'react';
import styles from './RoseBouquet.module.css';

const PREFERS_REDUCED = typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function RoseBouquet() {
  const wrapperRef = useRef(null);
  const canvasRef  = useRef(null);
  const overlayRef = useRef(null);
  const cleanupRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas  = canvasRef.current;
    if (!wrapper || !canvas || PREFERS_REDUCED) return;

    let mounted = true;

    import('./roseScene.js')
      .then(({ buildRoseScene }) =>
        buildRoseScene({ canvas, wrapper, overlayEl: overlayRef.current })
      )
      .then(cleanup => {
        if (mounted) {
          cleanupRef.current = cleanup;
        } else {
          cleanup();
        }
      })
      .catch(() => {
        // Three.js failed — hide canvas so CSS photo fallback shows
        if (canvas) canvas.style.display = 'none';
      });

    return () => {
      mounted = false;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return (
    <div ref={wrapperRef} className={styles.scrollWrapper}>
      <div className={styles.stickyScene}>

        {/* CSS photo fallback — visible when canvas is hidden or for reduced-motion */}
        <div className={styles.scene}>
          <div className={styles.photoLayer} data-layer="back" />
          <div className={styles.photoLayer} data-layer="main" />
        </div>

        {/* Three.js canvas — covers photo layers once loaded */}
        {!PREFERS_REDUCED && (
          <canvas ref={canvasRef} className={styles.glCanvas} />
        )}

        {/* Brand overlay — opacity 0, fades in at Beat 9 via GSAP */}
        <div ref={overlayRef} className={styles.brandOverlay} aria-hidden="true">
          <p className={styles.tagline}>Some feelings deserve more than words.</p>
          <h2 className={styles.title}>Where Memories<br />Become Gifts</h2>
          <p className={styles.brand}>Subwikha&rsquo;s Hub</p>
          <span className={styles.cta}>Coming Soon</span>
        </div>

        {/* Static text fallback for reduced-motion / no-JS */}
        <div className={styles.staticOverlay}>
          <p className={styles.tagline}>Some feelings deserve more than words.</p>
          <h2 className={styles.title}>Where Memories Become Gifts</h2>
          <p className={styles.brand}>Subwikha&rsquo;s Hub</p>
          <span className={styles.cta}>Coming Soon</span>
        </div>

      </div>
    </div>
  );
}
