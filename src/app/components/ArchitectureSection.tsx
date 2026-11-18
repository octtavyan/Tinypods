import { useState, useEffect, memo } from "react";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { ImageWithFallback } from "./figma/ImageWithFallback";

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

interface ArchitectureContent {
  heading: string;
  description: string;
  image1?: MediaItem[];
  image2?: MediaItem[];
  feature1?: Feature;
  feature2?: Feature;
  feature3?: Feature;
}

interface ArchitectureSectionProps {
  sectionName: string;
  defaultContent: ArchitectureContent;
}

const ArchitectureSectionComponent = ({ sectionName, defaultContent }: ArchitectureSectionProps) => {
  const { language } = useLanguage();
  const [content, setContent] = useState<ArchitectureContent>(defaultContent);

  useEffect(() => {
    loadContent();
  }, [language]); // Reload when language changes

  const loadContent = async () => {
    try {
      const sectionData = await getSection("landing-page", sectionName);
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        setContent(localizedContent as ArchitectureContent);
      }
    } catch (err) {
      // Silently use defaults
    }
  };

  // Render default content immediately - no blocking loading state
  const image1Url = content.image1 && content.image1.length > 0 
    ? content.image1[0].url 
    : defaultContent.image1?.[0]?.url || "";

  const image2Url = content.image2 && content.image2.length > 0 
    ? content.image2[0].url 
    : defaultContent.image2?.[0]?.url || "";

  return (
    <section className="bg-white w-full">
      <div className="flex flex-col items-center">
        <div className="box-border w-full max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-[80px] py-12 md:py-16 lg:py-[121px]">
          <div className="flex flex-col gap-12 md:gap-16 lg:gap-[181px] items-start w-full">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start justify-between w-full gap-8">
              <h2 className="font-['Manrope','Inter',sans-serif] font-semibold text-[#14171c] text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.08] tracking-[-0.02em]  md:flex-shrink-0 md:w-[650px]">
                {content.heading}
              </h2>
              <p className="font-['Inter',sans-serif] font-light text-[#737579] text-[14px] leading-[23.04px] md:w-[400px] md:flex-shrink-0 whitespace-pre-wrap">
                {content.description}
              </p>
            </div>

            {/* Images */}
            <div className="flex flex-col gap-4 md:gap-6 lg:gap-8 w-full items-center">
              {/* Image 1 */}
              <div className="w-full max-w-[1280px] aspect-square md:aspect-[16/9] overflow-hidden rounded-[5px]">
                <ImageWithFallback
                  src={image1Url}
                  alt="Architecture detail 1"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Image 2 */}
              <div className="w-full max-w-[1280px] aspect-square md:aspect-[16/9] overflow-hidden rounded-[5px]">
                <ImageWithFallback
                  src={image2Url}
                  alt="Architecture detail 2"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Features */}
            {content.feature1 && content.feature2 && content.feature3 && (
              <div className="flex flex-col md:flex-row gap-8 md:gap-[53px] items-center justify-center w-full">
                {/* Feature 1 */}
                <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-black text-[18px] leading-[21.504px] whitespace-pre-wrap">
                    {content.feature1.title}
                  </h3>
                  <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                    {content.feature1.description}
                  </p>
                </div>

                {/* Divider */}
                <div className="hidden md:block w-px h-[60px] bg-gradient-to-b from-transparent via-black/60 to-transparent"></div>

                {/* Feature 2 */}
                <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-black text-[18px] leading-[21.504px]">
                    {content.feature2.title}
                  </h3>
                  <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                    {content.feature2.description}
                  </p>
                </div>

                {/* Divider */}
                <div className="hidden md:block w-px h-[60px] bg-gradient-to-b from-transparent via-black/60 to-transparent"></div>

                {/* Feature 3 */}
                <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-black text-[18px] leading-[21.504px]">
                    {content.feature3.title}
                  </h3>
                  <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                    {content.feature3.description}
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}

export const ArchitectureSection = memo(ArchitectureSectionComponent);