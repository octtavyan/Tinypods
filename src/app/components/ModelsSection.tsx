import { useState, useEffect } from "react";
import { getSection, getLocalizedContent, getModelPageSlugs } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { useModelPrices } from "../contexts/ModelPricesContext";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { OptimizedImage } from "./OptimizedImage";
import defaultModel1Image from "figma:asset/6940908381d19666ae2e8d38eab8bbef19bbfae6.png";
import defaultModel2Image from "figma:asset/d2c64149e0568808b03d7ece7d3dffe0b231c92a.png";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface ModelData {
  name: string;
  size: string;
  dimensions: string;
  description: string;
  buttonText?: string; // Add button text field
  baseStructurePriceVat?: string;
  image?: MediaItem[];
  images?: MediaItem[]; // Keep for backwards compatibility
}

interface ModelsContent {
  model1: ModelData;
  model2: ModelData;
}

export function ModelsSection() {
  const { language } = useLanguage();
  const { prices: modelPrices } = useModelPrices(); // Single source of truth from model detail pages
  const [hoveredModel, setHoveredModel] = useState<number | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  
  // INSTANT LOAD: Start with default content visible
  const [content, setContent] = useState<ModelsContent>({
    model1: {
      name: "Black Star",
      size: "32 sqm",
      dimensions: "3.2m by 10m by 3.2m in height",
      description: "specifically build for your Garden Office/Air Bnb/Tiny Living",
      image: [{
        id: "default-model1",
        url: defaultModel1Image,
        filename: "model1.png",
        type: "image/png"
      }]
    },
    model2: {
      name: "Bunkie",
      size: "18 sqm",
      dimensions: "3.2m by 5m by 3.2m in height",
      description: "specifically build for your Garden Office/Air Bnb/Tiny Living",
      image: [{
        id: "default-model2",
        url: defaultModel2Image,
        filename: "model2.png",
        type: "image/png"
      }]
    }
  });
  const [modelSlugs, setModelSlugs] = useState<{ blackStar: string; bunky: string } | null>(null);
  // Generate cache-busting timestamp once on mount
  const [cacheBuster] = useState(() => Date.now());

  useEffect(() => {
    loadContent();
    loadModelSlugs();
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Auto-advance slider on mobile
  useEffect(() => {
    if (!isAutoPlaying || !isMobile) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 2);
    }, 4000); // Change slide every 4 seconds

    return () => clearInterval(interval);
  }, [isAutoPlaying, currentSlide, isMobile]);

  const loadContent = async () => {
    try {
      const sectionData = await getSection("landing-page", "Models Section");
      
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language) as ModelsContent;
        setContent(localizedContent);
      }
    } catch (err) {
      // Silently use defaults - no need to log, cms-data already logs
    }
  };

  const loadModelSlugs = async () => {
    try {
      const slugs = await getModelPageSlugs();
      setModelSlugs(slugs);
    } catch (err) {
      // Silently use defaults - no need to log, cms-data already logs
    }
  };

  // Render default content immediately - no blocking loading state
  const models = [content.model1, content.model2];

  const getModelWidth = (index: number) => {
    if (hoveredModel === null) return "50%";
    if (hoveredModel === index) return "55%";
    return "45%";
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % models.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + models.length) % models.length);
  };

  const ModelCard = ({ model, index }: { model: ModelData; index: number }) => {
    // Check both 'image' (new) and 'images' (old) for backwards compatibility
    const imageArray = model.image || (model as any).images;
    
    // Get the correct slug from CMS or fallback to computed value
    let modelSlug = '';
    if (modelSlugs) {
      if (model.name.toLowerCase().includes('black') || model.name.toLowerCase().includes('star')) {
        modelSlug = modelSlugs.blackStar;
      } else if (model.name.toLowerCase().includes('bunk')) {
        modelSlug = modelSlugs.bunky;
      }
    }
    
    // Fallback if no CMS slugs loaded yet
    if (!modelSlug) {
      modelSlug = model.name.toLowerCase().replace(/\s+/g, '-');
      if (modelSlug === 'blackstar') {
        modelSlug = 'black-star-detail';
      } else if (modelSlug === 'black-star') {
        modelSlug = 'black-star-detail';
      } else if (modelSlug === 'bunkie' || modelSlug === 'bunky') {
        modelSlug = 'bunky-detail';
      }
    }
    
    let imageUrl = imageArray && imageArray.length > 0 
      ? imageArray[0].url 
      : "";
    
    // Add cache-busting parameter for Supabase images
    if (imageUrl && imageUrl.includes('supabase.co/storage')) {
      const separator = imageUrl.includes('?') ? '&' : '?';
      imageUrl = `${imageUrl}${separator}v=${cacheBuster}`;
    }
    
    const handleCardClick = () => {
      // Scroll to top when navigating to model detail
      window.scrollTo({ top: 0, behavior: 'instant' });
      window.history.pushState({}, '', `/model/${modelSlug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    };

    return (
      <div
        className="relative h-[500px] md:h-[600px] lg:h-[765px] rounded-[10px] overflow-hidden transition-all duration-[1400ms] ease-in-out group flex-shrink-0 w-full sm:w-auto cursor-pointer"
        style={{ width: isMobile ? '100%' : getModelWidth(index) }}
        onMouseEnter={() => !isMobile && setHoveredModel(index)}
        onMouseLeave={() => !isMobile && setHoveredModel(null)}
        onClick={handleCardClick}
        data-model-slug={modelSlug}
      >
        {/* Background Image */}
        <div className="absolute inset-0 transition-transform duration-1000 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110 pointer-events-none z-0">
          <OptimizedImage
            src={imageUrl}
            alt={model.name}
            className="w-full h-full object-cover"
            loading="eager"
            blurColor="#1a1a1a"
          />
        </div>

        {/* Gradient Overlays - pointer-events-none so they don't block clicks */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-10" />
        <div className="absolute top-0 left-0 right-0 h-[304px] pointer-events-none z-10">
          <div className="w-full h-full bg-gradient-to-b from-black/30 to-transparent" />
        </div>
        
        {/* Additional dark overlay for better text visibility - always visible */}
        <div className="absolute inset-0 bg-black/20 pointer-events-none z-10" />

        {/* Content - pointer-events-none so clicks pass through to the card */}
        <div className="absolute inset-0 flex flex-col items-center justify-between px-6 py-8 md:py-12 lg:py-[49px] pointer-events-none z-20">
          {/* Model Name */}
          <h3 className="font-['Poppins:Medium',sans-serif] text-white text-[24px] md:text-[28px] lg:text-[34px] text-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110">
            {model.name}
          </h3>

          {/* Details - Always visible */}
          <div 
            className="flex flex-col gap-4 md:gap-6 items-center w-full max-w-[408px] transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]"
          >
            {/* Pricing - from model detail pages via context (single source of truth) */}
            {(() => {
              const isBlackStar = model.name.toLowerCase().includes('black') || model.name.toLowerCase().includes('star');
              const priceVat = isBlackStar ? modelPrices.blackStarBasePriceVat : modelPrices.bunkyBasePriceVat;
              return priceVat ? (
                <div className="text-center text-white">
                  <p className="font-['Poppins:Regular',sans-serif] text-[12px] md:text-[14px] text-white/70">
                    {priceVat} (VAT included)
                  </p>
                </div>
              ) : null;
            })()}
            
            {/* Size and Dimensions */}
            <div className="font-['Inter:Bold',sans-serif] text-center text-white">
              <p className="mb-2">
                <span className="text-[18px] md:text-[20px]">{model.size} - </span>
                <span className="font-['Inter:Regular',sans-serif] font-normal text-[14px] md:text-[16px]">
                  {model.dimensions}
                </span>
              </p>
              <p className="font-['Inter:Regular',sans-serif] font-normal text-[14px] md:text-[16px]">
                {model.description}
              </p>
            </div>

            {/* Discover Button - Visual only */}
            <div className="w-full bg-white text-[#191919] px-6 py-3 md:px-[22px] md:py-[16px] rounded-[8px] font-['Poppins:Regular',sans-serif] text-[16px] md:text-[20px] text-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:shadow-lg">
              {language === 'ro' ? 'Descoperă' : 'Discover'}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderModelCard = (model: ModelData, index: number) => {
    const modelImage = model.image?.[0] || model.images?.[0];
    
    // Create slug with explicit mapping to match Header navigation
    let modelSlug = model.name.toLowerCase().replace(/\s+/g, '-');
    // Ensure "blackstar" becomes "black-star" to match the Header navigation
    if (modelSlug === 'blackstar') {
      modelSlug = 'black-star';
    }

    return (
      <div
        key={index}
        className="min-w-full snap-center px-4 md:px-0"
      >
        <div className="flex flex-col md:flex-row gap-6 md:gap-[48px]">
          {/* Model Image */}
          <div className="w-full md:w-[642px] h-[400px] md:h-[522px] overflow-hidden rounded-[8px] bg-gray-900">
            {modelImage ? (
              <OptimizedImage
                src={modelImage.url}
                alt={model.name}
                className="w-full h-full object-cover"
                blurColor="#1a1a1a"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gray-800" />
            )}
          </div>

          {/* Model Info */}
          <div className="flex flex-col justify-between flex-1">
            {/* Model Details */}
            <div className="space-y-4 md:space-y-[20px]">
              <h3 className="font-['Poppins:Medium',sans-serif] font-medium text-[32px] md:text-[40px] leading-tight text-white">
                {model.name}
              </h3>
              
              {/* Size Info */}
              <div className="flex items-center gap-[12px]">
                <span className="font-['Poppins:Regular',sans-serif] text-[18px] md:text-[22px] leading-[1.2] text-white/80">
                  {model.size}
                </span>
                <span className="text-white/40">•</span>
                <span className="font-['Poppins:Regular',sans-serif] text-[14px] md:text-[16px] leading-[1.2] text-white/60">
                  {model.dimensions}
                </span>
              </div>

              {/* Description */}
              <p className="font-['Inter:Regular',sans-serif] font-normal text-[14px] md:text-[16px]">
                {model.description}
              </p>
            </div>

            {/* Discover Button */}
            <a 
              href={`/model/${modelSlug}`}
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'instant' });
                window.history.pushState({}, '', `/model/${modelSlug}`);
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
            >
              <button className="bg-white hover:bg-white/90 text-[#191919] px-6 py-3 md:px-[22px] md:py-[16px] rounded-[8px] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] hover:scale-105 hover:shadow-lg font-['Poppins:Regular',sans-serif] text-[16px] md:text-[20px]">
                {model.buttonText || "Discover"}
              </button>
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="bg-[#060606] w-full">
      <div className="flex justify-center px-4 sm:px-6 md:px-8 py-12 md:py-16 lg:py-[77px]">
        {/* Mobile Slider */}
        <div className="w-full max-w-[1280px] sm:hidden relative">
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {models.map((model, index) => (
                <ModelCard key={index} model={model} index={index} />
              ))}
            </div>
          </div>

          {/* Navigation Arrows - More prominent */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              prevSlide();
              setIsAutoPlaying(false);
            }}
            disabled={currentSlide === 0}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed text-black p-3 rounded-full transition-all z-20 shadow-lg"
            aria-label="Previous model"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              nextSlide();
              setIsAutoPlaying(false);
            }}
            disabled={currentSlide === models.length - 1}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed text-black p-3 rounded-full transition-all z-20 shadow-lg"
            aria-label="Next model"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>

        {/* Desktop Side-by-Side */}
        <div className="hidden sm:flex w-full max-w-[1280px] gap-4 md:gap-5 lg:gap-[20px]">
          {models.map((model, index) => (
            <ModelCard key={index} model={model} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}