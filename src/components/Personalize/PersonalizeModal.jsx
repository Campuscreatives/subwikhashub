import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { uploadToCloudinary, prepareImageForUpload } from '../../lib/cloudinary';
import {
  MAX_PHOTO_BYTES,
  isSupportedPhoto,
  personalizationHash,
  slotAspect,
} from '../../lib/personalization';
import { useProductCustomizationConfig, isConfigReady } from '../../lib/productCustomization';
import PhotoCropper from './PhotoCropper';
import styles from './PersonalizeModal.module.css';

let photoCounter = 0;
const nextPhotoId = () => `p${Date.now().toString(36)}${(photoCounter += 1)}`;

/**
 * The personalization studio.
 *
 * It is rendered only while it is open (the product page lazy-loads it), so it
 * costs the ordinary shopper nothing until they actually want to personalize a
 * gift.
 *
 * Photos are shown in the preview the instant they are picked (a local object
 * URL), and the upload to Cloudinary happens in the background - the customer
 * never waits on the network to see their own photo.
 */
export default function PersonalizeModal({ product, preset, onClose, onConfirm }) {
  const [photos, setPhotos] = useState([]);
  const [fields, setFields] = useState({});
  const [editing, setEditing] = useState(null);   // the photo being cropped
  const [step, setStep] = useState('photos');
  const fileInputs = useRef({});
  const scrollRef = useRef(null);

  // Load the admin-configured mockup overlay for this product (if any).
  const { config: mockupConfig } = useProductCustomizationConfig(product?.slug);

  // Escape closes, and the page behind must not scroll while the studio is up.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(null);
        else onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [editing, onClose]);

  const photosFor = useCallback(
    (slotId) => photos.filter(p => p.slotId === slotId),
    [photos]
  );

  /** Picks up the files for a slot, shows them instantly, uploads in the background. */
  const handleFiles = async (slot, fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const allowed = files.filter(f => isSupportedPhoto(f)).slice(0, slot.max);
    const rejected = files.filter(f => !isSupportedPhoto(f));
    if (rejected.length) toast.error('Only image files can be used here');

    const room = Math.max(0, slot.max - photosFor(slot.id).length);
    if (!room) {
      toast.error(`This frame takes ${slot.max} photo${slot.max === 1 ? '' : 's'} for that area`);
      return;
    }
    const chosen = allowed.slice(0, room);

    const added = chosen.map(file => ({
      id: nextPhotoId(),
      slotId: slot.id,
      slotLabel: slot.label,
      name: file.name,
      localUrl: URL.createObjectURL(file),
      url: '',
      status: 'uploading',
      natural: null,
      transform: { x: 0, y: 0, scale: 1 },
    }));
    setPhotos(prev => [...prev, ...added]);

    // Remember the photo's own size - the preview needs it to draw the crop
    // exactly as the cropper showed it.
    added.forEach(photo => {
      const img = new Image();
      img.onload = () => {
        setPhotos(prev => prev.map(p => (
          p.id === photo.id ? { ...p, natural: { w: img.naturalWidth, h: img.naturalHeight } } : p
        )));
      };
      img.src = photo.localUrl;
    });

    // Upload each photo in the background - the preview already shows it.
    added.forEach((photo, index) => {
      const file = chosen[index];
      (async () => {
        try {
          if (file.size > MAX_PHOTO_BYTES) {
            throw new Error(`${file.name} is over 15 MB`);
          }
          const prepared = await prepareImageForUpload(file);
          const url = await uploadToCloudinary(prepared, `personalize/${product.slug}`);
          setPhotos(prev => prev.map(p => (p.id === photo.id ? { ...p, url, status: 'ready' } : p)));
        } catch (err) {
          console.error(err);
          setPhotos(prev => prev.map(p => (p.id === photo.id ? { ...p, status: 'error' } : p)));
          toast.error(err.message || 'That photo could not be uploaded');
        }
      })();
    });
  };

  const removePhoto = (id) => {
    setPhotos(prev => {
      const target = prev.find(p => p.id === id);
      if (target?.localUrl) URL.revokeObjectURL(target.localUrl);
      return prev.filter(p => p.id !== id);
    });
  };

  // The latest photos, kept in a ref so the unmount cleanup can release the
  // local preview URLs - a customer who tries three photos shouldn't leave
  // three decoded images behind.
  const photosRef = useRef(photos);
  photosRef.current = photos;

  // Release the local preview URLs when the studio closes - a customer who
  // tries three photos shouldn't leave three decoded images behind.
  useEffect(() => () => {
    photosRef.current.forEach(p => {
      if (p.localUrl) URL.revokeObjectURL(p.localUrl);
    });
  }, []);

  const applyCrop = (transform) => {
    setPhotos(prev => prev.map(p => (p.id === editing.id ? { ...p, transform } : p)));
    setEditing(null);
  };

  const pendingUploads = photos.filter(p => p.status === 'uploading').length;
  const failedUploads = photos.filter(p => p.status === 'error').length;

  const missing = useMemo(
    () => (preset.slots || []).filter(slot => slot.required && photosFor(slot.id).length === 0),
    [preset, photosFor]
  );

  const canConfirm = missing.length === 0 && pendingUploads === 0 && failedUploads === 0;

  const confirm = () => {
    if (missing.length) {
      toast.error(`Please add a photo for ${missing[0].label}`);
      return;
    }
    if (pendingUploads) {
      toast.error('Wait a moment - your photos are still uploading.');
      return;
    }
    if (failedUploads) {
      toast.error('One of your photos failed to upload. Please replace it.');
      return;
    }
    onConfirm({
      photos: photos.map(p => ({
        url: p.url,
        slot: p.slotId,
        slotLabel: p.slotLabel,
        name: p.name,
        transform: p.transform,
      })),
      fields,
      hash: personalizationHash({ photos, fields }),
    });
  };

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={preset.title}>
      <div className={styles.modal}>
        <header className={styles.head}>
          <div>
            <h2 className={styles.title}>{preset.title}</h2>
            <p className={styles.subtitle}>{preset.subtitle}</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className={styles.body} ref={scrollRef}>
          {/* ── Live preview ── */}
          <aside className={styles.previewCol}>
            <div className={styles.previewFrame} data-frame={preset.frame}>
              {/* Admin-configured mockup overlay: real product image with transparent photo area */}
              {isConfigReady(mockupConfig) ? (
                <MockupOverlayPreview
                  config={mockupConfig}
                  photos={photosFor(preset.slots[0]?.id)}
                />
              ) : (preset.frame === 'keychain' || preset.frame === 'coaster') ? (
                /* Keychain / coaster: circular charm mockup (CSS fallback) */
                <div className={styles.charmMockup}>
                  {preset.frame === 'keychain' && <div className={styles.charmRing} />}
                  <div className={styles.charmCircle}>
                    {preset.slots.map(slot => (
                      <SlotPreview key={slot.id} slot={slot} photos={photosFor(slot.id)} isInsideCharm />
                    ))}
                  </div>
                  {preset.frame === 'coaster' && fields.engraveText && (
                    <p className={styles.charmEngraving}>{fields.engraveText}</p>
                  )}
                  {preset.frame === 'keychain' && fields.note && (
                    <p className={styles.charmNote}>{fields.note}</p>
                  )}
                </div>
              ) : (
                <>
                  <div className={styles.previewInner}>
                    {preset.slots.map(slot => (
                      <SlotPreview key={slot.id} slot={slot} photos={photosFor(slot.id)} />
                    ))}
                  </div>
                  {(fields.title || fields.date) && (
                    <p className={styles.previewTitle}>{[fields.title, fields.date].filter(Boolean).join(' · ')}</p>
                  )}
                  {fields.message && <p className={styles.previewMessage}>{fields.message}</p>}
                  {fields.spotify && (
                    <p className={styles.previewSpotify}>
                      ♪ <span>{fields.spotify.replace(/^https?:\/\/open\.spotify\.com\/\w+\//, '')}</span>
                    </p>
                  )}
                  {fields.signature && <p className={styles.previewSignature}>- {fields.signature}</p>}
                </>
              )}
            </div>
            <p className={styles.previewNote}>
              {(preset.frame === 'keychain' || preset.frame === 'coaster')
                ? 'This is how your photo will appear in the finished product.'
                : 'This is how your frame will look. Our makers print it by hand.'}
            </p>
          </aside>

          {/* ── Controls ── */}
          <div className={styles.controls}>
            <div className={styles.steps}>
              <button
                className={`${styles.step} ${step === 'photos' ? styles.stepActive : ''}`}
                onClick={() => setStep('photos')}
              >
                <span className={styles.stepNum}>1</span>
                <span className={styles.stepLabel}>Photos</span>
              </button>
              <button
                className={`${styles.step} ${step === 'details' ? styles.stepActive : ''}`}
                onClick={() => setStep('details')}
              >
                <span className={styles.stepNum}>2</span>
                <span className={styles.stepLabel}>Details</span>
              </button>
            </div>

            {step === 'photos' && (
              <div className={styles.panel}>
                {/* ── Photo grid: for collage frames with 4+ individual slots ── */}
                {preset.slots.length >= 4 && preset.slots.every(s => s.max === 1) ? (
                  <div>
                    <div className={styles.slotHead}>
                      <h3 className={styles.slotTitle}>Add your memories</h3>
                      <span className={styles.slotCount}>
                        {photos.length} of {preset.slots.length} photos
                        {photos.length === 0 && <em> · at least 1 required</em>}
                      </span>
                    </div>
                    <div className={styles.photoGrid}>
                      {preset.slots.map((slot, i) => {
                        const slotPhoto = photosFor(slot.id)[0];
                        return (
                          <div key={slot.id} className={styles.photoSlot}>
                            {slotPhoto ? (
                              <div className={styles.photoSlotFilled}>
                                <img src={slotPhoto.localUrl || slotPhoto.url} alt="" />
                                <div className={styles.photoSlotOverlay}>
                                  <button
                                    type="button"
                                    className={styles.photoSlotBtn}
                                    onClick={() => setEditing({ ...slotPhoto, slot })}
                                  >✏</button>
                                  <button
                                    type="button"
                                    className={styles.photoSlotBtn}
                                    onClick={() => removePhoto(slotPhoto.id)}
                                  >✕</button>
                                </div>
                                {slotPhoto.status === 'uploading' && <span className={styles.thumbStatus}>↑</span>}
                                {slotPhoto.status === 'error'    && <span className={styles.thumbStatusError}>!</span>}
                              </div>
                            ) : (
                              <button
                                type="button"
                                className={styles.photoSlotEmpty}
                                onClick={() => fileInputs.current[slot.id]?.click()}
                              >
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                  <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                                </svg>
                                <span className={styles.photoSlotNum}>Photo {i + 1}</span>
                                {slot.required && <em className={styles.photoSlotRequired}>Required</em>}
                              </button>
                            )}
                            <input
                              ref={el => { fileInputs.current[slot.id] = el; }}
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={e => { handleFiles(slot, e.target.files); e.target.value = ''; }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <p className={styles.photoGridHint}>Tap a slot to upload · ✏ to crop and position</p>
                  </div>
                ) : (
                  /* ── Standard slot list (frames with 1-3 slots or multi-photo slots) ── */
                  preset.slots.map(slot => {
                    const slotPhotos = photosFor(slot.id);
                    return (
                      <div key={slot.id} className={styles.slotBlock}>
                        <div className={styles.slotHead}>
                          <h3 className={styles.slotTitle}>{slot.label}</h3>
                          <span className={styles.slotCount}>
                            {slotPhotos.length}/{slot.max}
                            {slot.required && <em> · required</em>}
                          </span>
                        </div>

                        <div className={styles.slotGrid}>
                          {slotPhotos.map(photo => (
                            <div key={photo.id} className={styles.thumb}>
                              <img src={photo.localUrl || photo.url} alt={photo.name} />
                              <div className={styles.thumbActions}>
                                <button type="button" onClick={() => setEditing({ ...photo, slot })}>Adjust</button>
                                <button type="button" onClick={() => removePhoto(photo.id)}>Remove</button>
                              </div>
                              {photo.status === 'uploading' && <span className={styles.thumbStatus}>Uploading…</span>}
                              {photo.status === 'error'    && <span className={styles.thumbStatusError}>Failed</span>}
                            </div>
                          ))}

                          {slotPhotos.length < slot.max && (
                            <button
                              type="button"
                              className={styles.uploadBox}
                              onClick={() => fileInputs.current[slot.id]?.click()}
                            >
                              <span className={styles.uploadIcon}>↑</span>
                              <span className={styles.uploadText}>Upload photo</span>
                              <span className={styles.uploadHint}>JPG or PNG</span>
                            </button>
                          )}
                        </div>

                        <input
                          ref={el => { fileInputs.current[slot.id] = el; }}
                          type="file"
                          accept="image/*"
                          multiple={slot.max > 1}
                          hidden
                          onChange={e => { handleFiles(slot, e.target.files); e.target.value = ''; }}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {step === 'details' && (
              <div className={styles.panel}>
                {preset.fields.map(field => (
                  <div key={field.key} className={styles.field}>
                    <label className={styles.fieldLabel} htmlFor={`pz-${field.key}`}>{field.label}</label>
                    {field.type === 'textarea' ? (
                      <textarea
                        id={`pz-${field.key}`}
                        className={styles.textarea}
                        rows={3}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder}
                        value={fields[field.key] || ''}
                        onChange={e => setFields(f => ({ ...f, [field.key]: e.target.value }))}
                      />
                    ) : (
                      <input
                        id={`pz-${field.key}`}
                        className={styles.input}
                        type="text"
                        maxLength={field.maxLength}
                        placeholder={field.placeholder}
                        value={fields[field.key] || ''}
                        onChange={e => setFields(f => ({ ...f, [field.key]: e.target.value }))}
                      />
                    )}
                    <span className={styles.counter}>
                      {(fields[field.key] || '').length}/{field.maxLength}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className={styles.footer}>
          <span className={styles.secure}>🔒 All data is secure and will not be shared.</span>
          <div className={styles.footerActions}>
            {step === 'photos' ? (
              <button className={styles.secondary} onClick={() => setStep('details')}>Next - Details</button>
            ) : (
              <button className={styles.secondary} onClick={() => setStep('photos')}>Back - Photos</button>
            )}
            <button className={styles.primary} onClick={confirm} disabled={!canConfirm}>
              {pendingUploads ? 'Uploading…' : '🛒 Confirm & Add to Cart'}
            </button>
          </div>
        </footer>

        {editing && (
          <PhotoCropper
            photo={editing}
            slot={editing.slot}
            onCancel={() => setEditing(null)}
            onApply={applyCrop}
          />
        )}
      </div>
    </div>
  );
}

/** One photo area of the frame, in the preview.
 *  `isInsideCharm` - when true the slot is wrapped in a `.charmCircle`, so we
 *  skip the slot's own clip-shape class (the outer circle handles clipping). */
function SlotPreview({ slot, photos, isInsideCharm = false }) {
  const aspect = slotAspect(slot);
  // Apply a circular clip directly on the slot when it is NOT inside a charm
  // container (which already handles the circle).
  const clipClass = !isInsideCharm && slot.clipShape === 'circle' ? styles.clipCircle : '';

  if (!photos.length) {
    return (
      <div className={`${styles.slotEmpty} ${styles[`slot${slot.shape}`] || ''} ${clipClass}`} style={{ aspectRatio: isInsideCharm ? undefined : `${aspect}` }}>
        <span>{slot.label}</span>
      </div>
    );
  }

  // A slot that takes several photos is a collage - the photos sit side by
  // side, not on top of each other.
  if (slot.max > 1) {
    return (
      <div className={`${styles.slotCollage} ${styles[`slot${slot.shape}`] || ''} ${clipClass}`} style={{ aspectRatio: isInsideCharm ? undefined : `${aspect}` }}>
        {photos.map(p => (
          <div key={p.id} className={styles.slotCell}>
            <img src={p.localUrl || p.url} alt="" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`${styles.slotFilled} ${styles[`slot${slot.shape}`] || ''} ${clipClass}`} style={{ aspectRatio: isInsideCharm ? undefined : `${aspect}` }}>
      {photos.map(p => (
        <img key={p.id} src={p.localUrl || p.url} alt="" style={photoStyle(p, isInsideCharm ? 1 : aspect)} />
      ))}
    </div>
  );
}

/**
 * Draws a photo in a slot exactly as the cropper framed it.
 *
 * The transform is stored as fractions of the crop box so the same crop looks
 * identical in the preview and in the final print, whatever size they are.
 * Rotation and a forced crop aspect (from the aspect-ratio presets) are also
 * accounted for here.
 */
function photoStyle(photo, slotAsp) {
  const nat = photo.natural;
  const t   = photo.transform || { x: 0, y: 0, scale: 1 };
  const rot = t.rotation  || 0;
  // Use the aspect the customer cropped at; fall back to the slot's natural aspect.
  const aspect = t.cropAspect ?? slotAsp;

  if (!nat || !nat.w || !nat.h) {
    return {
      position: 'absolute', inset: 0,
      width: '100%', height: '100%',
      objectFit: 'cover',
      transform: `rotate(${rot}deg)`,
    };
  }

  // When rotated 90°/270° the natural w/h swap before the cover calculation.
  const swapped = rot % 180 !== 0;
  const natW = swapped ? nat.h : nat.w;
  const natH = swapped ? nat.w : nat.h;

  const s  = t.scale || 1;
  const fw = Math.max(1, natW / (aspect * natH)) * s;
  const fh = Math.max(1, (aspect * natH) / natW) * s;

  return {
    position:  'absolute',
    left:      `calc(50% + ${(t.x || 0) * 100}%)`,
    top:       `calc(50% + ${(t.y || 0) * 100}%)`,
    width:     `${fw * 100}%`,
    height:    `${fh * 100}%`,
    marginLeft:`${-fw * 50}%`,
    marginTop: `${-fh * 50}%`,
    objectFit: 'fill',
    maxWidth:  'none',
    transform: `rotate(${rot}deg)`,
    transformOrigin: 'center',
    willChange: 'transform',
  };
}

/**
 * Mockup overlay preview — shown instead of the CSS charm/frame when the
 * admin has uploaded a real blank mockup PNG and configured the printable area.
 *
 * Layer order (bottom → top):
 *   1. Customer's photo, positioned and clipped to `config.printableArea`
 *   2. Mockup PNG (transparent hole reveals the photo underneath)
 */
function MockupOverlayPreview({ config, photos }) {
  const pa = config.printableArea;
  const isCircle = config.shape === 'circle';
  return (
    <div className={styles.mockupOverlay}>
      {/* Customer photo — positioned inside the printable area */}
      <div
        className={styles.mockupPhotoZone}
        style={{
          left: `${pa.x * 100}%`,
          top: `${pa.y * 100}%`,
          width: `${pa.w * 100}%`,
          height: `${pa.h * 100}%`,
          borderRadius: isCircle ? '50%' : '4px',
        }}
      >
        {photos.length ? (
          photos.map(p => (
            <img
              key={p.id}
              src={p.localUrl || p.url}
              alt=""
              style={photoStyle(p, pa.w / pa.h)}
            />
          ))
        ) : (
          <div className={styles.mockupPhotoPlaceholder}>
            <span>Your photo</span>
          </div>
        )}
      </div>
      {/* Mockup PNG on top — transparent hole lets the photo show through */}
      <img
        src={config.mockupSrc}
        alt=""
        className={styles.mockupOverlayImg}
      />
    </div>
  );
}
