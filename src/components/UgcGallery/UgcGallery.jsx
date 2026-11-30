import { useEffect, useState } from 'react';
import { loadDb, loadFirestore } from '../../lib/firestoreClient';

export default function UgcGallery() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    // The gallery is a section near the bottom of the page, and the Firestore
    // SDK is 194 KB. Loading it the moment the page opened put that download
    // in the middle of the LCP window, so it waits until the page has painted
    // and settled.
    let timer = null;
    const start = async () => {
      try {
        // The Firestore SDK is fetched here, not up front.
        const { collection, query, where, getDocs } = await loadFirestore();
        const db = await loadDb();
        // Must filter with where() here, not just client-side - Firestore rejects an
        // unconstrained list query outright (not a per-document filter) unless the query's
        // own shape provably satisfies the rule (firestore.rules: gallery reads require
        // approved == true for non-admins). An anonymous getDocs(collection(db,'gallery'))
        // with no where() can't be proven compliant and gets denied entirely.
        const snap = await getDocs(query(collection(db, 'gallery'), where('approved', '==', true)));
        if (cancelled) return;
        setItems(snap.docs.map(d => d.data()));
      } catch {
        // No gallery without Firestore - the section simply stays hidden.
      }
    };
    // Two and a half seconds after the page has finished loading: long enough
    // for the hero to be on screen and painted.
    if (document.readyState === 'complete') timer = setTimeout(start, 2500);
    else window.addEventListener('load', () => { timer = setTimeout(start, 2500); }, { once: true });
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, []);

  if (items.length === 0) return null;

  return (
    <section style={{ padding: '60px 24px', textAlign: 'center' }}>
      <span className="section-label">From Our Customers</span>
      <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', margin: '8px 0 32px' }}>Real Gifts, Real Smiles</h2>
      <div
        style={{
          display: 'flex', gap: 16, overflowX: 'auto', padding: '4px 4px 12px',
          maxWidth: 1100, margin: '0 auto', scrollSnapType: 'x mandatory',
        }}
      >
        {items.map((item, i) => (
          <div
            key={i}
            style={{
              flex: '0 0 220px', scrollSnapAlign: 'start', background: 'var(--black-card)',
              border: '1px solid rgba(201,168,76,0.15)', borderRadius: 8, overflow: 'hidden', textAlign: 'left',
            }}
          >
            <img src={item.imageUrl} alt={item.caption || 'Customer gift'} style={{ width: '100%', height: 220, objectFit: 'cover' }} />
            <div style={{ padding: '10px 14px' }}>
              {item.caption && <p style={{ fontSize: '0.82rem', margin: 0, color: 'var(--white)' }}>{item.caption}</p>}
              {item.customerName && <p style={{ fontSize: '0.72rem', margin: '4px 0 0', color: 'var(--gold)' }}>- {item.customerName}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
