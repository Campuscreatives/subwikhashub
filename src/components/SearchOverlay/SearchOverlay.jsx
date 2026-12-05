import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useAllProducts } from '../../hooks/useAllProducts';
import { priceOf, rupee } from '../../data/site';
import styles from './SearchOverlay.module.css';

export default function SearchOverlay({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(-1);
  const products = useAllProducts();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(p => p.inStock !== false)
      .filter(p =>
        p.name?.toLowerCase().includes(q) ||
        p.tagline?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        (Array.isArray(p.occasion) ? p.occasion.join(' ') : p.occasion)?.toLowerCase().includes(q) ||
        p.badge?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, products]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCursor(-1);
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor(c => Math.min(c + 1, results.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor(c => Math.max(c - 1, -1));
      } else if (e.key === 'Enter' && cursor >= 0 && results[cursor]) {
        e.preventDefault();
        navigate(`/product/${results[cursor].slug}`);
        onClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, cursor, results, navigate, onClose]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (query.trim()) {
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={styles.panel}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <span className={styles.searchIcon} aria-hidden="true">
            <SearchSvg />
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); setCursor(-1); }}
            placeholder="Chocolate bouquets, photo frames, keychains..."
            className={styles.input}
            autoComplete="off"
            spellCheck="false"
            aria-label="Search gifts"
          />
          {query && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => { setQuery(''); setCursor(-1); inputRef.current?.focus(); }}
              aria-label="Clear search"
            >
              <CloseSvg size={15} />
            </button>
          )}
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close search"
          >
            <CloseSvg size={18} />
            <span className={styles.closeBtnLabel}>Close</span>
          </button>
        </form>

        {results.length > 0 && (
          <ul className={styles.results} role="listbox" aria-label="Search suggestions">
            {results.map((p, i) => {
              const { low } = priceOf(p);
              return (
                <li key={p.slug} role="option" aria-selected={i === cursor}>
                  <Link
                    to={`/product/${p.slug}`}
                    className={`${styles.result} ${i === cursor ? styles.resultActive : ''}`}
                    onClick={onClose}
                    onMouseEnter={() => setCursor(i)}
                  >
                    <div className={styles.resultThumb}>
                      {p.images?.[0] && (
                        <img src={p.images[0]} alt="" width="56" height="56" loading="eager" />
                      )}
                    </div>
                    <div className={styles.resultMeta}>
                      <span className={styles.resultName}>{p.name}</span>
                      {p.tagline && <span className={styles.resultTagline}>{p.tagline}</span>}
                    </div>
                    <span className={styles.resultPrice}>{rupee(low)}</span>
                  </Link>
                </li>
              );
            })}
            <li className={styles.seeAll}>
              <button type="button" className={styles.seeAllBtn} onClick={handleSubmit}>
                Search all gifts for &ldquo;{query}&rdquo; &rarr;
              </button>
            </li>
          </ul>
        )}

        {query.trim().length >= 2 && results.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.emptyText}>
              No gifts found for <em>&ldquo;{query}&rdquo;</em>
            </p>
            <p className={styles.emptyHint}>
              Try &ldquo;birthday&rdquo;, &ldquo;anniversary&rdquo;, &ldquo;resin&rdquo; or &ldquo;keychain&rdquo;
            </p>
            <Link to="/shop" className="btn-gold" onClick={onClose}>Browse All Gifts</Link>
          </div>
        )}

        {query.trim().length < 2 && (
          <div className={styles.hints}>
            <p className={styles.hintsLabel}>Popular searches</p>
            <div className={styles.hintPills}>
              {['Chocolate Bouquet', 'Photo Frame', 'Resin Keychain', 'Anniversary', 'Birthday Gift', 'Custom Hamper'].map(term => (
                <button
                  key={term}
                  type="button"
                  className={styles.hintPill}
                  onClick={() => { setQuery(term); inputRef.current?.focus(); }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

function SearchSvg() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function CloseSvg({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
