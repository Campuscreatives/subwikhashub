// The browser's half of the review API.
//
// Everything a customer can see about a review comes through here, and the
// server only ever hands back APPROVED reviews — there is no filter, flag or
// query a visitor can use to see something that has not been published.

/** The rating summary (average, count, distribution, featured reviews). */
export async function fetchReviewSummary(productId = null) {
  const params = new URLSearchParams();
  if (productId) params.set('productId', productId);
  const res = await fetch(`/api/feedback/summary?${params.toString()}`);
  if (!res.ok) throw new Error('Could not load the rating summary.');
  return res.json();
}

/**
 * A page of published reviews.
 *
 * `offset` is how many have already been loaded, so "load more" simply asks
 * for the next slice.
 */
export async function fetchReviews({
  productId = null, rating = null, sort = 'newest', limit = 12, offset = 0,
} = {}) {
  const params = new URLSearchParams();
  if (productId) params.set('productId', productId);
  if (rating) params.set('rating', String(rating));
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const res = await fetch(`/api/feedback/public?${params.toString()}`);
  if (!res.ok) throw new Error('Could not load the reviews.');
  return res.json();
}

/** A review's date, in the shop's own style. */
export function formatReviewDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
