import { useEffect } from 'react';
import { getHeroFallbackUrl } from '../utils/hero-cache';

/**
 * Resource Hints Component
 * Preloads critical resources to optimize initial page load:
 * - Preconnect to Supabase for faster API + image loading
 * - Preload the hero image so it starts downloading before React renders
 * - Uses the automated hero-cache utility (no manual URL pasting needed)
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
    // Priority: localStorage cache → seed fallback (all managed by hero-cache utility)
    const heroUrl = getHeroFallbackUrl();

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
