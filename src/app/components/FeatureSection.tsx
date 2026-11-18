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

interface Feature {
  title: string;
  description: string;
}

interface FeatureSectionContent {
  heading: string;
  description: string;
  image?: MediaItem[];
  feature1: Feature;
  feature2: Feature;
  feature3: Feature;
  backgroundColor?: string;
  textColor?: string;
}

interface FeatureSectionProps {
  sectionName: string;
  defaultContent: FeatureSectionContent;
}

const FeatureSectionComponent = ({ sectionName, defaultContent }: FeatureSectionProps) => {
  const { language } = useLanguage();
  // INSTANT LOAD: Start with default content visible immediately
  const [content, setContent] = useState<FeatureSectionContent>(defaultContent);

  useEffect(() => {
    loadContent();
  }, [language]); // Reload when language changes

  const loadContent = async () => {
    try {
      // Load in background - content already visible
      const sectionData = await getSection("landing-page", sectionName);
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        setContent(localizedContent as FeatureSectionContent);
      }
    } catch (err) {
      // Silently use defaults (already visible)
    }
  };

  // Get image URL - images load separately via OptimizedImage
  const imageUrl = content.image && content.image.length > 0 
    ? content.image[0].url 
    : defaultContent.image?.[0]?.url || "";

  const bgColor = content.backgroundColor || defaultContent.backgroundColor || "#060606";
  const headingColor = content.textColor || defaultContent.textColor || "white";
  const descColor = headingColor === "white" ? "#9d9d9d" : "#737579";
  const featureTitleColor = headingColor === "white" ? "white" : "black";

  return (
    <section className="w-full" style={{ backgroundColor: bgColor }}>
      <div className="flex flex-col items-center">
        <div className="box-border w-full max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-[80px] py-12 md:py-16 lg:py-[100px]">
          {/* Header - INSTANT LOAD */}
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-center mb-12 md:mb-16 lg:mb-[60px] justify-between">
            <h2 
              className="font-['Manrope','Inter',sans-serif] font-semibold text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.08] tracking-[-0.02em]  whitespace-pre-wrap md:flex-shrink-0 md:w-[650px]"
              style={{ color: headingColor }}
            >
              {content.heading}
            </h2>
            <p 
              className="font-['Inter',sans-serif] font-light text-[14px] leading-[23.04px] md:w-[400px] md:flex-shrink-0"
              style={{ color: descColor }}
            >
              {content.description}
            </p>
          </div>

          {/* Image - LAZY LOAD with optimization */}
          {imageUrl && (
            <div className="rounded-[5px] overflow-hidden mb-12 md:mb-16 lg:mb-[60px] aspect-square md:aspect-[16/9] max-w-[1280px] mx-auto">
              <OptimizedImage
                src={imageUrl}
                alt={content.heading}
                className="w-full h-full"
                objectFit="cover"
                priority={false}
                sizes="(max-width: 768px) 100vw, (max-width: 1440px) 90vw, 1280px"
              />
            </div>
          )}

          {/* Features */}
          <div className="flex flex-col md:flex-row gap-8 md:gap-[53px] items-center justify-center max-w-[1136px] mx-auto">
            {/* Feature 1 */}
            <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
              <h3 
                className="font-['Manrope','Inter',sans-serif] font-medium text-[18px] leading-[21.504px]"
                style={{ color: featureTitleColor }}
              >
                {content.feature1.title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                {content.feature1.description}
              </p>
            </div>

            {/* Divider */}
            <div className="hidden md:block w-px h-[60px] bg-gradient-to-b from-transparent via-white/60 to-transparent"></div>

            {/* Feature 2 */}
            <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
              <h3 
                className="font-['Manrope','Inter',sans-serif] font-medium text-[18px] leading-[21.504px]"
                style={{ color: featureTitleColor }}
              >
                {content.feature2.title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                {content.feature2.description}
              </p>
            </div>

            {/* Divider */}
            <div className="hidden md:block w-px h-[60px] bg-gradient-to-b from-transparent via-white/60 to-transparent"></div>

            {/* Feature 3 */}
            <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
              <h3 
                className="font-['Manrope','Inter',sans-serif] font-medium text-[18px] leading-[21.504px]"
                style={{ color: featureTitleColor }}
              >
                {content.feature3.title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                {content.feature3.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const FeatureSection = memo(FeatureSectionComponent);