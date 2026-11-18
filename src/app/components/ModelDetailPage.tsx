import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Check, X, Expand } from "lucide-react";
import { SpecList, QuickFact, FACT_ICONS, STEP_ICONS } from "./editorial/SpecBlocks";
import { formatArea } from "./editorial/ui";
import { ModelMosaic } from "./editorial/ModelMosaic";
import { ModelEditorial, profileFor } from "./editorial/ModelEditorial";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { OptimizedImage } from "./OptimizedImage";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import svgPaths from "../imports/svg-8jsx2fn4su";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { useModels } from "../contexts/ModelsContext";
import { Skeleton, SkeletonText, SkeletonHeading, SkeletonImage } from "./ui/skeleton";
import { FullscreenGallery } from "./FullscreenGallery";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface ModelDetailContent {
  name: string;
  baseStructurePrice: string;
  baseStructurePriceVat: string;
  turnkeyPrice: string;
  turnkeyPriceVat: string;
  mainImage?: MediaItem[];
  galleryImages?: MediaItem[];
  specs: string;
  details: string;
  baseStructureTitle: string;
  baseStructureItems: string[];
  turnkeyTitle: string;
  turnkeyItems: string[];
  askForInfoButton: string;
  timelineStep1Title: string;
  timelineStep1Description: string;
  timelineStep2Title: string;
  timelineStep2Description: string;
  timelineStep3Title: string;
  timelineStep3Description: string;
  timelineImage?: MediaItem[];
}

interface ModelDetailPageProps {
  modelId: string;
}

export function ModelDetailPage({ modelId }: ModelDetailPageProps) {
  const { language } = useLanguage();
  const { models } = useModels();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Resolve the incoming modelId (which may be a slug or a detail pageId) to a
  // registry entry so both builtin and admin-added models route/highlight correctly.
  const registryModel = models.find((m) => m.slug === modelId || m.id === modelId);
  const [showContactModal, setShowContactModal] = useState(false);
  // Removed isLoading state - content displays immediately as it loads
  const [showConfigButton, setShowConfigButton] = useState(false);
  const [showFullscreenGallery, setShowFullscreenGallery] = useState(false);
  
  // Determine which menu item should be highlighted based on modelId
  // modelId can be "black-star-detail", "black-star", "blackstar", "bunky-detail", "bunky", "bunkie"
  const getCurrentPage = () => {
    // Prefer the registry slug so the header "Models" dropdown highlights any model.
    if (registryModel) {
      if (registryModel.id === 'black-star-detail') return 'blackstar';
      if (registryModel.id === 'bunky-detail') return 'bunky';
      return registryModel.slug;
    }
    const lowerModelId = modelId.toLowerCase();
    if (lowerModelId.includes('black') || lowerModelId.includes('star')) {
      return 'blackstar';
    } else if (lowerModelId.includes('bunk')) {
      return 'bunky';
    }
    return 'home';
  };
  
  const currentPage = getCurrentPage();

  // Default fallback content function - must be defined before use
  const getDefaultContent = (modelId: string, currentLanguage: string = 'en'): ModelDetailContent => {
    const isBlackstar = modelId === 'black-star';
    return {
      name: isBlackstar ? 'Blackstar' : 'Bunky',
      baseStructurePrice: isBlackstar ? '€16,529' : '€12,000',
      baseStructurePriceVat: isBlackstar ? '€20,000' : '€14,520',
      turnkeyPrice: isBlackstar ? '€24,793' : '€18,000',
      turnkeyPriceVat: isBlackstar ? '€30,000' : '€21,780',
      specs: isBlackstar 
        ? `24 m² external footprint - 3.2 × 7.5 m, main level + loft. Wide and tall enough to feel spacious\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of λ~0.021 W/(m.K)`
        : `19.2 m² external footprint - 3.2 × 6 m, single level. Compact and efficient\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of λ~0.021 W/(m.K)`,
      details: isBlackstar
        ? `18.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamanader GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany`
        : `12.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamanader GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany`,
      baseStructureTitle: 'Base structure',
      baseStructureItems: [
        'Metal chassis and walls',
        'Close cell foam insulation',
        'Electrical and plumbing',
        'Salamander tri-panel anti-reflective windows',
        'OSB interior finish'
      ],
      turnkeyTitle: 'Turnkey',
      turnkeyItems: [
        'Turnkey',
        'Metal chassis and walls',
        'Close cell foam insulation',
        'Electrical and plumbing',
        'Salamander tri-panel anti-reflective windows',
        'OSB interior finish',
        'Fully equipped bathroom',
        'MDF walls',
        'AC/Boiler with wifi',
        'Interior/exterior lights and outlets',
        'Laminated Floors',
        'Additional Velux windows are available'
      ],
      askForInfoButton: currentLanguage === 'en' ? 'Ask for more info' : 'Solicită mai multe informații',
      timelineStep1Title: currentLanguage === 'en' ? 'Prefabrication' : 'Prefabricare',
      timelineStep1Description: currentLanguage === 'en' ? 'Built with precision in 60 days' : 'Construit cu precizie în 60 de zile',
      timelineStep2Title: currentLanguage === 'en' ? 'Transport' : 'Transport',
      timelineStep2Description: currentLanguage === 'en' ? 'Delivered to you in 2 days.' : 'Livrat în 2 zile.',
      timelineStep3Title: currentLanguage === 'en' ? 'Delivery' : 'Livrare',
      timelineStep3Description: currentLanguage === 'en' ? 'Ready to move-in in 3 days.' : 'Gata de mutare în 3 zile.',
      galleryImages: [],
      mainImage: [],
      timelineImage: []
    };
  };

  // Initialize with defaults so the page renders INSTANTLY — CMS data upgrades in background
  const [content, setContent] = useState<ModelDetailContent>(getDefaultContent(modelId, language));
  const [galleryImages, setGalleryImages] = useState<MediaItem[]>([]);
  
  // Load model content from Supabase on mount and language change
  useEffect(() => {
    let isMounted = true;
    
    const loadContent = async () => {
      try {
        // Resolve the CMS detail pageId. The registry is the source of truth;
        // fall back to the legacy map / raw modelId for safety.
        const pageIdMap: Record<string, string> = {
          'black-star': 'black-star-detail',
          'bunky': 'bunky-detail'
        };

        const pageId = registryModel?.id || pageIdMap[modelId] || modelId;
        
        // Only load current model section - prices loaded by shared context
        const currentModelSection = await getSection(pageId, 'Model Details');
        
        if (!isMounted) return;
        
        if (currentModelSection) {
          // Get localized content
          const localizedContent = getLocalizedContent(currentModelSection, language);
          
          setContent(localizedContent as ModelDetailContent);
          
          // Set gallery images
          if (localizedContent.galleryImages) {
            setGalleryImages(localizedContent.galleryImages);
          }
        }
        // If no CMS data, defaults are already showing
      } catch (err) {
        // Defaults are already showing — no action needed
      }
    };

    loadContent();
    
    return () => {
      isMounted = false;
    };
  }, [modelId, language, registryModel?.id]);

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

  const Logo = () => (
    <div className="h-[92.144px] relative w-[232.485px]">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 233 93">
        <g clipPath="url(#clip0_10_2435)">
          <g>
            <path d={svgPaths.p31936080} fill="#060606" />
            <path d={svgPaths.p1d3a04c0} fill="#060606" />
            <path d={svgPaths.p68d0300} fill="#060606" />
            <path d={svgPaths.p1fa1a100} fill="#060606" />
            <path d={svgPaths.p2ef36800} fill="#060606" />
            <path d={svgPaths.p14d30180} fill="#060606" />
            <path d={svgPaths.p99c4c00} fill="#060606" />
            <path d={svgPaths.p36d0eb00} fill="#060606" />
          </g>
          <g>
            <path d={svgPaths.p22734bf0} fill="#FE4747" />
            <path d={svgPaths.p35883800} fill="#FE4747" />
            <path d={svgPaths.p2c3d0800} fill="#FE4747" />
          </g>
        </g>
        <defs>
          <clipPath id="clip0_10_2435">
            <rect fill="white" height="92.1439" width="232.485" />
          </clipPath>
        </defs>
      </svg>
    </div>
  );

  const currentImage = galleryImages[currentImageIndex] || galleryImages[0];
  
  const handleThumbnailClick = (index: number) => {
    setCurrentImageIndex(index);
  };

  const handlePreviousImage = () => {
    if (galleryImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (galleryImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1));
  };

  // Touch swipe support for main image
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);

  const handleMainImageTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    touchMoveRef.current = null;
    setSwipeOffset(0);
  }, []);

  const handleMainImageTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1 || !touchStartRef.current) return;
    const touch = e.touches[0];
    touchMoveRef.current = { x: touch.clientX, y: touch.clientY };
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    // Only track horizontal swipes (not vertical scrolling)
    if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 10) {
      e.preventDefault();
      setSwipeOffset(dx);
    }
  }, []);

  const handleMainImageTouchEnd = useCallback(() => {
    const start = touchStartRef.current;
    const end = touchMoveRef.current;
    
    if (start && end && galleryImages.length > 1) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const elapsed = Date.now() - start.time;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      
      const SWIPE_THRESHOLD = 50;
      const isQuickSwipe = elapsed < 300 && absDx > 30;
      
      if ((absDx > SWIPE_THRESHOLD || isQuickSwipe) && absDx > absDy * 1.2) {
        if (dx < 0) {
          handleNextImage();
        } else {
          handlePreviousImage();
        }
      }
    }
    
    touchStartRef.current = null;
    touchMoveRef.current = null;
    setSwipeOffset(0);
  }, [galleryImages.length, handleNextImage, handlePreviousImage]);

  // Removed dead code: toggleConfig, handleAskForInfo, handleFormSubmit
  // ContactModal now handles all form logic internally

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <Header currentPage={currentPage} />
      
      {/* Title band (dark so the transparent header stays legible) */}
      <div className="bg-[#202321] pt-[120px] pb-24 sm:pb-32">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="font-['Inter',sans-serif] text-[12px] tracking-[0.18em] uppercase font-medium mb-4 text-white/60">TINYPODS</p>
            <h1 className="font-['Manrope','Poppins',sans-serif] font-semibold tracking-[-0.025em] leading-[1.04] text-[44px] sm:text-[64px] lg:text-[80px] text-white">{content.name}</h1>
          </div>
          <div className="sm:text-right">
            <p className="font-['Manrope','Poppins',sans-serif] text-[28px] sm:text-[34px] font-semibold text-white leading-tight">{content.baseStructurePriceVat}</p>
            <p className="font-['Inter',sans-serif] text-[14px] text-white/60">{language === 'en' ? 'Base structure (VAT included)' : 'Structură de bază (TVA inclus)'}</p>
          </div>
        </div>
      </div>

      {/* Light details area */}
      <div className="bg-[#F5F4EF] pb-16 sm:pb-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
          <div className="-mt-16 sm:-mt-24 relative">
            <ModelMosaic images={galleryImages} alt={content.name} />
          </div>

          {/* Quick facts */}
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <QuickFact icon={FACT_ICONS.Ruler} label={language === 'en' ? 'Floor area' : 'Suprafață'} value={formatArea(registryModel?.size)} />
            <QuickFact icon={FACT_ICONS.Move} label={language === 'en' ? 'Dimensions' : 'Dimensiuni'} value={registryModel?.dimensions} />
            <QuickFact icon={FACT_ICONS.Users} label={language === 'en' ? 'Capacity' : 'Capacitate'} value={profileFor(registryModel?.slug || '').capacity && language === 'en' ? profileFor(registryModel?.slug || '').capacity : undefined} />
            <div className="flex items-center">
              <button
                onClick={() => setShowContactModal(true)}
                className="w-full min-h-[64px] bg-[#202321] hover:bg-[#383c39] text-white font-['Inter',sans-serif] px-8 rounded-2xl text-[15px] font-medium transition-colors"
              >
                {language === 'en' ? 'Configure Yours' : 'Configurează'}
              </button>
            </div>
          </div>

          {/* Specs */}
          <div className="mt-16 sm:mt-24">
            <p className="font-['Inter',sans-serif] text-[12px] tracking-[0.18em] uppercase font-medium mb-5 text-[#B9784E]">
              {language === 'en' ? 'Technical specifications' : 'Specificații tehnice'}
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">
              <div>
                <h2 className="font-['Manrope','Poppins',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{language === 'en' ? 'Dimensions & structure' : 'Dimensiuni & structură'}</h2>
                <SpecList text={content.specs} />
              </div>
              <div>
                <h2 className="font-['Manrope','Poppins',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{language === 'en' ? 'Features & equipment' : 'Caracteristici & echipamente'}</h2>
                <SpecList text={content.details} />
              </div>
              <div>
                <h2 className="font-['Manrope','Poppins',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{language === 'en' ? 'Available configurations' : 'Configurații disponibile'}</h2>
                <div className="space-y-4">
                  {[[content.baseStructureTitle, content.baseStructurePriceVat, content.baseStructureItems], [content.turnkeyTitle, content.turnkeyPriceVat, content.turnkeyItems]].map(([title, price, items]: any) => (
                    <div key={title} className="bg-white border border-[#202321]/10 rounded-2xl p-6">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-['Manrope','Poppins',sans-serif] text-[19px] font-semibold text-[#202321]">{title}</p>
                        <p className="font-['Manrope','Poppins',sans-serif] text-[17px] font-medium text-[#B9784E]">{price}</p>
                      </div>
                      <p className="font-['Inter',sans-serif] text-[12px] text-[#73766F] mb-3">{language === 'en' ? 'VAT included' : 'TVA inclus'}</p>
                      <ul className="space-y-1.5">
                        {(items || []).filter((t: string) => t !== title).slice(0, 12).map((t: string) => (
                          <li key={t} className="flex gap-2.5 font-['Inter',sans-serif] text-[14px] text-[#4a4d48]"><Check className="w-4 h-4 mt-0.5 shrink-0 text-[#A8B2A0]" aria-hidden />{t}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-white">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-16 sm:py-24">
          {content.timelineImage && content.timelineImage[0] && (
            <div className="h-[260px] sm:h-[460px] rounded-[20px] sm:rounded-[28px] overflow-hidden mb-12 sm:mb-16">
              <ImageWithFallback src={content.timelineImage[0].url} alt="Timeline" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[[content.timelineStep1Title, content.timelineStep1Description], [content.timelineStep2Title, content.timelineStep2Description], [content.timelineStep3Title, content.timelineStep3Description]].map(([t, d], i) => {
              const Icon = STEP_ICONS[i];
              return (
                <div key={i} className="border-t border-[#202321]/15 pt-6">
                  <span className="w-11 h-11 rounded-full bg-[#F5F4EF] text-[#B9784E] flex items-center justify-center mb-4"><Icon className="w-5 h-5" aria-hidden /></span>
                  <p className="font-['Manrope','Poppins',sans-serif] text-[22px] font-semibold text-[#202321]">{t}</p>
                  <p className="font-['Inter',sans-serif] text-[16px] leading-[1.7] text-[#4a4d48] mt-2">{d}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ModelEditorial
        slug={registryModel?.slug || (modelId.toLowerCase().includes("bunk") ? "bunky" : "black-star")}
        name={content.name}
        size={registryModel?.size}
        dimensions={registryModel?.dimensions}
        description={registryModel?.descriptionEn}
      />

      {/* Footer */}
      <Footer />
      
      {/* Mobile Sticky Configure Button - Shows only when scrolled, with proper spacing from WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      {/* Desktop Sticky Configure Button - Positioned above WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>
      
      {/* Contact Modal - prices loaded internally via ModelPricesContext */}
      <ContactFormSwitch 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        preselectedModel={content?.name || 'Bunky'}
        preselectedConfig={undefined}
      />

      {/* Fullscreen Gallery Lightbox */}
      <FullscreenGallery
        images={galleryImages}
        initialIndex={currentImageIndex}
        isOpen={showFullscreenGallery}
        onClose={() => setShowFullscreenGallery(false)}
      />
    </div>
  );
}