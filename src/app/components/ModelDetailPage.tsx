import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Check, X, Expand } from "lucide-react";
import { ModelEditorial } from "./editorial/ModelEditorial";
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
      
      {/* Hero Section */}
      <div className="bg-[#060606] pt-[120px] pb-[60px] sm:pb-[100px]">{/* Added pt for header spacing */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          {/* Title and Price */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full mb-[25px] sm:mb-[35px] gap-4">
            <div className="flex items-center gap-4">
              {/* Back Arrow - Removed since header handles navigation */}
              {content ? (
                <h1 className="font-['Poppins:Medium',sans-serif] text-[48px] sm:text-[77px] leading-tight text-white">
                  {content.name}
                </h1>
              ) : (
                <SkeletonHeading className="h-[60px] sm:h-[77px] w-[300px] bg-white/20" />
              )}
            </div>
            <div className="text-left sm:text-right">
              {content ? (
                <>
                  <p className="font-['Poppins:Light',sans-serif] text-[28px] sm:text-[34.104px] leading-tight text-white">
                    {content.baseStructurePriceVat}
                  </p>
                  <p className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[23.04px] text-[#9d9d9d]">
                    Base structure (VAT included)
                  </p>
                </>
              ) : (
                <div className="space-y-2">
                  <Skeleton className="h-[34px] w-[150px] bg-white/20" />
                  <Skeleton className="h-[20px] w-[200px] bg-white/10" />
                </div>
              )}
            </div>
          </div>

          {/* Main Image */}
          <div className="w-full mb-[25px] sm:mb-[35px]">
            <div
              className="h-[408px] sm:h-[612px] lg:h-[815px] w-full overflow-hidden rounded-lg relative bg-gray-800 group"
              onTouchStart={handleMainImageTouchStart}
              onTouchMove={handleMainImageTouchMove}
              onTouchEnd={handleMainImageTouchEnd}
            >
              {galleryImages.length === 0 ? (
                <SkeletonImage className="w-full h-full bg-gray-700 rounded-none" />
              ) : currentImage ? (
                <img
                  src={currentImage.url}
                  alt={content?.name || 'Model'}
                  className="w-full h-full object-cover cursor-pointer select-none"
                  loading="eager"
                  draggable={false}
                  onDoubleClick={() => setShowFullscreenGallery(true)}
                  style={{
                    transform: swipeOffset !== 0 ? `translateX(${swipeOffset}px)` : undefined,
                    transition: 'none',
                  }}
                />
              ) : (
                <div className="w-full h-full bg-gray-800 flex items-center justify-center text-white">
                  <p>Image unavailable</p>
                </div>
              )}
              
              {/* Navigation Arrows - Only show if there are multiple images */}
              {galleryImages.length > 1 && (
                <>
                  {/* Left Arrow - Always visible */}
                  <button
                    onClick={handlePreviousImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-6 h-6 text-white" />
                  </button>

                  {/* Right Arrow - Always visible */}
                  <button
                    onClick={handleNextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-6 h-6 text-white" />
                  </button>

                  {/* Image Counter */}
                  <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-sm font-['Poppins:Regular',sans-serif]">
                    {currentImageIndex + 1} / {galleryImages.length}
                  </div>
                </>
              )}

              {/* Expand / Fullscreen Button - always visible */}
              {galleryImages.length > 0 && (
                <button
                  onClick={() => setShowFullscreenGallery(true)}
                  className="absolute top-4 right-4 w-11 h-11 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110"
                  aria-label="Open fullscreen gallery"
                >
                  <Expand className="w-5 h-5 text-white" />
                </button>
              )}
            </div>

            {/* Gallery Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="relative mt-4">
                <div 
                  id="thumbnail-scroll"
                  className="flex gap-[5px] overflow-x-auto pb-2 scroll-smooth"
                  style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#666 transparent'
                  }}
                >
                  <style>
                    {`
                      #thumbnail-scroll::-webkit-scrollbar {
                        height: 4px;
                      }
                      #thumbnail-scroll::-webkit-scrollbar-track {
                        background: transparent;
                      }
                      #thumbnail-scroll::-webkit-scrollbar-thumb {
                        background: #666;
                        border-radius: 2px;
                      }
                      #thumbnail-scroll::-webkit-scrollbar-thumb:hover {
                        background: #888;
                      }
                    `}
                  </style>
                  {galleryImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => handleThumbnailClick(index)}
                      className={`flex-shrink-0 h-[100px] sm:h-[151px] w-[140px] sm:w-[213px] rounded overflow-hidden transition-all ${
                        currentImageIndex === index
                          ? "ring-4 ring-white scale-105"
                          : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <ImageWithFallback
                        src={image.url}
                        alt={`${content.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                {/* Swipe hint */}
                <p className="text-center text-[#9d9d9d] font-['Poppins:Regular',sans-serif] text-[13px] mt-3">
                  {language === 'ro' ? '← Glisează pentru mai multe imagini →' : '← Swipe for more images →'}
                </p>
              </div>
            )}
          </div>

          {/* Configure Yours CTA Button */}
          <div className="w-full flex justify-center mt-8 mb-12">
            <button
              onClick={() => setShowContactModal(true)}
              className="bg-white hover:bg-gray-100 text-[#060606] font-['Poppins:Medium',sans-serif] px-12 py-4 rounded-md text-[16px] transition-all duration-200 hover:scale-105 shadow-lg"
            >
              {language === 'en' ? 'Configure Yours' : 'Configurează'}
            </button>
          </div>

          {/* Specs Section - 3 Columns */}
          <div className="w-full max-w-[1206px] mx-auto">
            <div className="mb-6">
              <h2 className="font-['Poppins:Medium',sans-serif] text-[18px] leading-[21.504px] text-white">
                {language === 'en' ? 'Technical Specifications' : 'Specificații Tehnice'}
              </h2>
            </div>

            {content ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Column 1: Basic Specs */}
                <div>
                  <h3 className="font-['Poppins:Medium',sans-serif] text-[16px] leading-[21.504px] text-white mb-4">
                    {language === 'en' ? 'Dimensions & Structure' : 'Dimensiuni & Structură'}
                  </h3>
                  <div className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[21.504px] text-[#888888] space-y-4 whitespace-pre-wrap">
                    {content.specs}
                  </div>
                </div>

                {/* Column 2: Details */}
                <div>
                  <h3 className="font-['Poppins:Medium',sans-serif] text-[16px] leading-[21.504px] text-white mb-4">
                    {language === 'en' ? 'Features & Equipment' : 'Caracteristici & Echipamente'}
                  </h3>
                  <div className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[21.504px] text-[#888888] space-y-4 whitespace-pre-wrap">
                    {content.details}
                  </div>
                </div>

                {/* Column 3: Configuration Options */}
                <div>
                  <h3 className="font-['Poppins:Medium',sans-serif] text-[16px] leading-[21.504px] text-white mb-4">
                    {language === 'en' ? 'Available Configurations' : 'Configurații Disponibile'}
                  </h3>
                  <div className="space-y-4">
                    {/* Base Structure */}
                    <div className="border border-white/20 rounded-lg p-4">
                      <p className="font-['Poppins:Medium',sans-serif] text-[16px] text-white mb-2">
                        {content.baseStructureTitle}
                      </p>
                      <p className="font-['Poppins:Regular',sans-serif] text-[14px] text-[#888888] mb-1">
                        {content.baseStructurePriceVat} <span className="text-xs">(VAT included)</span>
                      </p>
                    </div>

                    {/* Turnkey */}
                    <div className="border border-white/20 rounded-lg p-4">
                      <p className="font-['Poppins:Medium',sans-serif] text-[16px] text-white mb-2">
                        {content.turnkeyTitle}
                      </p>
                      <p className="font-['Poppins:Regular',sans-serif] text-[14px] text-[#888888] mb-1">
                        {content.turnkeyPriceVat} <span className="text-xs">(VAT included)</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <div className="space-y-4">
                  <Skeleton className="h-6 w-48 bg-white/20" />
                  <SkeletonText className="bg-white/10" />
                  <SkeletonText className="bg-white/10" />
                  <SkeletonText className="w-5/6 bg-white/10" />
                </div>
                <div className="space-y-4">
                  <Skeleton className="h-6 w-48 bg-white/20" />
                  <SkeletonText className="bg-white/10" />
                  <SkeletonText className="bg-white/10" />
                  <SkeletonText className="w-5/6 bg-white/10" />
                </div>
                <div className="space-y-4">
                  <Skeleton className="h-6 w-48 bg-white/20" />
                  <Skeleton className="h-32 w-full bg-white/10 rounded-lg" />
                  <Skeleton className="h-32 w-full bg-white/10 rounded-lg" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timeline Section */}
      <div className="bg-white px-4 sm:px-[80px] py-[60px] sm:py-[100px]">
        <div className="max-w-[1136px] mx-auto">
          {/* Main Timeline Image */}
          <div className="bg-black h-[300px] sm:h-[522px] rounded-[5px] overflow-hidden mb-[40px] sm:mb-[60px] relative">
            {content?.timelineImage && content.timelineImage[0] ? (
              <ImageWithFallback
                src={content.timelineImage[0].url}
                alt="Timeline"
                className="w-full h-full object-cover"
              />
            ) : (
              <SkeletonImage className="w-full h-full bg-gray-700 rounded-[5px]" />
            )}
          </div>

          {/* Timeline Steps */}
          {content ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4">
              {/* Step 1 - Prefabrication */}
              <div className="relative">
                <div className="absolute top-[10px] left-[10px] right-[10px] h-[2px] bg-[#06060b]" />
                <p className="font-['Poppins:Medium',sans-serif] text-[21px] leading-[27.3px] text-[#06060b] mt-[21px] ml-[10px]">
                  {content.timelineStep1Title}
                </p>
                <p className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[18.2px] text-[#06060b] mt-[11px] ml-[10px]">
                  {content.timelineStep1Description}
                </p>
              </div>

              {/* Step 2 - Transport */}
              <div className="relative">
                <div className="absolute top-[10px] left-[10px] right-[10px] h-px bg-[#999999]" />
                <p className="font-['Poppins:Medium',sans-serif] text-[21px] leading-[27.3px] text-[#999999] mt-[20px] ml-[10px]">
                  {content.timelineStep2Title}
                </p>
                <p className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[18.2px] text-[#999999] mt-[12px] ml-[10px]">
                  {content.timelineStep2Description}
                </p>
              </div>

              {/* Step 3 - Delivery */}
              <div className="relative">
                <div className="absolute top-[10px] left-[10px] right-[10px] h-px bg-[#999999]" />
                <p className="font-['Poppins:Medium',sans-serif] text-[21px] leading-[27.3px] text-[#999999] mt-[20px] ml-[10px]">
                  {content.timelineStep3Title}
                </p>
                <p className="font-['Poppins:Regular',sans-serif] text-[14px] leading-[18.2px] text-[#999999] mt-[12px] ml-[10px]">
                  {content.timelineStep3Description}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-2 w-full bg-gray-300" />
                  <Skeleton className="h-7 w-32 bg-gray-300" />
                  <Skeleton className="h-5 w-48 bg-gray-200" />
                </div>
              ))}
            </div>
          )}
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