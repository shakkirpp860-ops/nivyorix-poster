/**
 * Mobile-first image performance utilities:
 * 1. Client-side smart resizing/compression (max 800px) so 5–15+ camera photos stay tiny in RAM.
 * 2. Bounded-LRU in-memory HTMLImageElement cache + in-flight deduplication for < 200ms canvas renders & exports.
 * 3. Parallel image preloading with fast 3-second timeout fallbacks.
 */

const MAX_CACHE_ENTRIES = 80;
const imageCache = new Map<string, HTMLImageElement>();
const inFlightLoads = new Map<string, Promise<HTMLImageElement | null>>();
let fontsWarmDone = false;

function rememberImage(src: string, img: HTMLImageElement): void {
  if (imageCache.has(src)) {
    imageCache.delete(src);
  }
  imageCache.set(src, img);
  // Evict oldest entries if mobile memory cap is reached
  while (imageCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey === undefined) break;
    imageCache.delete(oldestKey);
  }
}

export function getCachedImage(src: string): HTMLImageElement | null {
  const hit = imageCache.get(src);
  if (!hit) return null;
  // Refresh LRU position
  imageCache.delete(src);
  imageCache.set(src, hit);
  return hit;
}

/**
 * Loads an image with anonymous CORS, async decoding, in-flight deduplication,
 * in-memory caching, and a strict timeout so mobile UI never stalls.
 */
export function loadImageCached(
  src: string,
  timeoutMs = 3000
): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);

  const cached = getCachedImage(src);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightLoads.get(src);
  if (existing) return existing;

  const isLocal = src.startsWith('data:') || src.startsWith('/') || src.startsWith('blob:');
  const effectiveTimeout = isLocal ? Math.max(timeoutMs, 6000) : timeoutMs;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    let settled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';

    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      inFlightLoads.delete(src);
      if (result) {
        rememberImage(src, result);
      }
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      // Abort network wait without stalling canvas render
      img.onload = null;
      img.onerror = null;
      finish(null);
    }, effectiveTimeout);

    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = src;
  });

  inFlightLoads.set(src, promise);
  return promise;
}

/**
 * Preloads multiple images in parallel with a fast timeout (default 3s).
 * Populates the shared HTMLImageElement cache for instant canvas rendering.
 */
export async function preloadImagesInParallel(
  urls: string[],
  timeoutMs = 3000
): Promise<Array<{ url: string; ok: boolean; img: HTMLImageElement | null }>> {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return [];
  return Promise.all(
    unique.map(async (url) => {
      const img = await loadImageCached(url, timeoutMs);
      return { url, ok: Boolean(img), img };
    })
  );
}

/**
 * Warms web fonts once per session so subsequent canvas draws and exports skip font-ready waits.
 */
export async function ensureFontsReadyOnce(): Promise<void> {
  if (fontsWarmDone) return;
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Ignore font readiness errors on constrained devices
    }
  }
  fontsWarmDone = true;
}

function fitWithinMaxDim(width: number, height: number, maxDim: number): { w: number; h: number } {
  if (width <= maxDim && height <= maxDim) {
    return { w: Math.max(1, width), h: Math.max(1, height) };
  }
  const scale = maxDim / Math.max(width, height);
  return {
    w: Math.max(1, Math.round(width * scale)),
    h: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Resizes and compresses an uploaded/camera image file in-memory to max 800px.
 * Uses createImageBitmap when supported to avoid allocating huge raw strings in mobile RAM.
 */
export async function compressImageFile(
  file: File,
  maxDim = 800,
  quality = 0.82,
  preserveTransparency = false
): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;

  const outputMime =
    preserveTransparency && (file.type === 'image/png' || file.type === 'image/webp')
      ? 'image/png'
      : 'image/jpeg';

  // Fast path: createImageBitmap (zero base64 decode overhead)
  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      const { w, h } = fitWithinMaxDim(bitmap.width, bitmap.height, maxDim);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      if (outputMime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(bitmap, 0, 0, w, h);
      const dataUrl =
        outputMime === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);
      // Warm cache immediately so first canvas draw is 0ms
      void loadImageCached(dataUrl, 3000);
      return dataUrl;
    } catch {
      // Fall through to classic Image + objectURL path
    } finally {
      bitmap?.close();
    }
  }

  // Fallback path for older mobile webviews
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = objectUrl;
    });
    if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) return null;
    const { w, h } = fitWithinMaxDim(img.naturalWidth, img.naturalHeight, maxDim);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (outputMime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl =
      outputMime === 'image/png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', quality);
    void loadImageCached(dataUrl, 3000);
    return dataUrl;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses multiple image files in parallel with bounded concurrency (default 4)
 * so picking 5–15+ large camera photos stays smooth and crash-free on mobile browsers.
 */
export async function compressFilesInParallel(
  files: File[],
  maxDim = 800,
  quality = 0.82,
  concurrency = 4
): Promise<string[]> {
  const validFiles = files.filter((f) => f.type.startsWith('image/'));
  if (validFiles.length === 0) return [];

  const results: Array<string | null> = new Array(validFiles.length).fill(null);
  let nextIdx = 0;

  const worker = async () => {
    while (nextIdx < validFiles.length) {
      const i = nextIdx++;
      results[i] = await compressImageFile(validFiles[i], maxDim, quality, false);
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, validFiles.length) }, () => worker());
  await Promise.all(workers);
  return results.filter((u): u is string => Boolean(u));
}
