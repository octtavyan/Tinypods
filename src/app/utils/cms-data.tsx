import {
  getPagesDirect,
  getPageDirect,
  getSectionsDirect,
  getSectionDirect,
  getVersionDirect,
  kvSet,
  kvGet,
  isEdgeFunctionDown,
  isEdgeFunctionUp,
  setEdgeFunctionStatus,
  resetEdgeFunctionStatus,
} from "./supabase-direct";
import { projectId, publicAnonKey } from "./supabase/info";
import { API_URL } from "./api-url";

// Reduced timeout - Edge Functions should respond quickly
const FETCH_TIMEOUT = 15000; // 15 seconds (reduced from 30)
const VERSION_CHECK_TIMEOUT = 8000; // 8 seconds for version check

// ── Single-probe pattern for Edge Function availability ──
// Only ONE request probes the Edge Function; all others wait for the result.
let _edgeProbePromise: Promise<boolean> | null = null;

async function probeEdgeFunction(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`${API_URL}/version`, {
      headers: { Authorization: `Bearer ${publicAnonKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (response.ok) {
      setEdgeFunctionStatus(true);
      return true;
    }
    // 404 or other non-ok status
    setEdgeFunctionStatus(false);
    return false;
  } catch {
    setEdgeFunctionStatus(false);
    return false;
  }
}

/** Ensures the edge function is probed at most once per session / TTL window. */
async function ensureEdgeProbed(): Promise<boolean> {
  // Already know the answer (from localStorage within TTL)
  if (isEdgeFunctionDown()) return false;
  // Edge function already confirmed up
  if (isEdgeFunctionUp()) return true;

  // Unknown — run a single probe (shared by all callers)
  if (!_edgeProbePromise) {
    _edgeProbePromise = probeEdgeFunction();
  }
  return _edgeProbePromise;
}

// Try Edge Function first, fall back to direct DB
async function tryEdgeFunction(endpoint: string, timeout?: number): Promise<Response | null> {
  // Wait for the single probe to resolve — if edge is down, skip immediately
  const edgeAvailable = await ensureEdgeProbed();
  if (!edgeAvailable) {
    return null;
  }
  
  try {
    const response = await fetchWithTimeout(
      `${API_URL}${endpoint}`,
      {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      },
      timeout || FETCH_TIMEOUT,
      1 // Only 1 retry before falling back
    );
    
    if (response.ok) {
      return response;
    }
    
    // 404 or other error from the function
    if (response.status === 404) {
      setEdgeFunctionStatus(false);
      return null;
    }
    
    return response;
  } catch (error) {
    setEdgeFunctionStatus(false);
    return null;
  }
}

// Cache version for force clearing old data
const CMS_CACHE_VERSION = "15.0.0"; // Bumped - fix: hero cache inconsistency, OptimizedImage URL fix

// Content version from server
let serverContentVersion: string | null = null;

// Deduplication: only run one version check per page load cycle
let _versionCheckPromise: Promise<boolean> | null = null;
let _versionCheckTimestamp = 0;
const VERSION_CHECK_DEBOUNCE = 5000; // Re-check at most every 5 seconds

// Use localStorage for persistent cache across page loads
const cache = new Map<string, { data: any; timestamp: number }>();

// Initialize cache from localStorage on load
try {
  const savedCacheVersion = localStorage.getItem('cms-cache-version');
  
  // Clear old cache if version changed
  if (savedCacheVersion !== CMS_CACHE_VERSION) {
    localStorage.removeItem('cms-cache');
    localStorage.removeItem('cms-content-version');
    // Also clear hero cache and edge function status on version bump
    localStorage.removeItem('tinypods_hero_images');
    localStorage.removeItem('tinypods_hero_fallback_url');
    localStorage.removeItem('tinypods_hero_gallery_hash');
    localStorage.removeItem('cms-edge-function-status');
    localStorage.setItem('cms-cache-version', CMS_CACHE_VERSION);
  } else {
    const savedCache = localStorage.getItem('cms-cache');
    if (savedCache) {
      const parsed = JSON.parse(savedCache);
      Object.entries(parsed).forEach(([key, value]: [string, any]) => {
        cache.set(key, value);
      });
    }
    
    // Load saved content version
    serverContentVersion = localStorage.getItem('cms-content-version');
  }
} catch (e) {
  // Cache loading failed - start fresh
}

function getCached(key: string): any | null {
  const cached = cache.get(key);
  if (!cached) return null;
  return cached.data;
}

function setCache(key: string, data: any): void {
  cache.set(key, { data, timestamp: Date.now() });
  saveCache();
}

function saveCache(): void {
  try {
    const cacheObj: any = {};
    cache.forEach((value, key) => {
      cacheObj[key] = value;
    });
    localStorage.setItem('cms-cache', JSON.stringify(cacheObj));
  } catch (e) {
    // Cache save failed - non-critical
  }
}

function clearCache(): void {
  cache.clear();
  localStorage.removeItem('cms-cache');
  localStorage.removeItem('cms-content-version');
  // Clear ALL hero image cache keys so syncHeroCache will re-populate them
  localStorage.removeItem('tinypods_hero_images');
  localStorage.removeItem('tinypods_hero_fallback_url');
  localStorage.removeItem('tinypods_hero_gallery_hash');
  serverContentVersion = null;
  saveCache();
}

async function fetchWithTimeout(url: string, options: RequestInit, timeout: number = FETCH_TIMEOUT, retries = 2): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error as Error;
      
      if (error instanceof Error && error.name === 'AbortError') {
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
      }
      
      if (attempt >= retries) {
        throw new Error(`Request failed: ${lastError?.message || 'Unknown error'}`);
      }
    }
  }
  
  throw lastError || new Error('Request timeout');
}

// Check if content has changed on server (fast version check)
async function checkContentVersion(): Promise<boolean> {
  const now = Date.now();
  
  // Debounce version checks to avoid excessive requests
  if (_versionCheckPromise && now - _versionCheckTimestamp < VERSION_CHECK_DEBOUNCE) {
    return _versionCheckPromise;
  }
  
  _versionCheckTimestamp = now;
  _versionCheckPromise = new Promise(async (resolve) => {
    try {
      // Try Edge Function first
      const response = await tryEdgeFunction('/version', VERSION_CHECK_TIMEOUT);
      
      if (response && response.ok) {
        const data = await response.json();
        const newVersion = data.version;
        
        if (!serverContentVersion || serverContentVersion !== newVersion) {
          if (serverContentVersion && serverContentVersion !== 'legacy') {
            clearCache();
          }
          serverContentVersion = newVersion;
          localStorage.setItem('cms-content-version', newVersion);
          resolve(true);
          return;
        }
        
        resolve(false);
        return;
      }
      
      // Fallback: check version directly from DB
      const version = await getVersionDirect();
      if (version) {
        const newVersion = typeof version === 'string' ? version : String(version);
        if (!serverContentVersion || serverContentVersion !== newVersion) {
          if (serverContentVersion && serverContentVersion !== 'legacy') {
            clearCache();
          } else {
          }
          serverContentVersion = newVersion;
          localStorage.setItem('cms-content-version', newVersion);
          resolve(true);
          return;
        }
        resolve(false);
        return;
      }
      
      // No version exists yet - set one
      const timestamp = Date.now().toString();
      await kvSet("content:version", timestamp);
      serverContentVersion = timestamp;
      localStorage.setItem('cms-content-version', timestamp);
      resolve(true);
      return;
    } catch (error) {
      resolve(false); // Use cache on error
    }
  });
  
  return _versionCheckPromise;
}

// Page structure
export interface Page {
  id: string;
  slug: string;
  title: string;
  createdAt: string;
}

// Section structure
export interface Section {
  id: string;
  pageId: string;
  sectionName: string;
  content: any;
  content_en?: any;
  content_ro?: any;
}

// Helper to get localized content based on language
export function getLocalizedContent(section: Section | null, language: 'en' | 'ro'): any {
  if (!section) return null;
  
  const primaryContent = section.content_en || section.content || {};
  
  const sharedMedia = {
    media: primaryContent.media || [],
    galleryImages: primaryContent.galleryImages || [],
    mainImage: primaryContent.mainImage || [],
    timelineImage: primaryContent.timelineImage || [],
    image: primaryContent.image || [],
    images: primaryContent.images || [],
    heroImageLeft: primaryContent.heroImageLeft || [],
    heroImageRight: primaryContent.heroImageRight || [],
    missionImage: primaryContent.missionImage || [],
    storyImage: primaryContent.storyImage || [],
    backgroundImage: primaryContent.backgroundImage || [],
    model1: {
      ...(primaryContent.model1 || {}),
      image: primaryContent.model1?.image || [],
      images: primaryContent.model1?.images || []
    },
    model2: {
      ...(primaryContent.model2 || {}),
      image: primaryContent.model2?.image || [],
      images: primaryContent.model2?.images || []
    }
  };
  
  const sharedPrices = {
    baseStructurePrice: primaryContent.baseStructurePrice,
    baseStructurePriceVat: primaryContent.baseStructurePriceVat,
    turnkeyPrice: primaryContent.turnkeyPrice,
    turnkeyPriceVat: primaryContent.turnkeyPriceVat,
    showroomPhone: primaryContent.showroomPhone,
    factoryLocation: primaryContent.factoryLocation,
    mapLatitude: primaryContent.mapLatitude,
    mapLongitude: primaryContent.mapLongitude,
    // Contact page shared fields
    address: primaryContent.address,
    phone: primaryContent.phone,
    email: primaryContent.email,
  };
  
  if (language === 'ro' && section.content_ro) {
    return {
      ...primaryContent,
      ...section.content_ro,
      ...sharedMedia,
      ...sharedPrices,
      model1: {
        ...section.content_ro.model1,
        image: sharedMedia.model1.image,
        images: sharedMedia.model1.images
      },
      model2: {
        ...section.content_ro.model2,
        image: sharedMedia.model2.image,
        images: sharedMedia.model2.images
      }
    };
  }
  
  return {
    ...primaryContent,
    ...sharedMedia
  };
}

// Get all pages with version check + direct DB fallback
export async function getPages(): Promise<Page[]> {
  const cached = getCached('pages');
  
  // Check version first
  const needsFetch = await checkContentVersion();
  
  // If content unchanged and we have cache, return it instantly
  if (!needsFetch && cached) {
    return cached;
  }
  
  try {
    // Try Edge Function first
    const response = await tryEdgeFunction('/pages');
    
    if (response && response.ok) {
      const data = await response.json();
      setCache('pages', data.pages);
      return data.pages;
    }
    
    // Fallback: Direct DB query
    const pages = await getPagesDirect();
    
    if (pages.length > 0) {
      setCache('pages', pages);
      return pages;
    }
    
    // Return cached data if available
    return cached || [];
  } catch (error) {
    return cached || [];
  }
}

// Warm up the Edge Function (non-blocking)
let warmupCalled = false;
export async function warmupEdgeFunction(): Promise<void> {
  if (warmupCalled) return;
  warmupCalled = true;
  
  try {
    const response = await tryEdgeFunction('/version', 8000);
    
    if (response && response.ok) {
    }
  } catch (error) {
  }
}

// Get page slug by page ID or title
export async function getPageSlug(pageIdOrTitle: string): Promise<string | null> {
  try {
    const pages = await getPages();
    const page = pages.find(p => 
      p.id === pageIdOrTitle || 
      p.title.toLowerCase() === pageIdOrTitle.toLowerCase() ||
      p.slug === pageIdOrTitle
    );
    return page?.slug || null;
  } catch (error) {
    return null;
  }
}

// Get model detail page slugs
export async function getModelPageSlugs(): Promise<{ blackStar: string; bunky: string }> {
  const cached = getCached('modelPageSlugs');
  if (cached) return cached;
  
  try {
    const pages = await getPages();
    
    const blackStarPage = pages.find(p => 
      p.id.includes('black-star') || 
      p.title.toLowerCase().includes('black star') ||
      p.title.toLowerCase().includes('blackstar')
    );
    
    const bunkyPage = pages.find(p => 
      p.id.includes('bunky') || 
      p.id.includes('bunkie') ||
      p.title.toLowerCase().includes('bunky') ||
      p.title.toLowerCase().includes('bunkie')
    );
    
    const slugs = {
      blackStar: blackStarPage?.slug || 'black-star-detail',
      bunky: bunkyPage?.slug || 'bunky-detail'
    };
    
    setCache('modelPageSlugs', slugs);
    return slugs;
  } catch (error) {
    return {
      blackStar: 'black-star-detail',
      bunky: 'bunky-detail'
    };
  }
}

// Get a single page
export async function getPage(pageId: string): Promise<Page | null> {
  const cached = getCached(`page-${pageId}`);
  if (cached) return cached;
  
  try {
    // Try Edge Function
    const response = await tryEdgeFunction(`/pages/${pageId}`);
    if (response && response.ok) {
      const data = await response.json();
      const page = data.page;
      setCache(`page-${pageId}`, page);
      return page;
    }
    
    // Fallback: Direct DB
    const page = await getPageDirect(pageId);
    if (page) {
      setCache(`page-${pageId}`, page);
    }
    return page;
  } catch (error) {
    return cached || null;
  }
}

// Get sections for a page
export async function getSections(pageId: string): Promise<Section[]> {
  const cached = getCached(`sections-${pageId}`);
  if (cached) return cached;
  
  try {
    // Try Edge Function
    const response = await tryEdgeFunction(`/pages/${pageId}/sections`);
    if (response && response.ok) {
      const data = await response.json();
      const sections = data.sections || [];
      setCache(`sections-${pageId}`, sections);
      return sections;
    }
    
    // Fallback: Direct DB
    const sections = await getSectionsDirect(pageId);
    if (sections.length > 0) {
      setCache(`sections-${pageId}`, sections);
    }
    return sections;
  } catch (error) {
    return cached || [];
  }
}

// ── Background revalidation tracker ──
// Prevents duplicate background fetches for the same key
const _bgRevalidating = new Set<string>();

// Get a single section with smart caching + direct DB fallback
export function getCachedSection(pageId: string, sectionName: string): Section | null {
  return getCached(`section-${pageId}-${sectionName}`);
}

export async function getSection(pageId: string, sectionName: string): Promise<Section | null> {
  const cacheKey = `section-${pageId}-${sectionName}`;
  const cached = getCached(cacheKey);
  
  // ── STALE-WHILE-REVALIDATE ──
  // If we have cached data, return it IMMEDIATELY and revalidate in the background
  if (cached) {
    // Fire background version check + refetch if stale (no await)
    if (!_bgRevalidating.has(cacheKey)) {
      _bgRevalidating.add(cacheKey);
      checkContentVersion().then(async (needsFetch) => {
        if (needsFetch) {
          try {
            const response = await tryEdgeFunction(`/pages/${pageId}/sections/${encodeURIComponent(sectionName)}`);
            if (response && response.ok) {
              const data = await response.json();
              if (data?.section) {
                setCache(cacheKey, data.section);
              }
            } else {
              const section = await getSectionDirect(pageId, sectionName);
              if (section) setCache(cacheKey, section);
            }
          } catch {}
        }
        _bgRevalidating.delete(cacheKey);
      }).catch(() => _bgRevalidating.delete(cacheKey));
    }
    return cached;
  }
  
  // No cache — must fetch (first visit for this section)
  // Still check version so we prime the version state
  await checkContentVersion();
  
  try {
    // Try Edge Function
    const response = await tryEdgeFunction(`/pages/${pageId}/sections/${encodeURIComponent(sectionName)}`);
    if (response && response.ok) {
      const data = await response.json();
      if (data?.section) {
        setCache(cacheKey, data.section);
        return data.section;
      }
    }
    
    // Fallback: Direct DB
    const section = await getSectionDirect(pageId, sectionName);
    if (section) {
      setCache(cacheKey, section);
      return section;
    }
    
    return cached || null;
  } catch (error) {
    return cached || null;
  }
}

// Batch load multiple sections for a page
export async function getPageSections(pageId: string, sectionNames: string[]): Promise<Map<string, Section>> {
  const results = new Map<string, Section>();
  
  // ── STALE-WHILE-REVALIDATE for batch loading ──
  // Check if ALL requested sections are cached
  let allCached = true;
  for (const sectionName of sectionNames) {
    const cached = getCached(`section-${pageId}-${sectionName}`);
    if (cached) {
      results.set(sectionName, cached);
    } else {
      allCached = false;
    }
  }
  
  // If everything is cached, return immediately and revalidate in background
  if (allCached && results.size === sectionNames.length) {
    // Background revalidation
    const bgKey = `batch-${pageId}`;
    if (!_bgRevalidating.has(bgKey)) {
      _bgRevalidating.add(bgKey);
      checkContentVersion().then(async (needsFetch) => {
        if (needsFetch) {
          // Re-fetch all sections in background
          for (const sectionName of sectionNames) {
            try {
              const response = await tryEdgeFunction(`/pages/${pageId}/sections/${encodeURIComponent(sectionName)}`);
              if (response && response.ok) {
                const data = await response.json();
                if (data?.section) {
                  setCache(`section-${pageId}-${sectionName}`, data.section);
                }
              } else {
                const section = await getSectionDirect(pageId, sectionName);
                if (section) setCache(`section-${pageId}-${sectionName}`, section);
              }
            } catch {}
          }
        }
        _bgRevalidating.delete(bgKey);
      }).catch(() => _bgRevalidating.delete(bgKey));
    }
    return results;
  }
  
  // Not all cached — need to fetch missing sections
  const needsFetch = await checkContentVersion();
  
  const uncachedSections: string[] = [];
  for (const sectionName of sectionNames) {
    const cached = !needsFetch ? getCached(`section-${pageId}-${sectionName}`) : null;
    if (cached) {
      results.set(sectionName, cached);
    } else {
      uncachedSections.push(sectionName);
    }
  }
  
  if (uncachedSections.length === 0) {
    return results;
  }
  
  // If Edge Function is known to be down, go straight to direct DB
  if (isEdgeFunctionDown()) {
    const allSections = await getSectionsDirect(pageId);
    
    for (const section of allSections) {
      const matchingName = uncachedSections.find(name => {
        const nameKey = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const sectionKey = (section.sectionName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return nameKey === sectionKey || (section._key && section._key.endsWith(nameKey));
      });
      
      if (matchingName) {
        setCache(`section-${pageId}-${matchingName}`, section);
        results.set(matchingName, section);
      }
    }
    
    return results;
  }
  
  // Fetch all uncached sections in parallel (Edge Function with DB fallback per-section)
  const fetchPromises = uncachedSections.map(async (sectionName) => {
    try {
      const section = await getSection(pageId, sectionName);
      return { sectionName, section };
    } catch (error) {
      return { sectionName, section: null };
    }
  });
  
  const fetchedSections = await Promise.all(fetchPromises);
  
  for (const { sectionName, section } of fetchedSections) {
    if (section) {
      results.set(sectionName, section);
    }
  }
  
  return results;
}

// Update section content (requires auth) - tries Edge Function, falls back to direct DB
export async function updateSection(
  pageId: string, 
  sectionName: string, 
  content: any,
  accessToken: string
): Promise<boolean> {
  try {
    // Always try Edge Function for writes (it has service role key)
    const response = await fetchWithTimeout(
      `${API_URL}/pages/${pageId}/sections/${encodeURIComponent(sectionName)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ content }),
      },
      FETCH_TIMEOUT,
      2
    );
    
    if (response.ok) {
      // Clear cache for this section and reset version so next read fetches fresh
      const cacheKey = `section-${pageId}-${sectionName}`;
      cache.delete(cacheKey);
      cache.delete(`sections-${pageId}`);
      serverContentVersion = null; // Force version re-check on next read
      saveCache();
      return true;
    }
    
    // Edge Function write failed - fallback to direct DB write
    const sectionKey = `section:${pageId}:${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    const fallbackSuccess = await kvSet(sectionKey, content);
    if (fallbackSuccess) {
      await kvSet("content:version", Date.now().toString());
      const cacheKey = `section-${pageId}-${sectionName}`;
      cache.delete(cacheKey);
      cache.delete(`sections-${pageId}`);
      serverContentVersion = null;
      saveCache();
    }
    return fallbackSuccess;
  } catch (error) {
    // Last resort: direct DB
    try {
      const sectionKey = `section:${pageId}:${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
      const success = await kvSet(sectionKey, content);
      if (success) {
        await kvSet("content:version", Date.now().toString());
        cache.delete(`section-${pageId}-${sectionName}`);
        cache.delete(`sections-${pageId}`);
        serverContentVersion = null; // Force version re-check on next read
        saveCache();
      }
      return success;
    } catch (dbError) {
      return false;
    }
  }
}

// Initialize default content
export async function initializeDefaultContent(accessToken: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    return response.ok;
  } catch (error) {
    return false;
  }
}

// Force clear cache (for admin panel)
export function forceClearCMSCache(): void {
  clearCache();
  // Also reset edge function status and probe promise so it tries again
  resetEdgeFunctionStatus();
  _edgeProbePromise = null;
  // Reset version check debounce so next fetch checks immediately
  _versionCheckPromise = null;
  _versionCheckTimestamp = 0;
}