import { useEffect, useRef } from 'react';
import styles from './FaqSearch.module.css';

/**
 * The search box and the category tabs.
 *
 * ── Why the filtering is done here and not on the server ───────────────────
 *
 * The whole FAQ is already in the page. Searching is a way of finding your
 * way around it, not a way of fetching something new - so it runs in the
 * browser, over the questions that are already there.
 *
 * The important consequence: every question is in the document whether or
 * not anybody types in the box, so the FAQPage schema describes content
 * that is really on the page. A search that fetched answers from elsewhere
 * would make the schema a claim about something that is not there.
 *
 * The component is fully controlled - the page owns the query and the
 * selected category, because the page is what renders the filtered list.
 */
export default function FaqSearch({
  categories,
  query,
  onQueryChange,
  activeCategory,
  onCategoryChange,
  resultCount,
  totalCount,
}) {
  const inputRef = useRef(null);

  // "/" focuses the search box, the way it works on most documentation
  // sites. It is a convenience, so it steps aside whenever the reader is
  // already typing something.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const clear = () => {
    onQueryChange('');
    inputRef.current?.focus();
  };

  return (
    <div className={styles.tools}>
      <div className={styles.searchRow}>
        <div className={styles.search}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            ref={inputRef}
            type="search"
            className={styles.searchInput}
            placeholder="Search a question..."
            aria-label="Search the frequently asked questions"
            aria-describedby="faq-search-status"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              // Escape clears the search, which is the fastest way out of a
              // search that is not finding anything.
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                clear();
              }
            }}
          />
          {query && (
            <button type="button" className={styles.clear} onClick={clear}>
              Clear
            </button>
          )}
        </div>
        <kbd className={styles.hint} aria-hidden="true">/</kbd>
      </div>

      <div className={styles.categories} role="group" aria-label="Question categories">
        <button
          type="button"
          className={`${styles.tab}${activeCategory === 'all' ? ' ' + styles.tabActive : ''}`}
          aria-pressed={activeCategory === 'all'}
          onClick={() => onCategoryChange('all')}
        >
          All
          <span className={styles.tabCount}>{totalCount}</span>
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`${styles.tab}${activeCategory === c.id ? ' ' + styles.tabActive : ''}`}
            aria-pressed={activeCategory === c.id}
            onClick={() => onCategoryChange(c.id)}
          >
            {c.label}
            <span className={styles.tabCount}>{c.count}</span>
          </button>
        ))}
      </div>

      {/* Announced to screen readers as the reader types, so the number of
          matches is not a purely visual thing. */}
      <p className={styles.status} id="faq-search-status" role="status" aria-live="polite">
        {query
          ? `${resultCount} question${resultCount === 1 ? '' : 's'} match "${query.trim()}"`
          : `${totalCount} questions in ${categories.length} categories`}
      </p>
    </div>
  );
}
