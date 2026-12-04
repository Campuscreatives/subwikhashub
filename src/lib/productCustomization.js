/**
 * Product customization configuration — per-product mockup images and
 * printable-area coordinates stored in Firestore.
 *
 * Collection: `productCustomizations`
 * Document ID: product slug (e.g. "resin-photo-keychain")
 *
 * Schema:
 *   slug         string    — mirrors the doc id
 *   mockupSrc    string    — Cloudinary URL of the blank mockup PNG
 *                            (must have transparency where the photo area is)
 *   printableArea object  — normalized coordinates (0.0–1.0) of the photo area
 *     x          number    — left edge, fraction of image width
 *     y          number    — top edge, fraction of image height
 *     w          number    — width, fraction of image width
 *     h          number    — height, fraction of image height
 *   shape        string    — "circle" | "rectangle"
 *   enabled      bool      — false to fall back to CSS preview
 *   updatedAt    Timestamp
 */
import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const COLLECTION = 'productCustomizations';

/** React hook — loads the config for one product slug. */
export function useProductCustomizationConfig(slug) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) { setLoading(false); return; }
    let cancelled = false;
    getDoc(doc(db, COLLECTION, slug))
      .then(snap => {
        if (!cancelled && snap.exists()) setConfig(snap.data());
      })
      .catch(() => {/* no config → CSS fallback */})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  return { config, loading };
}

/** Load all saved configs at once (for the admin page). */
export async function loadAllCustomizationConfigs() {
  const snap = await getDocs(collection(db, COLLECTION));
  const out = {};
  snap.forEach(d => { out[d.id] = d.data(); });
  return out;
}

/** Persist a config. */
export async function saveCustomizationConfig(slug, data) {
  await setDoc(doc(db, COLLECTION, slug), {
    ...data,
    slug,
    updatedAt: serverTimestamp(),
  });
}

/** True when the config is complete enough to show the overlay preview. */
export function isConfigReady(config) {
  if (!config || !config.enabled) return false;
  const pa = config.printableArea;
  if (!config.mockupSrc || !pa) return false;
  return (
    typeof pa.x === 'number' && typeof pa.y === 'number' &&
    typeof pa.w === 'number' && typeof pa.h === 'number' &&
    pa.w > 0 && pa.h > 0
  );
}
