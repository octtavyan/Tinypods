import { useState, useEffect, useMemo, useRef } from "react";
import { getLocalizedContent, warmupEdgeFunction, getPageSections } from "../utils/cms-data";
import svgPaths from "../imports/svg-sk9fwd17qf";
import { ModelsSection } from "./ModelsSection";
import { MoveIn8WeeksSection } from "./MoveIn8WeeksSection";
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

function Frame51({ heading, subheading, onConfigureClick }: { heading: string; subheading: string; onConfigureClick: () => void }) {
  const { language } = useLanguage();
  
  return (
    <div className="absolute left-0 right-0 top-[40%] sm:top-[40%] md:top-[40.7%] flex justify-center px-4 sm:px-6 md:px-8">
      <div className="w-full max-w-[1280px] flex flex-col items-start font-['Manrope','Inter',sans-serif] font-medium not-italic text-white">
        {heading ? (
          <p className="relative shrink-0 text-[42px] sm:text-[52px] md:text-[62px] lg:text-[77px] leading-tight sm:leading-tight md:leading-[1.1] max-w-full break-words">{heading}</p>
        ) : (
          <Skeleton className="h-[60px] sm:h-[70px] md:h-[80px] lg:h-[90px] w-full max-w-[800px] bg-white/20" />
        )}
        
        {subheading ? (
          <p className="relative shrink-0 text-[16px] sm:text-[18px] md:text-[20px] lg:text-[23px] leading-normal max-w-full break-words mt-2">{subheading}</p>
        ) : (
          <Skeleton className="h-[24px] sm:h-[26px] md:h-[28px] lg:h-[30px] w-full max-w-[600px] mt-2 bg-white/20" />
        )}
        
        {/* Configure Yours Button - Show skeleton if no content yet */}
        {heading || subheading ? (
          <button
            onClick={onConfigureClick}
            className="mt-6 sm:mt-8 bg-white hover:bg-gray-100 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium px-8 sm:px-12 py-3 sm:py-4 rounded-md text-[14px] sm:text-[16px] transition-all duration-200 hover:scale-105 shadow-lg"
          >
            {language === 'en' ? 'Configure Yours' : 'Configurează'}
          </button>
        ) : (
          <Skeleton className="mt-6 sm:mt-8 h-[50px] w-[200px] bg-white/20 rounded-md" />
        )}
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
      <MoveIn8WeeksSection />
      <HomeEditorial />
      
      {/* Radical Efficiency Section */}
      <FeatureSection 
        sectionName="Radical Efficiency Section"
        defaultContent={{
          heading: "Designed for\nefficient living",
          description: "A compact building envelope helps reduce the space that needs to be heated and cooled. TinyPods combines continuous insulation, high-performance glazing and efficient heating, cooling and ventilation to create comfortable compact spaces for year-round use.",
          image: [],
          feature1: {
            title: "Continuous insulation",
            description: "Closed-cell sprayed polyurethane foam (supplier reference λ ≈ 0.021 W/(m·K)) follows the shape of the structure, limiting gaps in the insulation layer."
          },
          feature2: {
            title: "High-performance windows",
            description: "Insulated Salamander window systems combine multi-chamber profiles, multiple seals and insulated glazing."
          },
          feature3: {
            title: "Compact by design",
            description: "Smaller internal volumes can require less energy to condition than much larger buildings; actual consumption depends on climate, orientation, occupancy and equipment."
          },
          backgroundColor: "#060606",
          textColor: "white"
        }}
      />

      {/* Clean Modern Perfect Section */}
      <ImageTextSection 
        sectionName="Clean Modern Perfect Section"
        priority={true}
        defaultContent={{
          heading: "Clean Modern\nPerfect",
          description: "We spend over 80% of our lives indoors. You deserve a healthy environment, and a well-designed interior with controlled ventilation helps create a comfortable, healthy environment. Discover why it matters.",
          image: []
        }}
      />

      {/* Metal Structure Section */}
      <FeatureSection 
        sectionName="Metal Structure Section"
        defaultContent={{
          heading: "Metal structure\nwith independent chasis",
          description: "Every TinyPod starts with an independent steel base chassis and a lightweight metal structure designed for off-site production and transportation.",
          image: [],
          feature1: {
            title: "Steel structure",
            description: "Independent chassis designed for off-site production and transport."
          },
          feature2: {
            title: "Protected envelope",
            description: "Sheathing, membranes and durable facade finishes protect against weather."
          },
          feature3: {
            title: "High-performance openings",
            description: "Insulated windows and doors provide daylight while limiting heat transfer and air leakage."
          },
          backgroundColor: "#f1f1f1",
          textColor: "#14171c"
        }}
      />

      {/* Air Quality Section - Image only with features at bottom */}
      <ImageOnlySection 
        sectionName="Air Quality Section"
        showFeatures={true}
        defaultContent={{
          image: [],
          feature1: {
            title: "Controlled ventilation",
            description: "Ventilation helps keep indoor air fresh."
          },
          feature2: {
            title: "Daylight",
            description: "Large glazed openings connect the interior with its surroundings."
          },
          feature3: {
            title: "Comfort",
            description: "Insulation and fresh air support restful, comfortable stays."
          }
        }}
      />

      {/* Secure & Intelligent Section */}
      <ImageTextSection 
        sectionName="Secure & Intelligent Section"
        defaultContent={{
          heading: "Secure & Intelligent",
          description: "TINYPODS puts your wellness first. Wide windows link you with the outdoors, innovative lighting and blinds cater to your requirements and is defining the place to call your home",
          image: []
        }}
      />

      {/* Sound Insulation Section - Image with features at bottom */}
      <ImageOnlySection 
        sectionName="Sound Insulation Section"
        showFeatures={true}
        defaultContent={{
          image: [],
          feature1: {
            title: "Amazing sound insulation",
            description: "By design the insulation and top quality windows create complete  tranquillity."
          },
          feature2: {
            title: "AI automations",
            description: "Velux system, AC and smart locks included in turnkey models"
          },
          feature3: {
            title: "Heat recovery ventilation",
            description: "For a healthy environment in wich you do not need to open the windows"
          }
        }}
      />

      {/* Architecture Section */}
      <ArchitectureSection 
        sectionName="Architecture Section"
        defaultContent={{
          heading: "Architecture",
          description: "Complete architectural project with detailed construction structures/installations  for every approval needed by the authorities",
          image1: [],
          image2: [],
          feature1: {
            title: "No classic foundation  needed",
            description: "Our models  can be placed on ground screws. It's faster,  cheaper & reliable"
          },
          feature2: {
            title: "Easily expandable ",
            description: "Different configurations that can be extended in the future"
          },
          feature3: {
            title: "Relocation",
            description: "You need to move someplace else? Why not take your home with you?"
          }
        }}
      />

      {/* Discover Section */}
      <DiscoverSection 
        sectionName="Discover Section"
        defaultContent={{
          heading: "Discover the\nmodels",
          subheading: "DOWNLOAD",
          description: "We have transparent prices and configuration right here",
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