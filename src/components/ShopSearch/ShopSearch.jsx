import { useState, useEffect, useRef, useMemo, useCallback, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { priceOf, rupee } from '../../data/site';
import { categories as CATS } from '../../data/products';
import styles from './ShopSearch.module.css';

// Keyword → category ids (kept in sync with Shop.jsx so autocomplete results
// match the grid that appears after the user submits their search).
const CAT_ALIASES = {
  keychain:  ['resin', 'pipe', 'photo', 'metal'],
  keychains: ['resin', 'pipe', 'photo', 'metal'],
  bouquet:   ['bouquets'],
  bouquets:  ['bouquets'],
  frame:     ['frames'],
  frames:    ['frames'],
  light:     ['lighting'],
  lamp:      ['lighting'],
  pot:       ['pots'],
  magnet:    ['magnets'],
  resin:     ['resin'],
  pipe:      ['pipe'],
};

function getMatchedCats(q) {
  return Object.entries(CAT_ALIASES)
    .filter(([kw]) => q.includes(kw))
    .flatMap(([, cats]) => cats);
}

function highlightMatch(text, query) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <Fragment>
      {text.slice(0, idx)}
      <mark className={styles.hl}>{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </Fragment>
  );
}

export default function ShopSearch({ value, onChange, onSelectCategory, products }) {
  const [open, setOpen]       = useState(false);
  const [cursor, setCursor]   = useState(-1);
  const [rect, setRect]       = useState(null);
  const wrapRef  = useRef(null);
  const inputRef = useRef(null);
  const listId   = 'shop-search-listbox';

  // ── Suggestions (synchronous — all data is already in memory) ────────────
  const { prodMatches, catMatches } = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (q.length < 2) return { prodMatches: [], catMatches: [] };

    const matchedCats = getMatchedCats(q);

    // Split into tiers so name-first matches float to the top.
    const tier1 = [], tier2 = [], tier3 = [];
    for (const p of products) {
      if (!p.name) continue;
      if (p.name.toLowerCase().includes(q)) {
        tier1.push(p);
      } else if (p.tagline?.toLowerCase().includes(q)) {
        tier2.push(p);
      } else if (
        p.description?.toLowerCase().includes(q) ||
        matchedCats.includes(p.category)
      ) {
        tier3.push(p);
      }
    }
    const prodMatches = [...tier1, ...tier2, ...tier3].slice(0, 6);

    const catMatches = CATS
      .filter(c => c.id !== 'all' && c.label.toLowerCase().includes(q))
      .slice(0, 2);

    return { prodMatches, catMatches };
  }, [value, products]);

  const hasResults    = prodMatches.length > 0 || catMatches.length > 0;
  const hasQuery      = value.trim().length >= 2;
  // Index scheme: 0…catMatches.length-1 = category chips, then products, last = "view all"
  const viewAllIdx    = catMatches.length + prodMatches.length;
  const totalItems    = hasResults ? viewAllIdx + 1 : 0;

  // ── Position the portal panel under the input ──────────────────────────
  const measure = useCallback(() => {
    if (wrapRef.current) setRect(wrapRef.current.getBoundingClientRect());
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener('scroll',  measure, { passive: true });
    window.addEventListener('resize',  measure, { passive: true });
    return () => {
      window.removeEventListener('scroll',  measure);
      window.removeEventListener('resize',  measure);
    };
  }, [open, measure]);

  // ── Open / close on input change ──────────────────────────────────────
  useEffect(() => {
    if (value.trim().length >= 2) {
      setOpen(true);
      setCursor(-1);
    } else {
      setOpen(false);
    }
  }, [value]);

  // ── Close on outside click ───────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // ── Keyboard handler (attached to the input) ──────────────────────────
  const handleKeyDown = (e) => {
    if (!open) return;

    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor(c => Math.min(c + 1, totalItems - 1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor(c => Math.max(c - 1, -1));
      return;
    }
    if (e.key === 'Enter' && cursor >= 0) {
      e.preventDefault();
      if (cursor === viewAllIdx) {
        setOpen(false); // grid updates live; just close dropdown
      } else if (cursor < catMatches.length) {
        onSelectCategory(catMatches[cursor].id);
        onChange('');
        setOpen(false);
      } else {
        const p = prodMatches[cursor - catMatches.length];
        // Navigate via the Link click – trigger a synthetic click on the focused row
        document.getElementById(`ssa-item-${cursor}`)?.click();
      }
    }
  };

  const q = value.trim();

  return (
    <div ref={wrapRef} className={styles.wrap}>
      {/* ── Input row ────────────────────────────────────────────────── */}
      <div className={styles.inputRow} data-open={open || undefined}>
        <span className={styles.icon} aria-hidden="true"><SearchSvg /></span>
        <input
          ref={inputRef}
          id="shop-search-input"
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (value.trim().length >= 2) { measure(); setOpen(true); } }}
          placeholder="Search keychains, frames, bouquets..."
          className={styles.input}
          autoComplete="off"
          spellCheck="false"
          aria-label="Search gifts"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={cursor >= 0 ? `ssa-item-${cursor}` : undefined}
        />
        {value && (
          <button
            className={styles.clear}
            type="button"
            onClick={() => { onChange(''); setOpen(false); inputRef.current?.focus(); }}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Portal dropdown ──────────────────────────────────────────── */}
      {open && rect && createPortal(
        <div
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          className={styles.dropdown}
          style={{
            position: 'fixed',
            top:   rect.bottom + 8,
            left:  rect.left,
            width: rect.width,
          }}
          onMouseLeave={() => setCursor(-1)}
        >
          {/* Category chip matches */}
          {catMatches.map((cat, i) => (
            <button
              key={cat.id}
              id={`ssa-item-${i}`}
              role="option"
              aria-selected={cursor === i}
              className={`${styles.catRow} ${cursor === i ? styles.focused : ''}`}
              onMouseEnter={() => setCursor(i)}
              onClick={() => { onSelectCategory(cat.id); onChange(''); setOpen(false); }}
            >
              <span className={styles.catHash}>#</span>
              <span>Browse <strong>{cat.label}</strong></span>
            </button>
          ))}

          {/* Product matches */}
          {prodMatches.map((p, i) => {
            const idx = i + catMatches.length;
            const { low } = priceOf(p);
            return (
              <Link
                key={p.slug}
                id={`ssa-item-${idx}`}
                role="option"
                aria-selected={cursor === idx}
                to={`/product/${p.slug}`}
                className={`${styles.prodRow} ${cursor === idx ? styles.focused : ''}`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => setOpen(false)}
              >
                <span className={styles.thumb}>
                  {p.images?.[0]
                    ? <img src={p.images[0]} alt="" width="48" height="48" loading="eager" />
                    : <span className={styles.thumbFallback}>✦</span>
                  }
                </span>
                <span className={styles.prodMeta}>
                  <span className={styles.prodName}>{highlightMatch(p.name, q)}</span>
                  <span className={styles.prodCat}>{p.category}</span>
                </span>
                <span className={styles.prodPrice}>{rupee(low)}</span>
              </Link>
            );
          })}

          {/* View all */}
          {hasResults && (
            <button
              id={`ssa-item-${viewAllIdx}`}
              role="option"
              aria-selected={cursor === viewAllIdx}
              className={`${styles.viewAll} ${cursor === viewAllIdx ? styles.focused : ''}`}
              onMouseEnter={() => setCursor(viewAllIdx)}
              onClick={() => setOpen(false)}
            >
              View all results for &ldquo;{q}&rdquo; &rarr;
            </button>
          )}

          {/* Empty state */}
          {!hasResults && hasQuery && (
            <div className={styles.empty}>
              <p>No gifts found for &ldquo;{q}&rdquo;</p>
              <p className={styles.emptyHint}>Try &ldquo;birthday&rdquo;, &ldquo;frame&rdquo; or &ldquo;keychain&rdquo;</p>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

function SearchSvg() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
