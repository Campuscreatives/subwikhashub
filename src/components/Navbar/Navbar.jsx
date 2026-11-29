import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate, useMatch } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../hooks/useWishlist';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  // The logo images live in public/ and are cut from the master logo by
  // scripts/make-brand-assets.mjs. These flags flip off the moment one of
  // them fails to load, so the header never shows a broken image.
  const [markOk, setMarkOk] = useState(true);
  const [nameOk, setNameOk] = useState(true);
  const { ids: wishlistIds } = useWishlist();
  const wishlistCount = wishlistIds.length;
  const { count, dispatch } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setQuery('');
  }, [location]);

  // The welcome popup (WelcomePopup.jsx) is a separate sibling component with no
  // shared state — it was found visually stacking on top of an already-open mobile
  // menu, and its full-screen backdrop could intercept the very click meant to open
  // the hamburger button in the first place. This event lets it defer/dismiss itself
  // whenever the mobile menu is open, without wiring up a new global context just for
  // this one coordination.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('subwikha:mobilemenu', { detail: { open: menuOpen } }));
  }, [menuOpen]);

  // Escape closes the mobile menu (it previously only closed via re-clicking the burger).
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery('');
    }
  };

  // The main navigation, in the order a first-time visitor needs them. The
  // old header had seven items and every one of them led somewhere people
  // actually went, so all of them are still here — the new pages have been
  // slotted in rather than swapped for old ones.
  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/shop', label: 'Shop' },
    { to: '/categories', label: 'Categories' },
    { to: '/how-to-order', label: 'How to Order' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
    { to: '/hamper', label: 'Build a Hamper' },
    { to: '/game', label: '✦ Play & Win', highlight: true },
  ];

  // Secondary destinations, shown in the mobile menu under a divider.
  const extraLinks = [
    { to: '/gift-finder', label: 'Gift Finder' },
    { to: '/track-order', label: 'Track Order' },
    { to: '/reviews', label: 'Customer Reviews' },
    { to: '/blog', label: 'Gift Guides' },
  ];

  return (
    <header>
    <nav aria-label="Main" className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.inner}>
        {/* Logo — the actual artwork from public/logo.png, cut into the mark
            and the wordmark by scripts/make-brand-assets.mjs. Nothing is
            redrawn and nothing is cropped: the two pieces are shown at their
            own natural proportions, so the name stays crisp instead of
            shrinking into a smudge.
            If a piece is missing (the assets have not been generated yet) the
            written name is used instead of a broken image. */}
        <Link to="/" className={styles.logo} aria-label="Subwikha's Hub — home">
          {markOk && (
            <span className={styles.logoMark}>
              <img
                src="/logo-mark.webp"
                alt=""
                width="52"
                height="52"
                onError={() => setMarkOk(false)}
              />
            </span>
          )}
          <span className={styles.logoText}>
            {nameOk ? (
              <img
                className={styles.logoNameImg}
                src="/logo-name.webp"
                alt="Subwikha's Hub"
                onError={() => setNameOk(false)}
              />
            ) : (
              <span className={styles.logoName}>Subwikha&apos;s Hub</span>
            )}
            {!nameOk && (
              <span className={styles.logoTag}>Where Memories Become Gifts</span>
            )}
          </span>
        </Link>

        {/* Desktop Links */}
        <ul className={styles.links}>
          {navLinks.map(({ to, label, highlight }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `${styles.link} ${highlight ? styles.linkHighlight : ''} ${isActive ? styles.active : ''}`
                }
                end={to === '/'}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className={styles.actions}>
          {/* Track an order — a utility, so it sits with the icons rather
              than in the main list. */}
          <NavLink to="/track-order" className={styles.utilLink}>Track Order</NavLink>

          {/* Search */}
          <div className={`${styles.searchWrap} ${searchOpen ? styles.searchOpen : ''}`}>
            <form onSubmit={handleSearch} className={styles.searchForm}>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search gifts..."
                className={styles.searchInput}
              />
              <button type="submit" className={styles.searchSubmit} aria-label="Search">
                <SearchIcon />
              </button>
            </form>
            <button
              className={styles.searchToggle}
              onClick={() => setSearchOpen(v => !v)}
              aria-label="Toggle search"
            >
              {searchOpen ? <CloseIcon /> : <SearchIcon />}
            </button>
          </div>

          {/* Wishlist */}
          <Link to="/wishlist" className={styles.iconNavBtn} aria-label="Wishlist">
            <HeartIcon />
            {wishlistCount > 0 && <span className={styles.badge}>{wishlistCount}</span>}
          </Link>

          {/* Cart */}
          <button
            className={styles.cartBtn}
            data-cart-icon
            onClick={() => dispatch({ type: 'TOGGLE_CART' })}
            aria-label="Open cart"
          >
            <CartIcon />
            {count > 0 && <span className={styles.badge}>{count}</span>}
          </button>

          {/* Burger */}
          <button
            className={`${styles.burger} ${menuOpen ? styles.open : ''}`}
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Toggle menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className={`${styles.mobileSearch} ${menuOpen ? styles.mobileSearchVisible : ''}`}>
        <form onSubmit={handleSearch} className={styles.mobileSearchForm}>
          <SearchIcon />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search gifts, keychains, frames..."
            className={styles.mobileSearchInput}
          />
          {query && <button type="submit" className={styles.mobileSearchBtn}>Go</button>}
        </form>
      </div>

      {/* Mobile Menu */}
      <div className={`${styles.mobileMenu} ${menuOpen ? styles.mobileOpen : ''}`}>
        {navLinks.map(({ to, label, highlight }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.mobileLink} ${highlight ? styles.mobileLinkHighlight : ''} ${isActive ? styles.active : ''}`
            }
            end={to === '/'}
          >
            {label}
          </NavLink>
        ))}
        <div className={styles.mobileDivider} />
        {extraLinks.map(({ to, label, highlight }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.mobileLink} ${highlight ? styles.mobileLinkHighlight : ''} ${isActive ? styles.active : ''}`
            }
          >
            {label}
          </NavLink>
        ))}
        <div className={styles.mobileDivider} />
        <div className={styles.mobileUsp}>
          <span>🎁 Delivery charged by PIN code</span>
          <span>✦ Made to order</span>
          <span>◆ Wrapped with a card</span>
        </div>
      </div>
    </nav>
    </header>
  );
}

function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}
