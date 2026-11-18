import { useState, useEffect } from "react";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { useModels, getModelName } from "../contexts/ModelsContext";
import { useRo } from "../utils/autoTranslate";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface DiscoverContent {
  heading: string;
  subheading: string;
  description: string;
  buttonText: string;
  image?: MediaItem[];
}

interface DiscoverSectionProps {
  sectionName: string;
  defaultContent: DiscoverContent;
}

export function DiscoverSection({ sectionName, defaultContent }: DiscoverSectionProps) {
  const { language } = useLanguage();
  const { enabledModels } = useModels();
  const [content, setContent] = useState<DiscoverContent>(defaultContent);
  const tr = useRo({ heading: defaultContent.heading, subheading: defaultContent.subheading, description: defaultContent.description });

  useEffect(() => {
    loadContent();
  }, [language]); // Reload when language changes

  const loadContent = async () => {
    try {
      const sectionData = await getSection("landing-page", sectionName);
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        // Text is fixed in code (no stale CMS slogans/"DOWNLOAD" label); only the background image is CMS-managed.
        setContent({ ...(localizedContent as DiscoverContent), heading: defaultContent.heading, subheading: defaultContent.subheading, description: defaultContent.description });
      }
    } catch (err) {
      // Silently use defaults
    }
  };

  // Render default content immediately - no blocking loading state
  const imageUrl = content.image && content.image.length > 0 
    ? content.image[0].url 
    : defaultContent.image?.[0]?.url || "";

  const handleNavigate = (model: string) => {
    window.history.pushState({}, '', `/model/${model}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <section className="bg-[#060606] w-full relative h-[600px] md:h-[800px] lg:h-[921.594px] overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 w-full h-full">
        <ImageWithFallback
          src={imageUrl}
          alt={tr.heading}
          className="w-full h-full object-cover z-0"
        />
      </div>

      {/* Shade Overlay - Enhanced for better text contrast */}
      <div 
        className="absolute inset-0 w-full h-full" 
        style={{ 
          backgroundImage: "linear-gradient(90deg, rgba(0, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.4) 100%), linear-gradient(0deg, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0.4) 5%, rgba(0, 0, 0, 0.15) 10%, rgba(0, 0, 0, 0) 25%), linear-gradient(rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0) 30%)" 
        }}
      />

      {/* Content */}
      <div className="absolute left-0 right-0 bottom-[30%] md:bottom-[35%]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          <div className="flex flex-col items-start gap-4 md:gap-6 lg:gap-8">
            {/* Subheading */}
            <p className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[12px] md:text-[13px] lg:text-[14px] leading-[23.04px] uppercase tracking-wider">
              {tr.subheading}
            </p>

            {/* Main Heading */}
            <h2 className="font-['Manrope','Inter',sans-serif] font-semibold text-white text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.08] tracking-[-0.02em] ">
              {tr.heading}
            </h2>

            {/* Description */}
            <p className="font-['Inter',sans-serif] font-light text-[#e7e7e7] text-[16px] md:text-[18px] lg:text-[21px] leading-[28px] md:leading-[32px] lg:leading-[35.36px] max-w-[800px]">
              {tr.description}
            </p>

            {/* One button per enabled model (driven by the Models registry) */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:gap-6 w-full max-w-[900px] mt-2 md:mt-4">
              {enabledModels.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleNavigate(m.slug)}
                  className="flex-1 sm:min-w-[170px] bg-white hover:bg-white/90 text-[#191919] px-8 py-4 sm:px-[30px] sm:py-[18px] rounded-[8px] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] hover:scale-105 hover:shadow-lg active:scale-[0.98]"
                >
                  <span className="font-['Inter',sans-serif] font-semibold font-semibold text-[#191919] text-[16px] md:text-[18px] leading-[28px]">
                    {getModelName(m, language)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}