import { useEffect } from 'react';

/**
 * Resource Hints Component
 * Preloads critical resources to optimize initial page load
 * - Preconnect to Supabase for faster API + image loading
 * - Preload cached hero image so it starts downloading before React even renders
 * - DNS prefetch for external services
 */
export function ResourceHints() {
  useEffect(() => {
    const cleanupLinks: HTMLLinkElement[] = [];
    
    // Preconnect to Supabase storage for faster image loading
    const supabaseLink = document.createElement('link');
    supabaseLink.rel = 'preconnect';
    supabaseLink.href = 'https://dxmhvjyiuidbtwamsuqv.supabase.co';
    document.head.appendChild(supabaseLink);
    cleanupLinks.push(supabaseLink);

    // DNS prefetch for potential external services
    const dnsPrefetch = document.createElement('link');
    dnsPrefetch.rel = 'dns-prefetch';
    dnsPrefetch.href = 'https://dxmhvjyiuidbtwamsuqv.supabase.co';
    document.head.appendChild(dnsPrefetch);
    cleanupLinks.push(dnsPrefetch);

    // Preload cached hero image — starts downloading immediately, before CMS data loads
    try {
      const cachedRaw = localStorage.getItem('tinypods_hero_images');
      if (cachedRaw) {
        const cachedUrls: string[] = JSON.parse(cachedRaw);
        if (cachedUrls.length > 0 && cachedUrls[0]) {
          const heroPreload = document.createElement('link');
          heroPreload.rel = 'preload';
          heroPreload.as = 'image';
          heroPreload.href = cachedUrls[0];
          heroPreload.fetchPriority = 'high';
          document.head.appendChild(heroPreload);
          cleanupLinks.push(heroPreload);
          console.log('🚀 Hero image preload injected:', cachedUrls[0].substring(0, 80) + '...');
        }
      }
    } catch {}

    return () => {
      cleanupLinks.forEach(link => {
        try { document.head.removeChild(link); } catch {}
      });
    };
  }, []);

  return null; // This component doesn't render anything
}