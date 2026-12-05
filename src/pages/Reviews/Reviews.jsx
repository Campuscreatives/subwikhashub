import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../seo/content';
import Seo from '../../components/Seo/Seo';
import { staticHeads } from '../../lib/seo';
import { ReviewCard, Stars } from '../../components/Reviews/ReviewsSection';
import { fetchReviews, fetchReviewSummary } from '../../lib/reviewsApi';
import { RATING_LABELS } from '../../lib/feedback';
import { useAllProducts } from '../../hooks/useAllProducts';
import styles from './Reviews.module.css';

const WriteReviewPopup = lazy(() => import('../../components/Reviews/WriteReviewPopup'));

const PAGE_SIZE = 12;

const SORTS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'rating', label: 'Highest rated' },
];

export default function Reviews() {
  const allProducts = useAllProducts();
  const productsMap = useMemo(
    () => Object.fromEntries(allProducts.map(p => [p.slug ?? String(p.id), p])),
    [allProducts]
  );

  const [popupOpen, setPopupOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [sort, setSort] = useState('newest');
  const [loadingMore, setLoadingMore] = useState(false);

  // The list lives in one object keyed by the filter+sort that produced it,
  // so a stale answer is never shown against a new filter.
  const listKey = `${ratingFilter}|${sort}`;
  const [list, setList] = useState({ key: listKey, loading: true, failed: false, reviews: [], total: 0, hasMore: false });

  // The summary always describes EVERY published review - it must not change
  // when the list is filtered, or the average would lie.
  useEffect(() => {
    let cancelled = false;
    fetchReviewSummary()
      .then(sum => { if (!cancelled) setSummary(sum); })
      .catch(() => { if (!cancelled) setSummary(null); });
    return () => { cancelled = true; };
  }, []);

  const load = useCallback(async ({ rating, sort: order, offset }) => {
    const result = await fetchReviews({
      rating: rating || null,
      sort: order,
      limit: PAGE_SIZE,
      offset,
    });
    return result;
  }, []);

  // A change of filter or sort starts a fresh list.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const result = await load({ rating: ratingFilter, sort, offset: 0 });
        if (cancelled) return;
        setList({
          key: listKey,
          loading: false,
          failed: false,
          reviews: result.reviews || [],
          total: result.total || 0,
          hasMore: Boolean(result.hasMore),
        });
      } catch {
        if (cancelled) return;
        setList({ key: listKey, loading: false, failed: true, reviews: [], total: 0, hasMore: false });
      }
    })();

    return () => { cancelled = true; };
  }, [ratingFilter, sort, load, listKey]);

  const loading = list.loading || list.key !== listKey;
  const failed = !loading && list.failed;
  const reviews = list.key === listKey ? list.reviews : [];
  const total = list.key === listKey ? list.total : 0;
  const hasMore = list.key === listKey ? list.hasMore : false;

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const result = await load({ rating: ratingFilter, sort, offset: reviews.length });
      setList(prev => ({
        ...prev,
        reviews: [...prev.reviews, ...(result.reviews || [])],
        hasMore: Boolean(result.hasMore),
      }));
    } catch {
      setList(prev => ({ ...prev, failed: true }));
    } finally {
      setLoadingMore(false);
    }
  };

  const average = summary ? summary.averageRating : 0;
  const reviewTotal = summary ? summary.totalReviews : 0;

  return (
    <div className={`page-container ${styles.page}`}>
      <Seo head={staticHeads.reviews()} />

      <Breadcrumbs LinkComp={Link} items={[{ name: 'Home', path: '/' }, { name: 'Customer Reviews', path: '/reviews' }]} />

      <div className={styles.header}>
        <span className="section-label">Customer Reviews</span>
        <h1 className={styles.title}>What Our Customers Say ❤️</h1>
        <p className={styles.subtitle}>
          Every review here comes from a real order - the person rated the product, the packaging and
          the delivery after their gift actually arrived.
        </p>
        <button type="button" className="btn-gold" onClick={() => setPopupOpen(true)}>
          Write a Review
        </button>
      </div>

      {popupOpen && (
        <Suspense fallback={null}>
          <WriteReviewPopup onClose={() => setPopupOpen(false)} />
        </Suspense>
      )}

      {summary && reviewTotal > 0 && (
        <div className={styles.summary}>
          <div className={styles.scoreBox}>
            <span className={styles.score}>{average ? average.toFixed(1) : '-'}</span>
            <Stars rating={Math.round(average)} />
            <span className={styles.scoreCount}>
              {reviewTotal} review{reviewTotal === 1 ? '' : 's'}
            </span>
            {summary.verifiedCount > 0 && (
              <span className={styles.scoreVerified}>✓ {summary.verifiedCount} verified purchase{summary.verifiedCount === 1 ? '' : 's'}</span>
            )}
          </div>
          <div className={styles.bars}>
            {[5, 4, 3, 2, 1].map(n => {
              const count = (summary.distribution && summary.distribution[n]) || 0;
              const pct = reviewTotal ? Math.round((count / reviewTotal) * 100) : 0;
              const active = ratingFilter === n;
              return (
                <button
                  key={n}
                  type="button"
                  className={`${styles.barRow} ${active ? styles.barRowActive : ''}`}
                  onClick={() => setRatingFilter(active ? 0 : n)}
                  aria-pressed={active}
                >
                  <span className={styles.barLabel}>{n} ★</span>
                  <span className={styles.barTrack}>
                    <span className={styles.barFill} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={styles.barCount}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.chips}>
          <button
            type="button"
            className={`${styles.chip} ${ratingFilter === 0 ? styles.chipActive : ''}`}
            onClick={() => setRatingFilter(0)}
          >
            All ratings
          </button>
          {[5, 4, 3, 2, 1].map(n => (
            <button
              key={n}
              type="button"
              className={`${styles.chip} ${ratingFilter === n ? styles.chipActive : ''}`}
              onClick={() => setRatingFilter(ratingFilter === n ? 0 : n)}
            >
              {n} ★ {RATING_LABELS[n]}
            </button>
          ))}
        </div>
        <select className={styles.sort} value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort reviews">
          {SORTS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className={styles.state}>Loading reviews…</div>
      ) : failed ? (
        <div className={styles.state}>
          We could not load the reviews just now. Please try again in a moment - or{' '}
          <Link to="/contact">tell us what happened</Link>.
        </div>
      ) : reviews.length === 0 ? (
        <div className={styles.state}>
          {reviewTotal === 0
            ? 'We have not published any reviews yet. Every order is asked for one, so this will fill up soon.'
            : 'No reviews match that filter. Try “All ratings”.'}
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            {reviews.map(review => (
              <ReviewCard key={review.reference} review={review} productsMap={productsMap} />
            ))}
          </div>
          {hasMore && (
            <div className={styles.more}>
              <button type="button" className="btn-gold" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more reviews'}
              </button>
              <span className={styles.moreCount}>Showing {reviews.length} of {total}</span>
            </div>
          )}
        </>
      )}

      <div className={styles.cta}>
        <h2 className={styles.ctaTitle}>Bought something from us?</h2>
        <p className={styles.ctaText}>
          Your review helps the next person choose their gift - and it helps us make the next one
          better.
        </p>
        <button type="button" className="btn-gold" onClick={() => setPopupOpen(true)}>
          Write a Review
        </button>
      </div>
    </div>
  );
}
