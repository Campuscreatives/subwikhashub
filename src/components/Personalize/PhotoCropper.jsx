import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { slotAspect } from '../../lib/personalization';
import styles from './PersonalizeModal.module.css';

/**
 * Photo crop editor — drag / pinch / wheel to zoom and pan.
 *
 * Performance: RAF-only DOM writes during drag; React state only for the zoom
 * slider, aspect preset, and rotation (each of which triggers a render anyway).
 *
 * Stored transform: { x, y, scale, rotation, cropAspect }
 *   x / y        — pan offset as fractions of the crop box
 *   scale        — zoom multiplier (1 = cover-fit at the chosen aspect)
 *   rotation     — 0 | 90 | 180 | 270 degrees
 *   cropAspect   — number (forced ratio) | null (use slot's natural aspect)
 */

const ASPECT_PRESETS = [
  { label: 'Auto',  value: null },
  { label: '1:1',   value: 1 },
  { label: '4:5',   value: 4 / 5 },
  { label: '3:4',   value: 3 / 4 },
  { label: '2:3',   value: 2 / 3 },
  { label: '3:2',   value: 3 / 2 },
  { label: '16:9',  value: 16 / 9 },
];

export default function PhotoCropper({ photo, slot, onCancel, onApply }) {
  const canvasRef = useRef(null);
  const frameRef  = useRef(null);

  // Rotation stored in a ref so the paint RAF callback always has the latest
  // value without depending on React's render cycle.
  const rotationRef  = useRef(photo?.transform?.rotation  || 0);
  const cropAspectRef = useRef(photo?.transform?.cropAspect ?? null);

  const [rotation,  setRotation]  = useState(rotationRef.current);
  const [cropAspect, setCropAspect] = useState(cropAspectRef.current);
  const [scale,     setScale]     = useState(photo?.transform?.scale || 1);
  const [natural,   setNatural]   = useState(null);  // { w, h } of the image
  const [box,       setBox]       = useState(null);  // { w, h } of the crop canvas

  // The live crop, mirrored in a ref so the drag handler skips React renders.
  const live = useRef({
    x:     photo?.transform?.x     || 0,
    y:     photo?.transform?.y     || 0,
    scale: photo?.transform?.scale || 1,
  });

  const pointers   = useRef(new Map());
  const pinchStart = useRef(null);
  const rafId      = useRef(0);

  // ── Canvas size ─────────────────────────────────────────────────────────
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    const raf = requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  // ── Cover size (rotation-aware) ──────────────────────────────────────────
  // When rotated 90°/270° the image's screen-space w and h swap.
  const cover = useMemo(() => {
    if (!natural || !box || !box.w || !box.h) return null;
    const swapped = rotation % 180 !== 0;
    const nw = swapped ? natural.h : natural.w;
    const nh = swapped ? natural.w : natural.h;
    const s  = Math.max(box.w / nw, box.h / nh);
    // DOM element dimensions (before CSS rotate):
    return {
      domW: swapped ? nh * s : nw * s,
      domH: swapped ? nw * s : nh * s,
    };
  }, [natural, box, rotation]);

  // ── Clamp: photo edges never expose the canvas background ───────────────
  const clamp = useCallback((x, y, s) => {
    if (!cover || !box) return { x, y, scale: s };
    const swapped = rotationRef.current % 180 !== 0;
    // After CSS rotation, the DOM element's visible size on screen swaps:
    const visW = swapped ? cover.domH : cover.domW;
    const visH = swapped ? cover.domW : cover.domH;
    const maxX = Math.max(0, (visW / box.w * s - 1) / 2);
    const maxY = Math.max(0, (visH / box.h * s - 1) / 2);
    return {
      x:     Math.min(maxX, Math.max(-maxX, x)),
      y:     Math.min(maxY, Math.max(-maxY, y)),
      scale: s,
    };
  }, [cover, box]);

  // ── Paint: direct DOM write, no React re-render ──────────────────────────
  const paint = useCallback(() => {
    const el = frameRef.current;
    if (!el || !box) return;
    const t = live.current;
    // Order: translate (screen space pan) → scale → rotate.
    // This means: rotate the image, scale it up, then slide it.
    el.style.transform =
      `translate3d(${t.x * box.w}px, ${t.y * box.h}px, 0) scale(${t.scale}) rotate(${rotationRef.current}deg)`;
  }, [box]);

  const schedule = useCallback(() => {
    if (rafId.current) return;
    rafId.current = requestAnimationFrame(() => { rafId.current = 0; paint(); });
  }, [paint]);

  useEffect(() => () => { if (rafId.current) cancelAnimationFrame(rafId.current); }, []);

  // Repaint when rotation or cropAspect change (triggers re-render → new paint closure)
  useEffect(() => { schedule(); }, [rotation, schedule]);

  // ── Pointer events ───────────────────────────────────────────────────────
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        scale: live.current.scale,
      };
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two fingers → pinch zoom
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist  = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const next  = Math.min(5, Math.max(1, pinchStart.current.scale * (dist / pinchStart.current.distance)));
      live.current = clamp(live.current.x, live.current.y, next);
      setScale(live.current.scale);
      schedule();
      return;
    }

    // One finger / mouse → pan
    const dx = box ? (e.clientX - prev.x) / box.w : 0;
    const dy = box ? (e.clientY - prev.y) / box.h : 0;
    live.current = clamp(live.current.x + dx, live.current.y + dy, live.current.scale);
    schedule();
  };

  const endPointer = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
  };

  const onWheel = (e) => {
    e.preventDefault();
    const next = Math.min(5, Math.max(1, live.current.scale * (e.deltaY > 0 ? 0.92 : 1.08)));
    live.current = clamp(live.current.x, live.current.y, next);
    setScale(live.current.scale);
    schedule();
  };

  // Passive-false wheel listener (React registers wheel as passive by default)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // ── Controls ─────────────────────────────────────────────────────────────
  const setZoom = (value) => {
    const s = Math.min(5, Math.max(1, value));
    live.current = clamp(live.current.x, live.current.y, s);
    setScale(live.current.scale);
    schedule();
  };

  const reset = () => {
    live.current = clamp(0, 0, 1);
    setScale(1);
    schedule();
  };

  const rotate = (dir) => {
    const next = ((rotationRef.current + (dir === 'left' ? -90 : 90)) + 360) % 360;
    rotationRef.current = next;
    setRotation(next);           // triggers re-render + cover recalculation
    live.current = { x: 0, y: 0, scale: 1 };
    setScale(1);
    // schedule() is called by the useEffect on [rotation] after re-render
  };

  const changeAspect = (val) => {
    cropAspectRef.current = val;
    setCropAspect(val);
    // Reset pan/zoom so the new canvas shape fills correctly
    live.current = { x: 0, y: 0, scale: 1 };
    setScale(1);
  };

  // ── Canvas aspect ─────────────────────────────────────────────────────────
  const slotAsp     = slotAspect(slot);
  const displayAspect = cropAspect ?? slotAsp;

  // ── Apply ────────────────────────────────────────────────────────────────
  const apply = () => onApply({
    ...live.current,
    rotation:   rotationRef.current,
    cropAspect: cropAspectRef.current,
  });

  return (
    <div
      className={styles.cropOverlay}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
    >
      <div className={styles.cropBox}>
        <p className={styles.cropHint}>Drag · scroll / pinch to zoom · buttons to rotate</p>

        {/* ── Aspect ratio presets ── */}
        <div className={styles.aspectPresets}>
          {ASPECT_PRESETS.map(p => (
            <button
              key={String(p.value)}
              type="button"
              className={`${styles.aspectBtn} ${cropAspect === p.value ? styles.aspectBtnActive : ''}`}
              onClick={() => changeAspect(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* ── Crop canvas ── */}
        <div
          ref={canvasRef}
          className={styles.cropCanvas}
          style={{ aspectRatio: `${displayAspect}` }}
          onPointerDown={onPointerDown}
        >
          <div
            ref={frameRef}
            className={styles.cropFrame}
            style={{
              width:      cover ? `${cover.domW}px` : '100%',
              height:     cover ? `${cover.domH}px` : '100%',
              marginLeft: cover ? `${-cover.domW / 2}px` : 0,
              marginTop:  cover ? `${-cover.domH / 2}px` : 0,
              left:  '50%',
              top:   '50%',
            }}
          >
            <img
              src={photo.localUrl || photo.url}
              alt=""
              draggable={false}
              onLoad={e => {
                const img = e.currentTarget;
                setNatural({ w: img.naturalWidth, h: img.naturalHeight });
              }}
            />
          </div>

          {slot?.clipShape === 'circle' ? (
            <>
              <div className={styles.cropCircleOverlay} />
              <div className={styles.cropCircleGuide} />
            </>
          ) : (
            <div className={styles.cropGrid} />
          )}
        </div>

        {/* ── Zoom + rotate controls ── */}
        <div className={styles.cropControls}>
          <button type="button" className={styles.cropBtn} onClick={() => rotate('left')}  title="Rotate left">↺</button>
          <button type="button" className={styles.cropBtn} onClick={() => rotate('right')} title="Rotate right">↻</button>
          <input
            className={styles.cropZoom}
            type="range"
            min="1"
            max="5"
            step="0.02"
            value={scale}
            onChange={e => setZoom(parseFloat(e.target.value))}
            aria-label="Zoom"
          />
          <span className={styles.cropZoomLabel}>{Math.round(scale * 100)}%</span>
          <button type="button" className={styles.cropBtn} onClick={reset}>Reset</button>
        </div>

        {rotation !== 0 && (
          <p className={styles.cropRotationNote}>Rotated {rotation}°</p>
        )}

        {/* ── Apply / Cancel ── */}
        <div className={styles.cropActions}>
          <button type="button" className={styles.cropSecondary} onClick={onCancel}>Cancel</button>
          <button type="button" className={styles.cropPrimary} onClick={apply}>
            Use this crop
          </button>
        </div>
      </div>
    </div>
  );
}
