import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import FeedbackForm from '../../components/Feedback/FeedbackForm';
import { FEEDBACK_CATEGORY_CONFIG } from '../../lib/feedback';
import styles from './Feedback.module.css';

export default function Feedback() {
  const [params] = useSearchParams();

  // The link we email the customer after their order carries a TOKEN, not the
  // order id. The token is the only thing that proves the review belongs to
  // that order — the server checks it, and only the server knows what is
  // behind it.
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
        const res = await fetch(`/api/feedback/verify/${encodeURIComponent(token)}`);
        const data = await res.json().catch(() => ({}));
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

  // A customer arriving from their order is almost certainly talking about
  // the product — so it is pre-selected, and they can still change it.
  const [category, setCategory] = useState(() => (linkedOrder || token ? 'product' : ''));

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
          <meta name="description" content="Tell us about your Subwikha's Hub gift — rate the product, the packaging and the delivery. It takes less than a minute." />
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <div className={styles.header}>
          <span className={styles.heroIcon}>💝</span>
          <span className="section-label">Your Review</span>
          <h1 className={styles.title}>
            {tokenState.status === 'checking' ? 'Checking your link…' : 'How did we do?'}
          </h1>
          <p className={styles.subtitle}>
            {tokenState.status === 'checking' && 'One moment — we are opening your review form.'}
            {tokenState.status === 'valid' && (
              <>
                Thank you for your order{review.orderId ? ` ${review.orderId}` : ''} — your gift has arrived, and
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
                  subtitle="Your name and email come from your order — you can still tell us anything else you would like to."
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
                  <Link to="/contact">contact page</Link> — we read every message.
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

  // ── The general feedback form ──────────────────────────────────────────
  return (
    <div className={`page-container ${styles.page}`}>
      <Helmet>
        <title>Share Your Feedback | Subwikha's Hub</title>
        <meta name="description" content="Tell us what you think — your feedback helps us make every Subwikha's Hub gift more special. Product, delivery, packaging, website or a complaint — we read everything." />
      </Helmet>

      <div className={styles.header}>
        <span className={styles.heroIcon}>💌</span>
        <span className="section-label">Your Voice Matters</span>
        <h1 className={styles.title}>Share Your Feedback</h1>
        <p className={styles.subtitle}>
          {linkedOrder
            ? `Thank you for your order ${linkedOrder}${linkedName ? ` (${linkedName})` : ''} — we'd love to hear what you think of it.`
            : 'Whether you loved the gift, spotted a problem, or just had an idea — we read every single message. It helps us make every gift more special.'}
        </p>
      </div>

      <div className={styles.inner}>
        {/* The one reusable form, configured for this page. */}
        <div className={styles.formCard}>
          <FeedbackForm
            category={category || undefined}
            sourcePage={feedbackSource}
            orderId={linkedOrder || null}
            productId={linkedProduct || null}
            productName={linkedName || null}
            initialDetails={linkedName ? { productName: linkedName } : null}
            title="Tell us everything"
          />
        </div>

        {/* A quiet category picker that pre-fills the form. */}
        <div className={styles.side}>
          <h2 className={styles.sideTitle}>What would you like to tell us about?</h2>
          <div className={styles.categoryList}>
            {FEEDBACK_CATEGORY_CONFIG.map(c => (
              <button
                key={c.key}
                className={`${styles.categoryBtn} ${category === c.key ? styles.categoryBtnActive : ''}`}
                onClick={() => setCategory(category === c.key ? '' : c.key)}
              >
                <span className={styles.categoryIcon}>{c.icon}</span>
                <span className={styles.categoryText}>
                  <span className={styles.categoryName}>{c.label}</span>
                  <span className={styles.categoryDesc}>{c.description}</span>
                </span>
              </button>
            ))}
          </div>

          <div className={styles.privacyNote}>
            <h3 className={styles.privacyTitle}>🔒 Your privacy</h3>
            <p>
              We only ask for your name and contact details so we can get back to you — and you can
              send feedback completely anonymously instead. We never share anything you tell us with
              anyone else.
            </p>
            <p className={styles.privacyLink}>
              Read more in our <Link to="/privacy">privacy policy</Link>.
            </p>
            <p className={styles.privacyLink}>
              Want to see what other customers said? <Link to="/reviews">Read our reviews</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
