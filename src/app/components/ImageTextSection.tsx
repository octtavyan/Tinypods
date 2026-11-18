import { useState, useEffect, memo } from "react";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { OptimizedImage } from "./OptimizedImage";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface ImageTextContent {
  heading: string;
  description: string;
  image?: MediaItem[];
}

interface ImageTextSectionProps {
  sectionName: string;
  defaultContent: ImageTextContent;
  priority?: boolean; // Load image with high priority for above-the-fold sections
}

export function ImageTextSection({ sectionName, defaultContent, priority = false }: ImageTextSectionProps) {
  const { language } = useLanguage();
  const [content, setContent] = useState<ImageTextContent>(defaultContent);

  useEffect(() => {
    loadContent();
  }, [language]); // Reload when language changes

  const loadContent = async () => {
    try {
      const sectionData = await getSection("landing-page", sectionName);
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        setContent(localizedContent as ImageTextContent);
      }
    } catch (err) {
      // Silently use defaults
    }
  };

  // Render default content immediately - no blocking loading state
  const imageUrl = content.image && content.image.length > 0 
    ? content.image[0].url 
    : defaultContent.image?.[0]?.url || "";

  return (
    <section className="bg-[#060606] w-full relative h-[600px] md:h-[900px] lg:h-[1118px]">
      {/* Background Image */}
      <div className="absolute inset-0 w-full h-full">
        <OptimizedImage
          src={imageUrl}
          alt={content.heading}
          className="w-full h-full object-cover z-0"
          priority={priority}
          preload={priority}
        />
      </div>

      {/* Gradient Overlay - Enhanced for better text contrast */}
      <div className="absolute bottom-0 left-0 right-0 h-[300px] bg-gradient-to-t from-black via-black/70 to-transparent"></div>
      
      {/* Additional gradient for overall darkening */}
      <div className="absolute inset-0 bg-black/15"></div>

      {/* Text Content */}
      <div className="absolute bottom-0 left-0 right-0 pb-12 md:pb-16 lg:pb-[80px]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
            <h2 className="font-['Manrope','Inter',sans-serif] font-semibold text-white text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.08] tracking-[-0.02em]  whitespace-pre-wrap md:flex-shrink-0 md:w-[650px]">
              {content.heading}
            </h2>
            <p className="font-['Inter',sans-serif] font-light text-[#9d9d9d] text-[14px] leading-[23.04px] md:w-[400px] md:flex-shrink-0">
              {content.description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(ImageTextSection);