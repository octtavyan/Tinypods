import visualCopy from "../content/visual-copy.json";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { localize } from "../utils/siteLocale";
import { useState, useEffect, useMemo, useRef } from "react";
import { getLocalizedContent, warmupEdgeFunction, getPageSections } from "../utils/cms-data";
import svgPaths from "../imports/svg-sk9fwd17qf";
import { ModelsSection } from "./ModelsSection";
import { useRo } from "../utils/autoTranslate";
import { HOME } from "../content/copy";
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
  // Let the architecture remain visible; only the edges behind text need strong contrast.
  return <div className="absolute inset-0 pointer-events-none" data-name="shade" style={{ backgroundImage: "linear-gradient(180deg,rgba(0,0,0,.62),transparent 25%,transparent 42%,rgba(0,0,0,.84) 100%),linear-gradient(90deg,rgba(0,0,0,.35),transparent 80%)" }} />;
}
function Frame51({count,index,paused,onPrev,onNext,onToggle}:{count:number;index:number;paused:boolean;onPrev:()=>void;onNext:()=>void;onToggle:()=>void}) {
  const { locale } = useLanguage();
  const t=visualCopy[locale];
  const { openQuote } = useQuote();
  const buttonClass="grid place-items-center w-11 h-11 rounded-full border border-white/60 text-white bg-black/20 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  return (
    <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] pt-28 pb-14 sm:pb-20 lg:pb-24 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[800px] min-w-0 text-white">
        <h1 className="font-['Manrope','Inter',sans-serif] font-medium tracking-[-0.05em] text-[clamp(2.6rem,6.3vw,6.2rem)] leading-[1.03] break-words max-w-[760px]">{t.title}</h1>
        <p className="font-['Inter',sans-serif] mt-5 sm:mt-6 text-[16px] sm:text-[18px] leading-[1.65] max-w-[565px] text-white/90">{t.intro}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={"/models?lang="+locale} onClick={(e)=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();goTo("/models");}} className="font-['Inter',sans-serif] inline-flex items-center gap-2 justify-center min-h-[48px] rounded-full bg-white text-[#202321] hover:bg-[#F5F4EF] px-6 py-3 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{t.browse}<ArrowUpRight className="w-4 h-4" aria-hidden /></a>
          <button type="button" onClick={()=>openQuote()} className="font-['Inter',sans-serif] inline-flex items-center justify-center min-h-[48px] rounded-full border border-white/70 text-white bg-black/15 hover:bg-white/10 px-6 py-3 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{t.configure}</button>
        </div>
      </div>
      {count>1&&<div className="flex items-center gap-2 shrink-0 self-start md:self-end md:mr-14 text-white">
        <span className="text-sm tabular-nums mr-1" aria-hidden>{String(index+1).padStart(2,'0')} / {String(count).padStart(2,'0')}</span>
        <button type="button" aria-label={t.previous} onClick={onPrev} className={buttonClass}><ChevronLeft className="w-5 h-5" aria-hidden /></button>
        <button type="button" aria-label={paused?t.play:t.pause} onClick={onToggle} className={buttonClass}>{paused?<Play className="w-4 h-4" aria-hidden/>:<Pause className="w-4 h-4" aria-hidden/>}</button>
        <button type="button" aria-label={t.next} onClick={onNext} className={buttonClass}><ChevronRight className="w-5 h-5" aria-hidden /></button>
      </div>}
    </div>
  );
}

function Section({ content, onConfigureClick }: { content: HeroContent; onConfigureClick: () => void }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [lastVisible,setLastVisible] = useState(0);
  const [imagesLoaded, setImagesLoaded] = useState<Set<number>>(new Set());
  const [firstImageReady, setFirstImageReady] = useState(false);
  const [paused,setPaused] = useState(()=>typeof window!=='undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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

  useEffect(()=>{if(imagesLoaded.has(currentImageIndex))setLastVisible(currentImageIndex);},[currentImageIndex,imagesLoaded]);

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
    if (images.length <= 1 || !firstImageReady || paused) return;
    
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [images.length, firstImageReady, paused]);

  return (
    <div className="relative flex items-end min-h-[88svh] sm:min-h-[92svh] overflow-hidden w-full bg-[#202321]" data-name="section">
      {/* Background Images - Only render when loaded */}
      <div className="absolute inset-0 w-full h-full bg-black" data-name="Image_upscale01">
        {images.map((img, index) => {
          // Only render current image and next image
          const nextIndex = (currentImageIndex + 1) % images.length;
          const visibleIndex=imagesLoaded.has(currentImageIndex)?currentImageIndex:lastVisible;
          const shouldRender = index === currentImageIndex || index === nextIndex || index === visibleIndex;
          const isLoaded = imagesLoaded.has(index);
          
          if (!shouldRender) return null;
          
          return (
            <img 
              key={`${index}-${img}`}
              alt="" 
              loading={index === 0 ? "eager" : "lazy"}
              fetchpriority={index === 0 ? "high" : "low"}
              decoding={index === 0 ? "sync" : "async"}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-1000 motion-reduce:transition-none ${
                index === visibleIndex && isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              src={img}
              onLoad={()=>setImagesLoaded(prev=>prev.has(index)?prev:new Set(prev).add(index))}
            />
          );
        })}
      </div>
      
      {/* Shade Overlay */}
      <Shade />
      
      <Frame51 count={images.length} index={currentImageIndex} paused={paused} onPrev={()=>{setPaused(true);setCurrentImageIndex(i=>(i-1+images.length)%images.length);}} onNext={()=>{setPaused(true);setCurrentImageIndex(i=>(i+1)%images.length);}} onToggle={()=>setPaused(p=>!p)} />
    </div>
  );
}

export function LandingPage({ onAdminClick }: { onAdminClick?: () => void }) {
  const { t, language , locale} = useLanguage();
  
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
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      {/* Desktop Sticky Configure Button - Positioned above WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>
      
      {/* Contact Modal - prices loaded internally via ModelPricesContext */}
      <ContactFormSwitch 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}