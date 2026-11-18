/**
 * Image cache utilities to prevent browser caching issues
 */

// Add a cache-busting query parameter to image URLs
// This forces browsers to fetch fresh images when content is updated
export function addCacheBuster(url: string | undefined): string {
  if (!url) return '';
  
  // Don't add cache buster to data URLs, SVGs, or already parameterized URLs
  if (url.startsWith('data:') || url.startsWith('blob:') || url.includes('?v=')) {
    return url;
  }
  
  // Add a timestamp parameter to force cache refresh
  // Use a shorter timestamp (minutes) so the same image uses same URL within a minute
  const cacheKey = Math.floor(Date.now() / 60000); // Changes every minute
  const separator = url.includes('?') ? '&' : '?';
  
  return `${url}${separator}v=${cacheKey}`;
}

// For admin/CMS: add a strong cache buster that changes on every load
// This ensures admins always see the latest uploaded images
export function addStrongCacheBuster(url: string | undefined): string {
  if (!url) return '';
  
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  
  const cacheKey = Date.now();
  const separator = url.includes('?') ? '&' : '?';
  
  return `${url}${separator}cb=${cacheKey}`;
}

// Clear browser cache for a specific image (by reloading it)
export function clearImageCache(url: string): void {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return;
  }
  
  // Create a temporary image to force browser to re-fetch
  const img = new Image();
  img.src = addStrongCacheBuster(url);
}
