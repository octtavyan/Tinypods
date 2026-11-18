/**
 * CACHE VERSION SYSTEM
 * 
 * HOW TO USE:
 * Whenever you make structural changes, CMS updates, or important fixes:
 * 1. Increment the APP_VERSION number below
 * 2. Save this file
 * 3. All users will automatically get cache cleared on next visit
 * 
 * WHEN TO INCREMENT:
 * ✅ CMS schema changes
 * ✅ Component structure changes
 * ✅ Image/media updates
 * ✅ Pricing updates
 * ✅ New features
 * ✅ Bug fixes that affect cached data
 */

// 🚀 INCREMENT THIS NUMBER WHEN MAKING CHANGES
export const APP_VERSION = '3.0.0'; // MAJOR: DB seeded with 7132 records - force cache clear to pull live CMS data

const VERSION_KEY = 'tinypods_app_version';

/**
 * Checks app version and clears cache if version changed
 * Call this ONCE on app initialization
 */
export function checkAndClearCache(): boolean {
  try {
    const storedVersion = localStorage.getItem(VERSION_KEY);
    
    // Version mismatch - clear everything!
    if (storedVersion !== APP_VERSION) {
      console.log(`🔄 Version changed: ${storedVersion || 'none'} → ${APP_VERSION}`);
      console.log('🧹 Clearing all cache...');
      
      // Clear localStorage (except auth tokens)
      const authToken = localStorage.getItem('auth_token');
      const supabaseAuth = localStorage.getItem('supabase.auth.token');
      
      localStorage.clear();
      
      // Restore auth tokens
      if (authToken) localStorage.setItem('auth_token', authToken);
      if (supabaseAuth) localStorage.setItem('supabase.auth.token', supabaseAuth);
      
      // Clear sessionStorage
      sessionStorage.clear();
      
      // Store new version
      localStorage.setItem(VERSION_KEY, APP_VERSION);
      
      console.log('✅ Cache cleared successfully!');
      return true; // Cache was cleared
    }
    
    // Version matches - no action needed
    return false;
  } catch (error) {
    console.error('Error checking cache version:', error);
    return false;
  }
}

/**
 * Force clear cache manually (for admin panel)
 */
export function forceClearCache(): void {
  console.log('🧹 Force clearing all cache...');
  
  const authToken = localStorage.getItem('auth_token');
  const supabaseAuth = localStorage.getItem('supabase.auth.token');
  
  localStorage.clear();
  sessionStorage.clear();
  
  if (authToken) localStorage.setItem('auth_token', authToken);
  if (supabaseAuth) localStorage.setItem('supabase.auth.token', supabaseAuth);
  
  localStorage.setItem(VERSION_KEY, APP_VERSION);
  
  console.log('✅ Cache force cleared!');
}

/**
 * Get current app version
 */
export function getAppVersion(): string {
  return APP_VERSION;
}

/**
 * Get stored version
 */
export function getStoredVersion(): string | null {
  return localStorage.getItem(VERSION_KEY);
}