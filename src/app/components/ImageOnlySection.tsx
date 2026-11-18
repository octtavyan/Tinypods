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

interface ImageOnlyContent {
  image?: MediaItem[];
  feature1?: Feature;
  feature2?: Feature;
  feature3?: Feature;
}

interface ImageOnlySectionProps {
  sectionName: string;
  defaultContent: ImageOnlyContent;
  showFeatures?: boolean;
}

const ImageOnlySectionComponent = ({ sectionName, defaultContent, showFeatures = false }: ImageOnlySectionProps) => {
  const { language } = useLanguage();
  const [content, setContent] = useState<ImageOnlyContent>(defaultContent);

  useEffect(() => {
    loadContent();
  }, [language]); // Reload when language changes

  const loadContent = async () => {
    try {
      const sectionData = await getSection("landing-page", sectionName);
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        setContent(localizedContent as ImageOnlyContent);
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
    <section className="bg-[#060606] w-full">
      <div className="flex flex-col items-center">
        {showFeatures ? (
          <div className="box-border w-full max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-[80px] py-0 pb-12 md:pb-16 lg:pb-[100px]">
            {/* Image */}
            <div className="overflow-hidden aspect-square md:aspect-[16/9] max-w-[1280px] mx-auto">
              <OptimizedImage
                src={imageUrl}
                alt="Feature image"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Features */}
            {content.feature1 && content.feature2 && content.feature3 && (
              <div className="flex flex-col md:flex-row gap-8 md:gap-[53px] items-center justify-center max-w-[1280px] mx-auto mt-12 md:mt-16 lg:mt-[60px]">
                {/* Feature 1 */}
                <div className="flex flex-col gap-[6px] text-center flex-1 max-w-[295px]">
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[18px] leading-[21.504px]">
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
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[18px] leading-[21.504px]">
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
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[18px] leading-[21.504px]">
                    {content.feature3.title}
                  </h3>
                  <p className="font-['Inter',sans-serif] font-normal text-[#888888] text-[14px] leading-[21.504px]">
                    {content.feature3.description}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative w-full h-[600px] md:h-[800px] lg:h-[913px]">
            <OptimizedImage
              src={imageUrl}
              alt="Section image"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}

export const ImageOnlySection = memo(ImageOnlySectionComponent);