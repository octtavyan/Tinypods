/**
 * Automated Hero Image Cache System
 * 
 * Eliminates the need to manually paste hero image URLs.
 * 
 * Flow:
 * 1. First-ever visitor → uses SEED_HERO_IMAGE (baked into bundle)
 * 2. After first CMS fetch → auto-caches the first hero image URL in localStorage
 * 3. Return visitors → instant load from localStorage cache
 * 4. When admin changes the hero gallery → CMS fetch detects the change
 *    via a hash comparison, updates the cached fallback automatically
 * 5. No manual intervention ever needed again.
 */

// One-time seed for the very first visitor who has no localStorage yet.
// After the first CMS fetch this is never used again.
// Delivered via Cloudinary (fetch) so it never hits Supabase egress — Cloudinary
// pulls the source once and serves every subsequent request from its global CDN.
// The underlying source file is kept in storage (protected from cleanup).
const SEED_HERO_IMAGE =
  // NOTE: Cloudinary "fetch" delivery is restricted on this account (HTTP 401, X-Cld-Error: Images of type fetch are restricted),
  // so the seed points at the public storage object directly.
  'https://dxmhvjyiuidbtwamsuqv.supabase.co/storage/v1/object/public/media/cms/1772783856746_hvyixe_26.webp';

// localStorage keys
const FALLBACK_URL_KEY   = 'tinypods_hero_fallback_url';
const GALLERY_HASH_KEY   = 'tinypods_hero_gallery_hash';
const HERO_URLS_KEY      = 'tinypods_hero_images';       // full gallery cache (existing key)

// ─── Helpers ────────────────────────────────────────────────────

/** Simple deterministic hash of the gallery URLs list */
function hashGallery(urls: string[]): string {
  // Strip cache-bust params so the hash is stable
  const clean = urls.map(u => u.split('?')[0]).join('|');
  let h = 0;
  for (let i = 0; i < clean.length; i++) {
    h = ((h << 5) - h + clean.charCodeAt(i)) | 0;
  }
  return String(h);
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Returns the best available hero image URL *synchronously* —
 * suitable for `<link rel="preload">` injection and initial render.
 *
 * Priority: localStorage fallback → seed constant
 */
export function getHeroFallbackUrl(): string | null {
  try {
    const cached = localStorage.getItem(FALLBACK_URL_KEY);
    if (cached && cached.length > 20) return cached;
  } catch {}

  // Try the full gallery cache (legacy compat)
  try {
    const raw = localStorage.getItem(HERO_URLS_KEY);
    if (raw) {
      const arr: string[] = JSON.parse(raw);
      if (arr.length > 0 && arr[0]) return arr[0];
    }
  } catch {}

  // Ultimate fallback: baked-in seed
  if (SEED_HERO_IMAGE && SEED_HERO_IMAGE.length > 20) return SEED_HERO_IMAGE;
  return null;
}

/**
 * Returns the full gallery URL list from cache (for the slider).
 */
export function getCachedHeroUrls(): string[] {
  try {
    const raw = localStorage.getItem(HERO_URLS_KEY);
    if (raw) {
      const arr: string[] = JSON.parse(raw);
      if (arr.length > 0) return arr;
    }
  } catch {}
  const fallback = getHeroFallbackUrl();
  return fallback ? [fallback] : [];
}

export interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

/**
 * Returns cached hero images as MediaItem[] for instant first render.
 */
export function getCachedHeroMedia(): MediaItem[] {
  return getCachedHeroUrls().map((url, i) => ({
    id: `cached-${i}`,
    url,
    filename: `hero-${i}.jpg`,
    type: 'image/jpeg',
  }));
}

/**
 * Call this every time the CMS hero data arrives.
 * Compares a hash of the new gallery with the stored hash:
 *   • Same hash  → no writes, fast no-op
 *   • Different   → updates both the gallery cache and the fallback URL
 *
 * Returns true if the cache was updated (gallery changed).
 */
export function syncHeroCache(mediaItems: MediaItem[]): boolean {
  const urls = mediaItems.filter(m => m.url).map(m => m.url);
  if (urls.length === 0) return false;

  const newHash = hashGallery(urls);

  try {
    const storedHash = localStorage.getItem(GALLERY_HASH_KEY);
    if (storedHash === newHash) {
      // Gallery hasn't changed — nothing to do
      return false;
    }
  } catch {}

  // Gallery changed (or first sync ever) → persist everything
  try {
    const cleanUrls = urls.map(u => u.split('?')[0]);
    localStorage.setItem(HERO_URLS_KEY, JSON.stringify(cleanUrls));
    localStorage.setItem(FALLBACK_URL_KEY, cleanUrls[0]);
    localStorage.setItem(GALLERY_HASH_KEY, newHash);
  } catch {}

  return true;
}
