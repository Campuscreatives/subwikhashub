/**
 * Admin — Product Mockup Configuration
 *
 * For each personalizable product the admin can:
 *  1. Upload a blank mockup PNG (the frame/charm border with NO photo inside;
 *     the photo area should be transparent so the customer's image shows through).
 *  2. Set the printable area (x, y, w, h) using sliders — expressed as fractions
 *     (0.0–1.0) of the mockup image dimensions.
 *  3. Choose the photo area shape (circle or rectangle).
 *  4. Toggle the overlay on/off (falls back to the CSS preview when off).
 *
 * Saved to Firestore collection `productCustomizations`, doc id = product slug.
 */
import { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { uploadToCloudinary } from '../../lib/cloudinary';
import {
  loadAllCustomizationConfigs,
  saveCustomizationConfig,
} from '../../lib/productCustomization';
import { PERSONALIZATION_PRESETS } from '../../lib/personalization';
import toast from 'react-hot-toast';
import styles from './AdminCustomization.module.css';

const PERSONALIZABLE_SLUGS = Object.keys(PERSONALIZATION_PRESETS);

const DEFAULT_AREA = { x: 0.2, y: 0.2, w: 0.6, h: 0.6 };
const DEFAULT_CFG = {
  mockupSrc: '',
  printableArea: { ...DEFAULT_AREA },
  shape: 'rectangle',
  enabled: false,
};

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export default function AdminCustomization() {
  const { authed, checking } = useAdminAuth();
  const [allConfigs, setAllConfigs] = useState({});
  const [selected, setSelected] = useState(PERSONALIZABLE_SLUGS[0] || '');
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef(null);

  // Load all existing configs once on mount
  useEffect(() => {
    if (!authed) return;
    loadAllCustomizationConfigs()
      .then(all => {
        setAllConfigs(all);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [authed]);

  // Switch form to the selected product's saved config
  useEffect(() => {
    if (!loaded) return;
    const saved = allConfigs[selected];
    setCfg(saved ? {
      mockupSrc: saved.mockupSrc || '',
      printableArea: saved.printableArea || { ...DEFAULT_AREA },
      shape: saved.shape || 'rectangle',
      enabled: !!saved.enabled,
    } : { ...DEFAULT_CFG, printableArea: { ...DEFAULT_AREA } });
  }, [selected, loaded, allConfigs]);

  const setArea = (key, raw) => {
    const v = clamp(parseFloat(raw) || 0, 0, 1);
    setCfg(c => ({ ...c, printableArea: { ...c.printableArea, [key]: v } }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file, `mockups/${selected}`);
      setCfg(c => ({ ...c, mockupSrc: url }));
      toast.success('Mockup image uploaded');
    } catch {
      toast.error('Upload failed — please try again');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (cfg.enabled && !cfg.mockupSrc) {
      toast.error('Upload a mockup image before enabling the overlay');
      return;
    }
    setSaving(true);
    try {
      await saveCustomizationConfig(selected, cfg);
      setAllConfigs(prev => ({ ...prev, [selected]: { ...cfg, slug: selected } }));
      toast.success('Configuration saved');
    } catch {
      toast.error('Could not save — check Firestore rules');
    } finally {
      setSaving(false);
    }
  };

  if (checking) return <div className={styles.page}><p className={styles.checking}>Checking admin access…</p></div>;
  if (!authed) return <div className={styles.page}><p className={styles.checking}>Not authorised.</p></div>;

  const pa = cfg.printableArea;
  const presetInfo = PERSONALIZATION_PRESETS[selected] || {};

  return (
    <div className={styles.page}>
      {/* ── Header ── */}
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>Product Mockup Configuration</h1>
          <p className={styles.subtitle}>
            Upload a blank mockup PNG (frame/charm with no photo inside) and mark the printable area.
            The studio uses this to show a live overlay preview on the product page.
          </p>
        </div>
        <NavLink to="/admin/orders" className={styles.backLink}>← Orders</NavLink>
      </header>

      {/* ── Layout ── */}
      <div className={styles.layout}>

        {/* ── Product selector ── */}
        <aside className={styles.sidebar}>
          <h3 className={styles.sidebarTitle}>Products</h3>
          {PERSONALIZABLE_SLUGS.map(slug => {
            const p = PERSONALIZATION_PRESETS[slug];
            const hasCfg = !!allConfigs[slug]?.mockupSrc;
            const isEnabled = !!allConfigs[slug]?.enabled;
            return (
              <button
                key={slug}
                className={`${styles.productBtn} ${selected === slug ? styles.productBtnActive : ''}`}
                onClick={() => setSelected(slug)}
              >
                <span className={styles.productBtnName}>{p?.title?.replace(/^Personalize - /, '') || slug}</span>
                <span className={`${styles.productBtnBadge} ${hasCfg && isEnabled ? styles.badgeOn : hasCfg ? styles.badgeHas : styles.badgeNone}`}>
                  {hasCfg && isEnabled ? '✓ Live' : hasCfg ? 'Draft' : 'No mockup'}
                </span>
              </button>
            );
          })}
        </aside>

        {/* ── Config form ── */}
        <div className={styles.formCol}>

          {/* Info box */}
          <div className={styles.infoBox}>
            <strong>{presetInfo.title || selected}</strong>
            <p>{presetInfo.subtitle}</p>
          </div>

          {/* Step 1: Mockup image */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Step 1 — Mockup Image</h2>
            <p className={styles.sectionHint}>
              Upload a PNG of the product <strong>without any photo inside</strong>.
              The photo area must be <strong>transparent</strong> in the PNG so the customer's
              uploaded photo shows through underneath. JPEG files cannot have transparency.
            </p>

            <div className={styles.mockupRow}>
              {cfg.mockupSrc ? (
                <div className={styles.mockupThumbWrap}>
                  <img src={cfg.mockupSrc} alt="Mockup" className={styles.mockupThumb} />
                  <button className={styles.replaceBtn} onClick={() => fileRef.current?.click()}>
                    Replace
                  </button>
                </div>
              ) : (
                <button
                  className={styles.uploadBtn}
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading…' : '↑ Upload mockup PNG'}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
            </div>

            {cfg.mockupSrc && (
              <p className={styles.tip}>
                ✓ Mockup uploaded. Set the printable area in Step 2, then enable the overlay in Step 3.
              </p>
            )}
          </section>

          {/* Step 2: Printable area */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Step 2 — Printable Area</h2>
            <p className={styles.sectionHint}>
              Set where the customer's photo appears on the mockup. All values are percentages
              of the mockup image width / height (0 = left/top edge, 100 = right/bottom edge).
            </p>

            <div className={styles.sliders}>
              {[
                { key: 'x', label: 'Left edge (X)', desc: '% from left' },
                { key: 'y', label: 'Top edge (Y)', desc: '% from top' },
                { key: 'w', label: 'Width', desc: '% of image width' },
                { key: 'h', label: 'Height', desc: '% of image height' },
              ].map(({ key, label, desc }) => (
                <div key={key} className={styles.sliderRow}>
                  <label className={styles.sliderLabel}>
                    {label}
                    <span className={styles.sliderDesc}>{desc}</span>
                  </label>
                  <div className={styles.sliderControl}>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={pa[key]}
                      onChange={e => setArea(key, e.target.value)}
                      className={styles.slider}
                    />
                    <span className={styles.sliderValue}>{Math.round(pa[key] * 100)}%</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(pa[key] * 100)}
                      onChange={e => setArea(key, parseFloat(e.target.value) / 100)}
                      className={styles.sliderNum}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.shapeRow}>
              <label className={styles.sliderLabel}>Photo area shape</label>
              <div className={styles.shapeBtns}>
                {[['rectangle', '▭ Rectangle'], ['circle', '◯ Circle']].map(([v, l]) => (
                  <button
                    key={v}
                    className={`${styles.shapeBtn} ${cfg.shape === v ? styles.shapeBtnActive : ''}`}
                    onClick={() => setCfg(c => ({ ...c, shape: v }))}
                  >{l}</button>
                ))}
              </div>
            </div>
          </section>

          {/* Step 3: Enable / save */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Step 3 — Enable Overlay</h2>
            <p className={styles.sectionHint}>
              Turn this on once you are happy with the mockup and the printable area.
              When off, the product page shows the standard CSS preview instead.
            </p>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={cfg.enabled}
                onChange={e => setCfg(c => ({ ...c, enabled: e.target.checked }))}
              />
              <span className={styles.toggleTrack} />
              <span className={styles.toggleLabel}>
                {cfg.enabled ? 'Overlay enabled — customers see the mockup' : 'Overlay disabled — using CSS preview'}
              </span>
            </label>

            <button
              className={styles.saveBtn}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving…' : '💾 Save configuration'}
            </button>
          </section>
        </div>

        {/* ── Live preview ── */}
        <aside className={styles.previewCol}>
          <h3 className={styles.sidebarTitle}>Preview</h3>
          <p className={styles.previewHint}>
            {cfg.mockupSrc
              ? 'Blue area = photo zone. Your mockup image is on top.'
              : 'Upload a mockup to see the overlay preview.'}
          </p>
          <MockupPreview cfg={cfg} />

          <div className={styles.previewLegend}>
            <span className={styles.legendPhoto} /> Customer photo area
          </div>
          <div className={styles.previewCoords}>
            x: {Math.round(pa.x * 100)}% · y: {Math.round(pa.y * 100)}% ·
            w: {Math.round(pa.w * 100)}% · h: {Math.round(pa.h * 100)}% ·
            shape: {cfg.shape}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Miniature overlay preview — mockup image on top of a coloured photo zone. */
function MockupPreview({ cfg }) {
  const pa = cfg.printableArea;
  return (
    <div className={styles.previewBox}>
      {/* Photo zone indicator */}
      <div
        className={styles.previewZone}
        style={{
          left: `${pa.x * 100}%`,
          top: `${pa.y * 100}%`,
          width: `${pa.w * 100}%`,
          height: `${pa.h * 100}%`,
          borderRadius: cfg.shape === 'circle' ? '50%' : '4px',
        }}
      />
      {/* Mockup image on top */}
      {cfg.mockupSrc && (
        <img
          src={cfg.mockupSrc}
          alt="Mockup overlay"
          className={styles.previewMockup}
        />
      )}
    </div>
  );
}
