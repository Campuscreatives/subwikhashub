import { Link } from 'react-router-dom';
import styles from './BrandLogo.module.css';

/**
 * The brand identity.
 *
 * It used to be two things sitting next to each other: the monogram in a box
 * on the left, and the name typed out on the right. Two objects, two
 * alignments, no relationship - the eye read them as a picture beside some
 * text rather than as one logo.
 *
 * The shop's own artwork already contained the answer. Drawn as one piece, it
 * is three parts, and every part is doing something:
 *
 *   • the interlocked SH - the shop's initials, as a monogram;
 *   • the ribbon that leaves the S - a brush stroke that starts heavy and
 *     lifts away to a point. It is the gesture of something being written by
 *     hand and then given away;
 *   • the pen-nib that stands in for the "I" of SUBWIKHA - the handwriting
 *     itself.
 *
 * So the identity here is assembled from those three, and nothing else:
 *
 *      [SH]  SUBW<nib>KHA'S HUB
 *            ═══════════════════       ← the ribbon, laid flat as the rule
 *            WHERE MEMORIES BECOME GIFTS
 *
 * The name is live text, not a picture of text: it stays crisp at every size,
 * it can be selected and searched, and a screen reader reads the brand name
 * instead of an image description. Only the nib is an image, because it is a
 * drawing of a nib and no typeface holds one.
 */
export default function BrandLogo({
  size = 'md',
  linked = true,
  className = '',
  tagline = true,
  stacked = false,
}) {
  const lockup = (
    <span className={`${styles.lockup} ${styles[size]} ${stacked ? styles.stacked : ''} ${className}`}>
      {/* The monogram: the shop's initials, one letterform. */}
      <img
        className={styles.mark}
        src="/logo-ligature-gold.webp"
        alt=""
        width="32"
        height="54"
        decoding="async"
      />
      <span className={styles.word}>
        <span className={styles.name}>
          SUBW
          {/* The nib is the "I". It is a drawing, so it is an image - with an
              empty alt, because the letter it stands for is already spelled
              out around it. */}
          <img className={styles.nib} src="/logo-nib-gold.webp" alt="" width="10" height="21" />
          KHA&rsquo;S HUB
        </span>
        {tagline && <span className={styles.tag}>Where Memories Become Gifts</span>}
      </span>
      {/* The ribbon, laid flat: the same stroke that leaves the S, now running
          under the name and lifting away at the end. */}
      <span className={styles.rule} aria-hidden="true" />
    </span>
  );

  if (!linked) return lockup;

  return (
    <Link to="/" className={styles.link} aria-label="Subwikha's Hub - home">
      {lockup}
    </Link>
  );
}
