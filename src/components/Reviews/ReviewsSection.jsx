import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReviews, fetchReviewSummary, formatReviewDate } from '../../lib/reviewsApi';
import styles from './ReviewsSection.module.css';

/**
 * The "What Our Customers Say" section.
 *
 * It is used in two places: on the homepage (a teaser with the best few
 * reviews) and on a product page (only that product's reviews). Both read
 * from the same place, so a review shows the same everywhere it appears.
 *
 * Nothing here is ever invented: if there are no published reviews the
 * section says so instead of showing a made-up average.
 */
export default function ReviewsSection({
  productId = null,
  limit = 6,
  showDistribution = false,
  heading = 'What Our Customers Say',
  showLink = true,
  preloaded = null,
  // Optional array of all products — used to show product thumbnail + link on each card.
  products = null,
}) {
  const productsMap = useMemo(() => {
    if (!products) return null;
    return Object.fromEntries(products.map(p => [p.slug ?? p.id, p]));
  }, [products]);
  // The key changes whenever the question changes - a different product, or a
  // different number of reviews - and the previous answer stops being the
  // answer to the new question.
  const key = `${productId || 'all'}|${limit}`;
  const [result, setResult] = useState({ key, loading: true, failed: false, summary: null, reviews: [] });

  useEffect(() => {
    if (preloaded) {
      setResult({
        key,
        loading: false,
        failed: false,
        summary: { totalReviews: preloaded.count, averageRating: preloaded.average, verifiedCount: 0, distribution: {} },
        reviews: preloaded.reviews || [],
      });
      return;
    }
    let cancelled = false;

    (async () => {
      try {
        const [sum, list] = await Promise.all([
          fetchReviewSummary(productId),
          fetchReviews({ productId, limit }),
        ]);
        if (cancelled) return;
        setResult({ key, loading: false, failed: false, summary: sum, reviews: list.reviews || [] });
      } catch {
        if (cancelled) return;
        setResult({ key, loading: false, failed: true, summary: null, reviews: [] });
      }
    })();

    return () => { cancelled = true; };
  }, [key, productId, limit, preloaded]);

  // While the key has changed, the old answer is stale - show the loader.
  const loading = result.loading || result.key !== key;
  const failed = !loading && result.failed;
  const summary = result.key === key ? result.summary : null;
  const reviews = result.key === key ? result.reviews : [];

  if (loading) {
    // The skeleton deliberately mirrors the loaded section - same heading, same
    // grid, same number of cards. A small loader that is replaced by a full
    // section pushes everything below it (including the footer) down, and
    // that is a layout shift the visitor can see.
    return (
      <section className={styles.section} aria-busy="true" aria-label={`${heading} - loading`}>
        <div className={styles.head}>
          <span className="section-label">Customer Reviews</span>
          <h2 className={styles.heading}>{heading} ❤️</h2>
        </div>
        <div className={styles.grid}>
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true">
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonLine} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (failed) return null;

  const total = summary ? summary.totalReviews : 0;
  if (!total && !reviews.length) return null;

  const average = summary ? summary.averageRating : 0;

  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <span className="section-label">Customer Reviews</span>
        <h2 className={styles.heading}>{heading} ❤️</h2>
        {total > 0 && (
          <div className={styles.headMeta}>
            <span className={styles.headScore}>
              {average ? average.toFixed(1) : '-'}<span className={styles.headStar}>★</span>
            </span>
            <span className={styles.headCount}>
              {total} review{total === 1 ? '' : 's'}
              {summary && summary.verifiedCount > 0 && ` · ${summary.verifiedCount} verified purchase${summary.verifiedCount === 1 ? '' : 's'}`}
            </span>
          </div>
        )}
      </div>

      {showDistribution && summary && total > 0 && (
        <Distribution distribution={summary.distribution} total={total} />
      )}

      {reviews.length > 0 ? (
        <div className={styles.grid}>
          {reviews.map(review => (
            <ReviewCard key={review.reference} review={review} productsMap={productsMap} />
          ))}
        </div>
      ) : (
        <p className={styles.empty}>
          We have not published any reviews yet - but every order is asked for one, so this will
          fill up soon.
        </p>
      )}

      {showLink && (
        <div className={styles.foot}>
          <Link to="/reviews" className="btn-gold">Read all reviews</Link>
        </div>
      )}
    </section>
  );
}

/** One review, as a card. */
export function ReviewCard({ review, productsMap = null }) {
  const product = productsMap && review.productId ? productsMap[review.productId] : null;
  const productImg = product
    ? (Array.isArray(product.images) ? product.images[0] : product.image)
    : null;

  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.cardName}>{review.name}</span>
        {review.isVerifiedPurchase && (
          <span className={styles.verified} title="Verified purchase">✓ Verified</span>
        )}
      </div>
      {review.rating > 0 && <Stars rating={review.rating} />}
      {review.message && <p className={styles.cardText}>{review.message}</p>}
      {review.adminReply && (
        <div className={styles.reply}>
          <span className={styles.replyLabel}>Reply from Subwikha's Hub</span>
          <p className={styles.replyText}>{review.adminReply}</p>
        </div>
      )}
      {/* Product chip — shows thumbnail + name + link when productsMap is available */}
      {review.productId && (
        <div className={styles.cardProductChip}>
          {productImg && (
            <img src={productImg} alt="" className={styles.cardProductImg} loading="lazy" />
          )}
          {product ? (
            <Link to={`/products/${review.productId}`} className={styles.cardProductLink}>
              {review.productName || product.name}
            </Link>
          ) : (
            <span className={styles.cardProduct}>{review.productName}</span>
          )}
        </div>
      )}
      <div className={styles.cardFoot}>
        {review.createdAt && <span className={styles.cardDate}>{formatReviewDate(review.createdAt)}</span>}
        {review.recommendation === true && <span className={styles.recommend}>Would recommend</span>}
        {review.recommendation === false && <span className={styles.notRecommend}>Would not recommend</span>}
      </div>
    </article>
  );
}

/** A row of five stars. */
export function Stars({ rating = 0, size = 'md' }) {
  const value = parseInt(rating, 10) || 0;
  return (
    <span
      className={`${styles.stars} ${size === 'sm' ? styles.starsSm : ''}`}
      role="img"
      aria-label={value ? `${value} out of 5 stars` : 'Not rated'}
    >
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} className={n <= value ? styles.starOn : styles.starOff}>★</span>
      ))}
    </span>
  );
}

/** The five bars that show how the ratings are spread. */
export function Distribution({ distribution = {}, total = 0 }) {
  return (
    <div className={styles.distribution}>
      {[5, 4, 3, 2, 1].map(n => {
        const count = distribution[n] || 0;
        const pct = total ? Math.round((count / total) * 100) : 0;
        return (
          <div key={n} className={styles.distRow}>
            <span className={styles.distLabel}>{n} ★</span>
            <span className={styles.distTrack}>
              <span className={styles.distFill} style={{ width: `${pct}%` }} />
            </span>
            <span className={styles.distCount}>{count}</span>
          </div>
        );
      })}
    </div>
  );
}
