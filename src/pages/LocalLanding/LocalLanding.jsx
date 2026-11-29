import { Link } from 'react-router-dom';
import Seo from '../../components/Seo/Seo';
import { localLandingHead } from '../../lib/seo';
import { localLanding, localLandingProducts } from '../../data/localSeo';
import { SITE, priceText } from '../../data/site';
import { products } from '../../data/products';
import styles from './LocalLanding.module.css';

const bySlugName = (slug) => products.find((p) => p.slug === slug)?.name || slug;

/**
 * The local landing page — /gift-shops-in-coimbatore
 *
 * The same content as the prerendered page (src/seo/pages.jsx), rendered by
 * React so the route works when a visitor navigates to it from inside the
 * site. Both read from src/data/localSeo.js, so there is one source of truth.
 */
export default function LocalLanding() {
  const picks = localLandingProducts();

  return (
    <div className={`page-container ${styles.page}`}>
      <Seo head={localLandingHead({ ...localLanding, products: picks })} />

      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link to="/">Home</Link> <span aria-hidden="true">›</span> <span>Gift Shops in {SITE.city}</span>
      </nav>

      <header className={styles.header}>
        <span className="section-label">{SITE.city}, {SITE.region}</span>
        <h1 className={styles.title}>{localLanding.h1}</h1>
        <div className={styles.answer}>{localLanding.answer}</div>
      </header>

      <section className={styles.block}>
        {localLanding.intro.map((t) => <p key={t.slice(0, 24)} className={styles.para}>{t}</p>)}
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Gift categories we make in {SITE.city}</h2>
        <div className={styles.families}>
          {localLanding.families.map((f) => (
            <div key={f.href} className={styles.family}>
              <h3 className={styles.h3}><Link to={f.href}>{f.name}</Link></h3>
              <p className={styles.para}>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Our most-loved handmade gifts</h2>
        <div className={styles.picks}>
          {localLanding.featured.map((f) => {
            const p = picks.find((x) => x.slug === f.slug);
            if (!p) return null;
            return (
              <article key={f.slug} className={styles.pick}>
                <Link to={`/product/${f.slug}`} className={styles.pickLink}>
                  {p.images?.[0] && (
                    <img src={p.images[0]} alt={p.name} width="400" height="400" loading="lazy" />
                  )}
                  <h3 className={styles.h3}>{bySlugName(f.slug)}</h3>
                  <span className={styles.price}>{priceText(p)}</span>
                </Link>
                <p className={styles.para}>{f.why}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>What you can personalize</h2>
        {localLanding.customization.map((c) => (
          <div key={c.h} className={styles.step}>
            <h3 className={styles.h3}>{c.h}</h3>
            <p className={styles.para}>{c.text}</p>
          </div>
        ))}
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>How ordering works</h2>
        <ol className={styles.steps}>
          {localLanding.ordering.map((s) => (
            <li key={s.h} className={styles.step}>
              <h3 className={styles.h3}>{s.h}</h3>
              <p className={styles.para}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Delivery charges and collection</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">Where</th><th scope="col">Delivery charge</th></tr>
            </thead>
            <tbody>
              {localLanding.delivery.charges.map((c) => (
                <tr key={c.area}><th scope="row">{c.area}</th><td>{c.charge}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.para}>{localLanding.delivery.pickupAreas}</p>
        <p className={styles.para}>{localLanding.delivery.note}</p>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Frequently asked questions about our {SITE.city} gift shop</h2>
        <div className={styles.faqs}>
          {localLanding.faqs.map((f) => (
            <div key={f.q} className={styles.faq}>
              <h3 className={styles.h3}>{f.q}</h3>
              <p className={styles.para}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.cta}>
        <h2 className={styles.h2}>Ready to order a handmade gift in {SITE.city}?</h2>
        <p className={styles.para}>
          Everything is made to order — choose your gift, add your photo or message, and we will
          make it just for them.
        </p>
        <div className={styles.ctaBtns}>
          <Link to="/shop" className="btn-gold">Shop all gifts</Link>
          <Link to="/gift-finder" className="btn-outline">Gift finder quiz</Link>
        </div>
      </section>
    </div>
  );
}
