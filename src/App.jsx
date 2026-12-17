import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar/Navbar';
import AnnouncementBar from './components/AnnouncementBar/AnnouncementBar';
import Cart from './components/Cart/Cart';
import Footer from './components/Footer/Footer';
import Loader from './components/Loader/Loader';
import FloatingInstagram from './components/FloatingInstagram/FloatingInstagram';
import ChatWidget from './components/ChatWidget/ChatWidget';
import Seo from './components/Seo/Seo';
import { staticHeads } from './lib/seo';

// Every route is code-split so a visit to one page (e.g. Home) doesn't download
// the JS for every other page (Admin panel, all 9 games, Checkout, etc).
const Home = lazy(() => import('./pages/Home/Home'));
const Shop = lazy(() => import('./pages/Shop/Shop'));
const HamperBuilder = lazy(() => import('./pages/Hamper/HamperBuilder'));
const GiftFinder = lazy(() => import('./pages/GiftFinder/GiftFinder'));
const ProductDetail = lazy(() => import('./pages/ProductDetail/ProductDetail'));
const Checkout = lazy(() => import('./pages/Checkout/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess/OrderSuccess'));
const TrackOrder = lazy(() => import('./pages/TrackOrder/TrackOrder'));
const About = lazy(() => import('./pages/About/About'));
const Contact = lazy(() => import('./pages/Contact/Contact'));
const FAQ = lazy(() => import('./pages/FAQ/FAQ'));
const ShippingPage = lazy(() => import('./pages/Policy/PolicyPage').then(m => ({ default: m.ShippingPage })));
const ReturnsPage = lazy(() => import('./pages/Policy/PolicyPage').then(m => ({ default: m.ReturnsPage })));
const PrivacyPage = lazy(() => import('./pages/Policy/PolicyPage').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/Policy/PolicyPage').then(m => ({ default: m.TermsPage })));
const Game = lazy(() => import('./pages/Game/Game'));
const CategoryPage = lazy(() => import('./pages/Category/CategoryPage'));
const GiftsPage = lazy(() => import('./pages/Gifts/GiftsPage'));
const BlogIndex = lazy(() => import('./pages/Blog/BlogIndex'));
const BlogPost = lazy(() => import('./pages/Blog/BlogPost'));
const Wishlist = lazy(() => import('./pages/Wishlist/Wishlist'));
const Feedback = lazy(() => import('./pages/Feedback/Feedback'));
const Reviews = lazy(() => import('./pages/Reviews/Reviews'));
const LocalLanding = lazy(() => import('./pages/LocalLanding/LocalLanding'));
const Categories = lazy(() => import('./pages/Categories/Categories'));
const HowToOrder = lazy(() => import('./pages/HowToOrder/HowToOrder'));
// The custom cursor and the welcome popup are decoration, not content: they are
// loaded after the page has painted, so neither is in the critical path.
const Cursor = lazy(() => import('./components/Cursor/Cursor'));
const WelcomePopup = lazy(() => import('./components/WelcomePopup/WelcomePopup'));
const AdminLogin = lazy(() => import('./pages/Admin/AdminLogin'));
const AdminOrders = lazy(() => import('./pages/Admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('./pages/Admin/AdminOrderDetail'));
const AdminAnalytics = lazy(() => import('./pages/Admin/AdminAnalytics'));
const AdminProducts = lazy(() => import('./pages/Admin/AdminProducts'));
const AdminGallery = lazy(() => import('./pages/Admin/AdminGallery'));
const AdminLeads = lazy(() => import('./pages/Admin/AdminLeads'));
const AdminDelivery = lazy(() => import('./pages/Admin/AdminDelivery'));
const AdminFeedback = lazy(() => import('./pages/Admin/AdminFeedback'));
const AdminChat = lazy(() => import('./pages/Admin/AdminChat'));
const AdminEmailSettings = lazy(() => import('./pages/Admin/AdminEmailSettings'));
const AdminCustomization = lazy(() => import('./pages/Admin/AdminCustomization'));

function PageFallback() {
  return (
    // A full-height placeholder, not a short one: the footer sits below the
    // route, so a short fallback leaves the footer on screen while the page is
    // still arriving - and the footer then jumps down the page as the real
    // content lands in. A full-height fallback keeps it below the fold.
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 36, height: 36, border: '2px solid rgba(201,168,76,0.25)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'rotate 0.8s linear infinite' }} />
    </div>
  );
}

// The route change animation is plain CSS (`.page-enter` in index.css).
//
// It used to be framer-motion's AnimatePresence, and that cost more than it
// was worth: the framer-motion chunk was 43 KB and its first animation frame
// produced two long tasks of 366ms and 357ms - more blocking time than the
// whole rest of the page put together. A CSS animation costs nothing, is not
// on the main thread at all, and has no exit-wait: the next page appears
// immediately instead of after the old one fades out.

// Lenis takes over scroll with its own internal position, so a plain
// window.scrollTo(0,0) on route change gets overridden on the next Lenis
// frame and the new page renders still scrolled to the old offset.
let lenisInstance = null;

function resetScroll() {
  if (lenisInstance) lenisInstance.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    resetScroll();
    // Lazy-loaded route chunks (Suspense) can finish loading and change the
    // page height a moment after this effect runs, which re-triggers Lenis's
    // scroll clamping - re-assert once more on the next frame to be safe.
    const raf = requestAnimationFrame(resetScroll);
    return () => cancelAnimationFrame(raf);
  }, [pathname]);
  return null;
}

function ReferralCapture() {
  const location = useLocation();
  useEffect(() => {
    const ref = new URLSearchParams(location.search).get('ref');
    if (ref) localStorage.setItem('subwikha_referral', ref);
  }, [location]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <main id="main" key={location.pathname} className="page-enter">
      <Suspense fallback={<PageFallback />}>
        <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/how-to-order" element={<HowToOrder />} />
            <Route path="/hamper" element={<HamperBuilder />} />
            <Route path="/gift-finder" element={<GiftFinder />} />
            <Route path="/product/:slug" element={<ProductDetail />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/gifts/:slug" element={<GiftsPage />} />
            <Route path="/blog" element={<BlogIndex />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-success" element={<OrderSuccess />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/shipping" element={<ShippingPage />} />
            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/game" element={<Game />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/gift-shops-in-coimbatore" element={<LocalLanding />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
      </Suspense>
    </main>
  );
}

function AdminRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/orders/:orderId" element={<AdminOrderDetail />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/admin/products"  element={<AdminProducts />} />
        <Route path="/admin/gallery"   element={<AdminGallery />} />
        <Route path="/admin/leads"     element={<AdminLeads />} />
        <Route path="/admin/delivery"  element={<AdminDelivery />} />
        <Route path="/admin/feedback"  element={<AdminFeedback />} />
            <Route path="/admin/chat"      element={<AdminChat />} />
        <Route path="/admin/settings"       element={<AdminEmailSettings />} />
        <Route path="/admin/customization"  element={<AdminCustomization />} />
      </Routes>
    </Suspense>
  );
}

function AppContent() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  if (isAdmin) return <AdminRoutes />;

  return (
    <>
      <ScrollToTop />
      <ReferralCapture />
      {/* The customer-facing shop is warm and light; the admin panel keeps the
          original dark theme. The .storefront scope in index.css carries the
          new palette and re-points the old token names at it. */}
      <div className="storefront">
        <Suspense fallback={null}><Cursor /></Suspense>
        <AnnouncementBar />
        <Navbar />
        <Cart />
        <AnimatedRoutes />
        <Footer />
        <FloatingInstagram />
        <ChatWidget />
        <Suspense fallback={null}><WelcomePopup /></Suspense>
      </div>
    </>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Prevent the browser's own scroll-position memory from fighting with
    // Lenis/ScrollToTop on SPA navigation.
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

    // Lenis (the smooth-scroll library) is about 10 KB and used to sit in
    // the initial bundle, so it was downloaded and parsed before React could
    // paint anything. It is loaded a moment later instead: the page scrolls
    // natively until it arrives and the difference is invisible.
    let cancelled = false;
    let lenis = null;

    const start = async () => {
      const { default: Lenis } = await import('lenis');
      if (cancelled) return;
      lenis = new Lenis({
        duration: 1.2,
        easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });
      lenisInstance = lenis;
      window.__lenis = lenis;

      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    };

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback
      : (fn) => setTimeout(fn, 400);
    idle(start);

    return () => {
      cancelled = true;
      lenisInstance = null;
      lenis?.destroy();
    };  }, []);

  return (
    <>
      {!loaded && <Loader onDone={() => setLoaded(true)} />}
      <BrowserRouter>
        <CartProvider>
          <AppContent />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--black-card)',
                color: 'var(--white)',
                border: '1px solid rgba(201,168,76,0.3)',
                borderRadius: '8px',
                padding: '12px 16px',
                fontSize: '0.85rem',
                boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
              },
              success: {
                iconTheme: { primary: '#4ade80', secondary: '#111' },
                style: { border: '1px solid rgba(74,222,128,0.35)' },
              },
              error: {
                iconTheme: { primary: '#f87171', secondary: '#111' },
                style: { border: '1px solid rgba(248,113,113,0.35)' },
              },
            }}
          />
        </CartProvider>
      </BrowserRouter>
    </>
  );
}

function NotFound() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', minHeight: '100vh', gap: 24, textAlign: 'center', padding: '100px 20px'
    }}>
      <Seo head={staticHeads.notFound()} />
      <span aria-hidden="true" style={{ fontFamily: 'var(--font-serif)', fontSize: '8rem', color: 'var(--gold)', opacity: 0.15 }}>404</span>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem' }}>Page Not Found</h1>
      <a href="/" className="btn-gold">Go Home</a>
    </div>
  );
}
