import { useEffect, useRef, useState } from 'react';
import { useAllProducts } from '../../hooks/useAllProducts';
import { submitFeedback } from '../../lib/reviewsApi';
import styles from './WriteReviewPopup.module.css';

const STAR_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

export default function WriteReviewPopup({ onClose }) {
  const products = useAllProducts();
  const submittingRef = useRef(false);

  const [productId, setProductId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [errorMsg, setErrorMsg] = useState('');

  // Body scroll lock
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const selectedProduct = products.find(p => (p.slug ?? String(p.id)) === productId);

  const handleSubmit = async e => {
    e.preventDefault();
    if (submittingRef.current) return;

    // Validation
    if (!productId) { setErrorMsg('Please select a product.'); return; }
    if (!name.trim()) { setErrorMsg('Please enter your name.'); return; }
    if (rating < 1) { setErrorMsg('Please choose a star rating.'); return; }
    if (message.trim().length < 10) { setErrorMsg('Your review must be at least 10 characters.'); return; }

    submittingRef.current = true;
    setStatus('submitting');
    setErrorMsg('');

    try {
      const result = await submitFeedback({
        category: 'review',
        productId,
        productName: selectedProduct?.name ?? '',
        name: name.trim(),
        email: email.trim() || undefined,
        rating,
        message: message.trim(),
      });

      if (result.ok) {
        setStatus('success');
      } else {
        const msg = result.message || result.error || 'Something went wrong. Please try again.';
        setErrorMsg(msg);
        setStatus('error');
        submittingRef.current = false;
      }
    } catch {
      setErrorMsg('Could not send your review. Please check your connection and try again.');
      setStatus('error');
      submittingRef.current = false;
    }
  };

  const displayRating = hoverRating || rating;

  return (
    <div className={styles.overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true" aria-label="Write a review">
      <div className={styles.modal} data-lenis-prevent>
        {/* Header */}
        <div className={styles.head}>
          <div>
            <span className={styles.headLabel}>Customer Reviews</span>
            <h2 className={styles.headTitle}>Write a Review</h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {status === 'success' ? (
          <div className={styles.success}>
            <span className={styles.successIcon}>✓</span>
            <h3 className={styles.successTitle}>Thank you!</h3>
            <p className={styles.successText}>
              Your review has been received. Once our team approves it, it will appear on the reviews page.
            </p>
            <button type="button" className="btn-gold" onClick={onClose}>Close</button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {/* Product selector */}
            <label className={styles.fieldLabel}>
              Product you're reviewing <span className={styles.req}>*</span>
              <select
                className={styles.select}
                value={productId}
                onChange={e => setProductId(e.target.value)}
                required
              >
                <option value="">— choose a product —</option>
                {products.map(p => (
                  <option key={p.slug ?? p.id} value={p.slug ?? String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Star rating */}
            <div className={styles.fieldLabel}>
              Your rating <span className={styles.req}>*</span>
              <div className={styles.stars} role="group" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    className={`${styles.starBtn} ${n <= displayRating ? styles.starOn : styles.starOff}`}
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHoverRating(n)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  >★</button>
                ))}
                {displayRating > 0 && (
                  <span className={styles.starLabel}>{STAR_LABELS[displayRating]}</span>
                )}
              </div>
            </div>

            {/* Name */}
            <label className={styles.fieldLabel}>
              Your name <span className={styles.req}>*</span>
              <input
                className={styles.input}
                type="text"
                placeholder="e.g. Priya S."
                value={name}
                onChange={e => setName(e.target.value)}
                required
                maxLength={80}
              />
            </label>

            {/* Email (optional) */}
            <label className={styles.fieldLabel}>
              Email <span className={styles.optional}>(optional — earns a Verified badge)</span>
              <input
                className={styles.input}
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                maxLength={120}
              />
            </label>

            {/* Review text */}
            <label className={styles.fieldLabel}>
              Your review <span className={styles.req}>*</span>
              <textarea
                className={styles.textarea}
                placeholder="What did you love? How was the packaging and delivery?"
                value={message}
                onChange={e => setMessage(e.target.value)}
                required
                rows={4}
                maxLength={1200}
              />
              <span className={styles.charCount}>{message.length} / 1200</span>
            </label>

            {errorMsg && (
              <p className={styles.error} role="alert">{errorMsg}</p>
            )}

            <div className={styles.actions}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-gold" disabled={status === 'submitting'}>
                {status === 'submitting' ? 'Sending…' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
