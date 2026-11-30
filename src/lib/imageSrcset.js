import variants from '../data/imageVariants.json';

/**
 * The `srcset` for one of the site's photographs.
 *
 * Product photos are shot at 1080–1500 px but are shown in a card about
 * 180 px wide on a phone. Serving the original to every visitor meant 38
 * photographs and 2.8 MB on the shop page - and, because decoding images
 * happens on the main thread, that decoding was what stopped the page
 * finishing its paint.
 *
 * The small versions are built by scripts/make-image-variants.mjs; the
 * manifest records their real widths so the descriptors are honest.
 *
 * Returns undefined for an image with no variants (an illustration, say),
 * which leaves the plain `src` to do the job.
 */
export function srcsetFor(src) {
  const entry = variants[src];
  if (!entry) return undefined;
  const widths = Object.keys(entry).map(Number).sort((a, b) => a - b);
  if (widths.length < 2) return undefined;
  const base = src.replace(/\.webp$/i, '');
  const originalWidth = widths[widths.length - 1];
  return widths
    .map(w => `${w === originalWidth ? src : `${base}-${w}.webp`} ${w}w`)
    .join(', ');
}

/**
 * The `src` to use for a photograph.
 *
 * The plain `src` is what a browser falls back to when it cannot work out
 * the layout width of the image (which happens when the card grid is still
 * being laid out). Pointing it at the middle-sized file rather than the
 * original means that fallback costs 40–90 KB instead of 150–250 KB.
 */
export function srcFor(src) {
  const entry = variants[src];
  if (!entry) return src;
  const widths = Object.keys(entry).map(Number).sort((a, b) => a - b);
  if (widths.length < 2) return src;
  const base = src.replace(/\.webp$/i, '');
  const originalWidth = widths[widths.length - 1];
  const middle = widths[Math.floor((widths.length - 1) / 2)];
  return middle === originalWidth ? src : `${base}-${middle}.webp`;
}

/**
 * The smallest version of a photograph.
 *
 * The prerendered HTML (the copy crawlers read, and the page React replaces
 * a moment later) shows the real products, so the browser used to download
 * every full-size photograph only to throw the markup away a second later.
 * The small file is enough for a crawler to read the alt text, and it costs a
 * fraction of the bytes.
 */
export function smallSrcFor(src) {
  const entry = variants[src];
  if (!entry) return src;
  const widths = Object.keys(entry).map(Number).sort((a, b) => a - b);
  if (widths.length < 2) return src;
  const base = src.replace(/\.webp$/i, '');
  return `${base}-${widths[0]}.webp`;
}
