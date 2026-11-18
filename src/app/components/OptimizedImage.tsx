import { useState, useEffect, useRef } from 'react';

interface OptimizedImageProps {
  src: string | string[];
  alt: string;
  className?: string;
  priority?: boolean; // Load immediately for above-the-fold images
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  onLoad?: () => void;
  loading?: 'lazy' | 'eager';
  sizes?: string;
  blurColor?: string; // Background color while loading
  preload?: boolean; // Preload in <head> for critical images
}

export function OptimizedImage({
  src,
  alt,
  className = '',
  priority = false,
  objectFit = 'cover',
  onLoad,
  loading,
  sizes,
  blurColor,
  preload = false
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const [error, setError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const preloadLinkRef = useRef<HTMLLinkElement | null>(null);

  // Get the first image if src is an array
  const imageSrc = Array.isArray(src) ? src[0] : src;

  // Optimize Supabase images with resize and quality parameters
  const optimizeImageUrl = (url: string): string => {
    if (!url) return '';
    
    // Supabase Storage optimization
    if (url.includes('supabase.co/storage')) {
      const urlObj = new URL(url);
      // Add resize parameters for better performance
      urlObj.searchParams.set('width', '1920'); // Max width
      urlObj.searchParams.set('quality', '90'); // Higher quality (90%)
      urlObj.searchParams.set('format', 'webp'); // Modern format
      // Add cache control hint (browser will cache aggressively)
      urlObj.searchParams.set('t', '1'); // Cache buster version
      return urlObj.toString();
    }
    
    return url;
  };

  // Preload critical images in <head> for faster loading
  useEffect(() => {
    if (!preload || !imageSrc || preloadLinkRef.current) return;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = optimizeImageUrl(imageSrc);
    if (sizes) link.setAttribute('imagesizes', sizes);
    link.fetchPriority = 'high';
    
    document.head.appendChild(link);
    preloadLinkRef.current = link;

    return () => {
      if (preloadLinkRef.current) {
        document.head.removeChild(preloadLinkRef.current);
        preloadLinkRef.current = null;
      }
    };
  }, [imageSrc, preload, sizes]);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (priority || !imgRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: '100px', // Start loading 100px before image enters viewport
        threshold: 0.01
      }
    );

    observer.observe(imgRef.current);

    return () => {
      observer.disconnect();
    };
  }, [priority]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setError(true);
    setIsLoaded(true); // Consider it "loaded" to remove skeleton
  };

  // Don't load image until it's in view (unless priority)
  const shouldLoad = isInView || priority;
  const optimizedSrc = shouldLoad && imageSrc ? optimizeImageUrl(imageSrc) : '';

  return (
    <div className={`relative ${className}`} ref={imgRef}>
      {/* Skeleton/Loading placeholder */}
      {!isLoaded && !error && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 animate-pulse" />
      )}
      
      {/* Actual image */}
      {shouldLoad && optimizedSrc && !error && (
        <img
          src={optimizedSrc}
          alt={alt}
          className={`w-full h-full transition-opacity duration-500 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ objectFit }}
          onLoad={handleLoad}
          onError={handleError}
          loading={loading || (priority ? 'eager' : 'lazy')}
          decoding={priority ? 'sync' : 'async'}
          fetchpriority={priority ? 'high' : 'low'}
          sizes={sizes}
        />
      )}
      
      {/* Error fallback */}
      {error && (
        <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
          <div className="text-gray-400 text-sm">Image unavailable</div>
        </div>
      )}
    </div>
  );
}

// Optimized background image component
export function OptimizedBackgroundImage({
  src,
  alt = '',
  className = '',
  priority = false,
  children
}: OptimizedImageProps & { children?: React.ReactNode }) {
  return (
    <div className={`relative ${className}`}>
      <OptimizedImage
        src={src}
        alt={alt}
        className="absolute inset-0 w-full h-full"
        priority={priority}
        objectFit="cover"
      />
      {children && (
        <div className="relative z-10">
          {children}
        </div>
      )}
    </div>
  );
}