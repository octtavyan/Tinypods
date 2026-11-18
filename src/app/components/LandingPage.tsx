import { useState, useEffect, useMemo, useRef } from "react";
import { getLocalizedContent, warmupEdgeFunction, getPageSections } from "../utils/cms-data";
import svgPaths from "../imports/svg-sk9fwd17qf";
import { ModelsSection } from "./ModelsSection";
import { useRo } from "../utils/autoTranslate";
import { useQuote } from "../contexts/QuoteContext";
import { goTo } from "./editorial/ui";
import { FeatureSection } from "./FeatureSection";
import { ImageTextSection } from "./ImageTextSection";
import { ImageOnlySection } from "./ImageOnlySection";
import { ArchitectureSection } from "./ArchitectureSection";
import { DiscoverSection } from "./DiscoverSection";
import { Footer } from "./Footer";
import { HomeEditorial } from "./editorial/HomeEditorial";
import { Header } from "./Header";
import { useLanguage } from "../contexts/LanguageContext";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { Skeleton, SkeletonText, SkeletonHeading } from "./ui/skeleton";
import { getCachedHeroMedia, syncHeroCache } from "../utils/hero-cache";
import type { MediaItem } from "../utils/hero-cache";

interface HeroContent {
  heading: string;
  subheading: string;
  media?: MediaItem[];
  // Legacy support
  image1?: string;
  image2?: string;
}

function Frame44({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="absolute h-[48.4%] left-[26.4%] top-[51.6%] w-[89.6%]" data-name="Vector">
        <svg className="block size-full" fill="none" preserveAspectRatio="xMinYMin meet" viewBox="0 0 209 45">
          <g id="Vector">
            <path d={svgPaths.p3c12b500} fill="var(--fill-0, white)" />
            <path d={svgPaths.p2cc99d00} fill="var(--fill-0, white)" />
            <path d={svgPaths.p2f5a100} fill="var(--fill-0, white)" />
            <path d={svgPaths.p1caafb00} fill="var(--fill-0, white)" />
            <path d={svgPaths.p1decea80} fill="var(--fill-0, white)" />
            <path d={svgPaths.p3d016c80} fill="var(--fill-0, white)" />
            <path d={svgPaths.p174eab00} fill="var(--fill-0, white)" />
            <path d={svgPaths.p37354d00} fill="var(--fill-0, white)" />
          </g>
        </svg>
      </div>
      <div className="absolute h-[80.6%] left-0 top-0 w-[30.2%]" data-name="Vector">
        <svg className="block size-full" fill="none" preserveAspectRatio="xMinYMin meet" viewBox="0 0 71 75">
          <g id="Vector">
            <path d={svgPaths.p22734bf0} fill="#FE4747" />
            <path d={svgPaths.p35883800} fill="#FE4747" />
            <path d={svgPaths.p2c3d0800} fill="#FE4747" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function Shade() {
  return <div className="absolute h-full left-0 top-0 w-full" data-name="shade" style={{ backgroundImage: "linear-gradient(90deg, rgba(0, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.4) 100%), linear-gradient(0deg, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0.4) 5%, rgba(0, 0, 0, 0.15) 10%, rgba(0, 0, 0, 0) 25%), linear-gradient(rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0) 30%)" }} />;
}

function Container() {
  return <div className="bg-gradient-to-t from-[#000000] h-full to-[rgba(0,0,0,0)] w-full" data-name="Container" />;
}

const HERO_COPY = {
  heading: "Modular tiny homes, designed and built in Romania.",
  subheading: "Explore compact modular buildings for garden offices, guest accommodation and everyday living. Choose from Black Star, Bunkie and Nova, then define the finishes, equipment and delivery requirements around your project.",
  primary: "Explore the models",
  secondary: "Request a quote",
};

function Frame51(_props: { heading: string; subheading: string; onConfigureClick: () => void }) {
  const t = useRo(HERO_COPY);
  const { openQuote } = useQuote();
  return (
    <div className="absolute left-0 right-0 top-[30%] sm:top-[32%] md:top-[33%] flex justify-center px-4 sm:px-6 md:px-8">
      <div className="w-full max-w-[1280px] flex flex-col items-start not-italic text-white">
        <h1 className="font-['Manrope','Inter',sans-serif] font-semibold tracking-[-0.025em] text-[36px] sm:text-[48px] md:text-[60px] lg:text-[72px] leading-[1.05] max-w-[960px] break-words">{t.heading}</h1>
        <p className="font-['Inter',sans-serif] mt-5 text-[16px] sm:text-[18px] md:text-[19px] leading-[1.6] max-w-[720px] text-white/85">{t.subheading}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/models" onClick={(e) => { e.preventDefault(); goTo("/models"); }} className="font-['Inter',sans-serif] inline-flex items-center justify-center min-h-[48px] rounded-[8px] bg-white text-[#202321] hover:bg-[#F5F4EF] px-7 py-3 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E]">{t.primary}</a>
          <button type="button" onClick={() => openQuote()} className="font-['Inter',sans-serif] inline-flex items-center justify-center min-h-[48px] rounded-[8px] border border-white/60 text-white hover:bg-white/10 px-7 py-3 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E]">{t.secondary}</button>
        </div>
      </div>
    </div>
  );
}

function Container1({ heading, subheading, onConfigureClick }: { heading: string; subheading: string; onConfigureClick: () => void }) {
  return (
    <div className="absolute h-full left-0 top-0 w-full" data-name="Container">
      <Frame51 heading={heading} subheading={subheading} onConfigureClick={onConfigureClick} />
      {/* Logo removed - now using Header component */}
    </div>
  );
}

function Section({ content, onConfigureClick }: { content: HeroContent; onConfigureClick: () => void }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imagesLoaded, setImagesLoaded] = useState<Set<number>>(new Set());
  const [firstImageReady, setFirstImageReady] = useState(false);
  // Generate cache-busting timestamp once on mount
  const [cacheBuster] = useState(() => Date.now());
  
  // Memoize images array to prevent unnecessary re-renders and slider resets
  const images = useMemo(() => {
    // Build images array from media (new format) or fallback to legacy image1/image2
    let imageList = content.media && content.media.length > 0
      ? content.media
          .filter(m => {
            // Accept items with type starting with 'image/' OR items that have image-like URLs
            const hasImageType = m.type && m.type.startsWith('image/');
            const hasImageUrl = m.url && (
              m.url.includes('.jpg') || 
              m.url.includes('.jpeg') || 
              m.url.includes('.png') || 
              m.url.includes('.webp') ||
              m.url.includes('.gif') ||
              m.url.includes('figma:asset') ||
              m.url.includes('supabase.co/storage')
            );
            return hasImageType || hasImageUrl;
          })
          .map(m => {
            // Add cache-busting parameter for Supabase images
            if (m.url.includes('supabase.co/storage')) {
              return `${m.url}${m.url.includes('?') ? '&' : '?'}v=${cacheBuster}`;
            }
            return m.url;
          })
      : [content.image1, content.image2].filter(img => img);
    
    // REMOVED: No default fallback images - only use CMS images
    // Returns empty array if no CMS images available
    return imageList || [];
  }, [content.media, content.image1, content.image2, cacheBuster]);

  // Aggressively preload first image on mount
  useEffect(() => {
    if (images.length > 0) {
      // Check if image is already cached by the browser (from <link rel="preload">)
      const firstSrc = images[0];
      const firstImg = new Image();
      firstImg.src = firstSrc;
      firstImg.fetchPriority = 'high';
      firstImg.decoding = 'sync';
      
      // If image is already in browser cache, it loads synchronously
      if (firstImg.complete && firstImg.naturalWidth > 0) {
        setImagesLoaded(new Set([0]));
        setFirstImageReady(true);
        return;
      }
      
      firstImg.onload = () => {
        setImagesLoaded(prev => new Set(prev).add(0));
        setFirstImageReady(true);
      };
      firstImg.onerror = () => {
        setFirstImageReady(true); // Show content even if image fails
      };
    }
  }, [images]);

  // Preload next image after first image loads
  useEffect(() => {
    if (!firstImageReady || images.length <= 1) return;
    
    const nextIndex = (currentImageIndex + 1) % images.length;
    if (!imagesLoaded.has(nextIndex)) {
      const img = new Image();
      img.src = images[nextIndex];
      img.onload = () => {
        setImagesLoaded(prev => new Set(prev).add(nextIndex));
      };
    }
  }, [currentImageIndex, images, firstImageReady, imagesLoaded]);

  useEffect(() => {
    if (images.length <= 1 || !firstImageReady) return;
    
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [images.length, firstImageReady]);

  return (
    <div className="min-h-screen h-screen overflow-clip relative w-full" data-name="section">
      {/* Background Images - Only render when loaded */}
      <div className="absolute inset-0 w-full h-full bg-black" data-name="Image_upscale01">
        {images.map((img, index) => {
          // Only render current image and next image
          const nextIndex = (currentImageIndex + 1) % images.length;
          const shouldRender = index === currentImageIndex || index === nextIndex;
          const isLoaded = imagesLoaded.has(index);
          
          if (!shouldRender) return null;
          
          return (
            <img 
              key={`${index}-${img}`}
              alt="" 
              loading={index === 0 ? "eager" : "lazy"}
              fetchpriority={index === 0 ? "high" : "low"}
              decoding={index === 0 ? "sync" : "async"}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-1000 ${
                index === currentImageIndex && isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              src={img}
            />
          );
        })}
      </div>
      
      {/* Shade Overlay */}
      <Shade />
      
      {/* Top Gradient */}
      <div className="absolute top-0 left-0 right-0 h-[20%] flex items-center justify-center">
        <div className="flex-none rotate-[180deg] w-full h-full">
          <Container />
        </div>
      </div>
      
      {/* Content (Logo and Text) - Always visible, loads immediately */}
      <Container1 heading={content.heading} subheading={content.subheading} onConfigureClick={onConfigureClick} />
    </div>
  );
}

export function LandingPage({ onAdminClick }: { onAdminClick?: () => void }) {
  const { t, language } = useLanguage();
  
  // INSTANT LOAD: Use localStorage-cached hero images for immediate render
  const cachedMedia = useMemo(() => getCachedHeroMedia(), []);
  
  const [heroContent, setHeroContent] = useState<HeroContent>({
    heading: language === 'en' ? "modern quality solutions" : "soluții moderne de calitate",
    subheading: language === 'en' ? "design-driven homes for modern life style" : "case cu design pentru un stil de viață modern",
    media: cachedMedia.length > 0 ? cachedMedia : [],
  });
  const [showContactModal, setShowContactModal] = useState(false);
  const [showConfigButton, setShowConfigButton] = useState(false);

  useEffect(() => {
    let isMounted = true;
    
    const loadContent = async () => {
      try {
        // Fire warmup in background — do NOT block hero image loading on it
        warmupEdgeFunction(); // no await — fire and forget
        
        // Load hero section immediately (parallel with warmup)
        const landingSections = await getPageSections("landing-page", [
          "Hero Section",
        ]);
        
        if (!isMounted) return;

        // Update hero content if found (progressive enhancement)
        const heroSection = landingSections.get("Hero Section");
        if (heroSection) {
          const localizedContent = getLocalizedContent(heroSection, language);
          const newMedia = localizedContent.media || [];
          setHeroContent({
            heading: localizedContent.heading || heroContent.heading,
            subheading: localizedContent.subheading || heroContent.subheading,
            media: newMedia,
            image1: localizedContent.image1,
            image2: localizedContent.image2
          });
          
          // Auto-sync hero cache: compares gallery hash,
          // only writes to localStorage if gallery actually changed
          if (newMedia.length > 0) {
            syncHeroCache(newMedia);
          }
        }
        // If no CMS data, hero will continue showing the default fallback content
      } catch (error) {
        // Continue with default content on error
      }
    };

    loadContent();
    
    return () => {
      isMounted = false;
    };
  }, [language]); // Reload when language changes

  // Scroll detection for showing/hiding mobile button
  useEffect(() => {
    const handleScroll = () => {
      // Show button after scrolling down 400px
      if (window.scrollY > 400) {
        setShowConfigButton(true);
      } else {
        setShowConfigButton(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="flex flex-col items-center w-full relative">
      {/* Header with navigation */}
      <Header currentPage="home" onNavigate={(page) => {
        if (page === "admin" && onAdminClick) {
          onAdminClick();
        }
      }} />
      
      <Section 
        key={`hero-${heroContent?.media?.length || 0}-${heroContent?.media?.[0]?.id || 'default'}`}
        content={heroContent || {
          heading: language === 'en' ? "modern quality solutions" : "soluții moderne de calitate",
          subheading: language === 'en' ? "design-driven homes for modern life style" : "case cu design pentru un stil de viață modern",
          media: []
        }} 
        onConfigureClick={() => setShowContactModal(true)}
      />
      <ModelsSection />
      <HomeEditorial />

      {/* Discover Section */}
      <DiscoverSection 
        sectionName="Discover Section"
        defaultContent={{
          heading: "Explore the\nmodels",
          subheading: "MODELS",
          description: "Compare external footprints, layouts and configurations, then request a quote for your project.",
          buttonText: "Discover",
          image: []
        }}
      />

      {/* Footer */}
      <Footer />
      
      {/* Mobile Sticky Configure Button - Shows only when scrolled, with proper spacing from WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      {/* Desktop Sticky Configure Button - Positioned above WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>
      
      {/* Contact Modal - prices loaded internally via ModelPricesContext */}
      <ContactFormSwitch 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}