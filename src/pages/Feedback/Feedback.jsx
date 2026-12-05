import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import FeedbackForm from '../../components/Feedback/FeedbackForm';
import { verifyFeedbackToken } from '../../lib/reviewsApi';
import { useAllProducts } from '../../hooks/useAllProducts';
import styles from './Feedback.module.css';

export default function Feedback() {
  const [params] = useSearchParams();

  const token = params.get('token') || '';
  const linkedOrder = params.get('order') || '';
  const linkedProduct = params.get('product') || '';
  const linkedName = params.get('name') || '';

  // ── Review mode: check the token before showing the form ───────────────
  const [tokenState, setTokenState] = useState(token ? { status: 'checking' } : { status: 'none' });
  const [review, setReview] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await verifyFeedbackToken(token);
        if (cancelled) return;
        if (data.valid) {
          setReview(data);
          setTokenState({ status: 'valid' });
        } else {
          setTokenState({ status: 'invalid', reason: data.reason || 'This link is not valid.' });
        }
      } catch {
        if (!cancelled) setTokenState({ status: 'error' });
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const feedbackSource = useMemo(() => {
    if (token) return 'feedback-page:token';
    if (linkedOrder) return `feedback-page:order:${linkedOrder}`;
    return 'feedback-page';
  }, [token, linkedOrder]);

  const reviewProductName = (review && review.productNames && review.productNames.length)
    ? review.productNames.join(', ')
    : (linkedName || '');

  // ── The review invitation ──────────────────────────────────────────────
  if (token) {
    return (
      <div className={`page-container ${styles.page}`}>
        <Helmet>
          <title>Share Your Review | Subwikha's Hub</title>
          <meta name="description" content="Tell us about your Subwikha's Hub gift - rate the product, the packaging and the delivery. It takes less than a minute." />
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <div className={styles.header}>
          <span className={styles.heroIcon}>💝</span>
          <span className="section-label">Your Review</span>
          <h1 className={styles.title}>
            {tokenState.status === 'checking' ? 'Checking your link…' : 'How did we do?'}
          </h1>
          <p className={styles.subtitle}>
            {tokenState.status === 'checking' && 'One moment - we are opening your review form.'}
            {tokenState.status === 'valid' && (
              <>
                Thank you for your order{review.orderId ? ` ${review.orderId}` : ''} - your gift has arrived, and
                we would love to hear what you think of it.
              </>
            )}
            {(tokenState.status === 'invalid' || tokenState.status === 'error') && (
              'We could not open that review link.'
            )}
          </p>
        </div>

        <div className={styles.inner}>
          <div className={styles.formCard}>
            {tokenState.status === 'checking' && (
              <div className={styles.stateBox}>
                <div className={styles.stateSpinner} />
                <p>Opening your review form…</p>
              </div>
            )}

            {tokenState.status === 'valid' && (
              <>
                {reviewProductName && (
                  <div className={styles.orderBanner}>
                    <span className={styles.orderLabel}>Your gift</span>
                    <span className={styles.orderValue}>{reviewProductName}</span>
                  </div>
                )}
                <FeedbackForm
                  token={token}
                  category="product"
                  sourcePage={feedbackSource}
                  orderId={review.orderId}
                  productName={reviewProductName}
                  lockedName={review.customerName}
                  initialDetails={reviewProductName ? { productName: reviewProductName } : null}
                  title="Rate your experience"
                  subtitle="Your name and email come from your order - you can still tell us anything else you would like to."
                />
              </>
            )}

            {(tokenState.status === 'invalid' || tokenState.status === 'error') && (
              <div className={styles.stateBox}>
                <span className={styles.stateIcon}>🔒</span>
                <p className={styles.stateText}>
                  {tokenState.status === 'invalid'
                    ? tokenState.reason
                    : 'We could not reach the server. Please check your connection and try again.'}
                </p>
                <p className={styles.stateText}>
                  If you would still like to tell us about your order, write to us from the{' '}
                  <Link to="/contact">contact page</Link> - we read every message.
                </p>
              </div>
            )}
          </div>

          <div className={styles.side}>
            <h2 className={styles.sideTitle}>What we ask for</h2>
            <ul className={styles.privacyList}>
              <li>Your overall rating, out of five.</li>
              <li>How the product, the packaging and the delivery were.</li>
              <li>Whether you would recommend us.</li>
              <li>Anything you would like to say (optional).</li>
            </ul>
            <div className={styles.privacyNote}>
              <h3 className={styles.privacyTitle}>🔒 Your privacy</h3>
              <p>
                This link opens the review form for your order only. It cannot be used to review
                anything else, and it stops working once you have reviewed.
              </p>
              <p className={styles.privacyLink}>
                Read more in our <Link to="/privacy">privacy policy</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Centralized product feedback page ─────────────────────────────────
  return (
    <GeneralFeedbackPage
      feedbackSource={feedbackSource}
      linkedProduct={linkedProduct}
      linkedName={linkedName}
    />
  );
}

function GeneralFeedbackPage({ feedbackSource, linkedProduct, linkedName }) {
  const products = useAllProducts();
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submittedFor, setSubmittedFor] = useState(null);

  // Pre-select the product if one was linked from the URL
  useEffect(() => {
    if (!linkedProduct || products.length === 0 || selectedProduct) return;
    const found = products.find(p => p.slug === linkedProduct || String(p.id) === linkedProduct);
    if (found) setSelectedProduct(found);
  }, [linkedProduct, products, selectedProduct]);

  // Lock body scroll while dialog is open
  useEffect(() => {
    if (!dialogOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setDialogOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [dialogOpen]);

  const filtered = useMemo(() =>
    products.filter(p =>
      !search || p.name?.toLowerCase().includes(search.toLowerCase())
    ),
    [products, search]
  );

  const handleSubmitted = (product) => {
    setDialogOpen(false);
    setSubmittedFor(product);
    setSelectedProduct(null);
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <Helmet>
        <title>Share Your Experience | Subwikha's Hub</title>
        <meta name="description" content="Tell us what you think of your Subwikha's Hub gift. Select a product and share your experience - your words help us make every gift more special." />
      </Helmet>

      <div className={styles.header}>
        <span className={styles.heroIcon}>💌</span>
        <span className="section-label">Your Voice Matters</span>
        <h1 className={styles.title}>Share Your Experience</h1>
        <p className={styles.subtitle}>Every gift tells a story. We&apos;d love to hear yours!</p>
      </div>

      {submittedFor ? (
        <div className={styles.successBanner}>
          <span className={styles.successBannerIcon}>💝</span>
          <h2 className={styles.successBannerTitle}>Thank you for sharing!</h2>
          <p className={styles.successBannerText}>
            Your feedback for <strong>{submittedFor.name}</strong> has been received.
            Once reviewed, it may appear on our reviews page and helps others choose their perfect gift.
          </p>
          <button className="btn-gold" onClick={() => setSubmittedFor(null)}>
            Leave More Feedback
          </button>
        </div>
      ) : (
        <>
          <div className={styles.searchRow}>
            <span className={styles.searchIcon}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search for a product…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search products"
            />
            {search && (
              <button className={styles.searchClear} onClick={() => setSearch('')} aria-label="Clear search">✕</button>
            )}
          </div>

          {products.length === 0 ? (
            <div className={styles.productsLoading}>
              <div className={styles.productsSpinner} />
            </div>
          ) : filtered.length === 0 ? (
            <div className={styles.emptyState}>
              <span>No products match &ldquo;{search}&rdquo;</span>
              <button className={styles.emptyStateClear} onClick={() => setSearch('')}>Clear search</button>
            </div>
          ) : (
            <div className={styles.productGrid}>
              {filtered.map(p => {
                const isSelected = selectedProduct?.slug === p.slug;
                return (
                  <button
                    key={p.slug || p.id}
                    className={`${styles.productCard} ${isSelected ? styles.productCardActive : ''}`}
                    onClick={() => setSelectedProduct(isSelected ? null : p)}
                    aria-pressed={isSelected}
                  >
                    <div className={styles.productCardImg}>
                      <img
                        src={p.images?.[0] || ''}
                        alt={p.name}
                        loading="lazy"
                        draggable="false"
                      />
                      {isSelected && <span className={styles.productCardCheck}>✓</span>}
                    </div>
                    <span className={styles.productCardName}>{p.name}</span>
                    {p.price && (
                      <span className={styles.productCardPrice}>₹{p.price.toLocaleString('en-IN')}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {selectedProduct && (
            <div className={styles.selectedBar}>
              <div className={styles.selectedBarLeft}>
                {selectedProduct.images?.[0] && (
                  <img src={selectedProduct.images[0]} alt="" className={styles.selectedBarThumb} />
                )}
                <span className={styles.selectedBarText}>
                  <span className={styles.selectedBarLabel}>Selected</span>
                  <strong className={styles.selectedBarName}>{selectedProduct.name}</strong>
                </span>
              </div>
              <button className="btn-gold" onClick={() => setDialogOpen(true)}>
                Write Your Review
              </button>
            </div>
          )}
        </>
      )}

      {/* Feedback dialog */}
      {dialogOpen && selectedProduct && (
        <div
          className={styles.overlay}
          onClick={e => { if (e.target === e.currentTarget) setDialogOpen(false); }}
          role="presentation"
        >
          <div className={styles.dialog} role="dialog" aria-modal="true" aria-label="Feedback form">
            <div className={styles.dialogHead}>
              <div className={styles.dialogProductInfo}>
                {selectedProduct.images?.[0] && (
                  <img
                    src={selectedProduct.images[0]}
                    alt={selectedProduct.name}
                    className={styles.dialogThumb}
                  />
                )}
                <div className={styles.dialogProductDetails}>
                  <span className={styles.dialogProductLabel}>Reviewing</span>
                  <span className={styles.dialogProductName}>{selectedProduct.name}</span>
                  <button
                    className={styles.changeProductBtn}
                    onClick={() => { setDialogOpen(false); setSelectedProduct(null); }}
                  >
                    Change product
                  </button>
                </div>
              </div>
              <button
                className={styles.closeBtn}
                onClick={() => setDialogOpen(false)}
                aria-label="Close feedback form"
              >✕</button>
            </div>

            <div className={styles.dialogBody}>
              <FeedbackForm
                compact
                category="product"
                productId={selectedProduct.slug}
                productName={selectedProduct.name}
                sourcePage={feedbackSource}
                initialDetails={{ productName: selectedProduct.name }}
                onSubmitted={() => handleSubmitted(selectedProduct)}
                title="Share your experience"
                subtitle="Your honest words help us make every gift more special 💌"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
