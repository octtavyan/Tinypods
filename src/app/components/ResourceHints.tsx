import { useEffect } from 'react';

// Must match the constant in LandingPage.tsx
const HARDCODED_HERO_IMAGE = 'https://dxmhvjyiuidbtwamsuqv.supabase.co/storage/v1/object/public/media/cms/1772783856746_hvyixe_26.webp';

/**
 * Resource Hints Component
 * Preloads critical resources to optimize initial page load
 * - Preconnect to Supabase for faster API + image loading
 * - Preload cached hero image so it starts downloading before React even renders
 * - Falls back to hardcoded hero URL for first-time visitors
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

    // Preload hero image — starts downloading immediately, before CMS data loads
    // Priority: localStorage cache → hardcoded fallback
    let heroUrl: string | null = null;
    try {
      const cachedRaw = localStorage.getItem('tinypods_hero_images');
      if (cachedRaw) {
        const cachedUrls: string[] = JSON.parse(cachedRaw);
        if (cachedUrls.length > 0 && cachedUrls[0]) {
          heroUrl = cachedUrls[0];
        }
      }
    } catch {}

    // Fallback to hardcoded URL for first-time visitors
    if (!heroUrl && HARDCODED_HERO_IMAGE && HARDCODED_HERO_IMAGE.length > 80) {
      heroUrl = HARDCODED_HERO_IMAGE;
    }

    if (heroUrl) {
      const heroPreload = document.createElement('link');
      heroPreload.rel = 'preload';
      heroPreload.as = 'image';
      heroPreload.href = heroUrl;
      heroPreload.fetchPriority = 'high';
      document.head.appendChild(heroPreload);
      cleanupLinks.push(heroPreload);
    }

    return () => {
      cleanupLinks.forEach(link => {
        try { document.head.removeChild(link); } catch {}
      });
    };
  }, []);

  return null; // This component doesn't render anything
}