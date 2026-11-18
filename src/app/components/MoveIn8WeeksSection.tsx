import { useState, useEffect, memo } from "react";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import defaultMoveInImage from "figma:asset/6940908381d19666ae2e8d38eab8bbef19bbfae6.png";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface MoveInContent {
  heading: string;
  description: string;
  image?: MediaItem[];
  step1Title: string;
  step1Description: string;
  step2Title: string;
  step2Description: string;
  step3Title: string;
  step3Description: string;
}

const MoveIn8WeeksSectionComponent = () => {
  const { language } = useLanguage();
  const [content, setContent] = useState<MoveInContent>({
    heading: "Move in 8 weeks",
    description: "No heavy construction, no stress, after is fabricated offsite we will delivered it to your location and place in position in 1 day!",
    image: [{
      id: "default-movein",
      url: defaultMoveInImage,
      filename: "movein.png",
      type: "image/png"
    }],
    step1Title: "Prefabrication",
    step1Description: "Built with precision in 60 days",
    step2Title: "Transport",
    step2Description: "Delivered to you in 2 days.",
    step3Title: "Delivery",
    step3Description: "Ready to move-in in 3 days."
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const sectionData = await getSection("landing-page", "Move In 8 Weeks Section");
        if (sectionData) {
          const localizedContent = getLocalizedContent(sectionData, language);
          setContent(localizedContent as MoveInContent);
        }
      } catch (err) {
        // Use default content
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [language]);

  // Render default content immediately - no blocking loading state
  const imageUrl = content.image && content.image.length > 0 
    ? content.image[0].url 
    : defaultMoveInImage;

  return (
    <section className="bg-white w-full">
      <div className="flex flex-col items-center">
        <div className="box-border w-full max-w-[1440px] px-4 sm:px-6 md:px-8 lg:px-[80px] py-12 md:py-16 lg:py-[100px]">
          {/* Header */}
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 lg:gap-[120px] items-start md:items-center justify-between mb-12 md:mb-16 lg:mb-[60px]">
            <h2 className="font-['Manrope','Inter',sans-serif] font-semibold text-[#14171c] text-[34px] sm:text-[44px] lg:text-[56px] leading-[1.08] tracking-[-0.02em] md:flex-1 min-w-0">
              {content.heading}
            </h2>
            <p className="font-['Inter',sans-serif] font-light text-[#737579] text-[14px] leading-[23.04px] w-full md:w-[340px] lg:w-[420px] md:shrink-0">
              {content.description}
            </p>
          </div>

          {/* Image */}
          <div className="bg-black rounded-[5px] overflow-hidden mb-12 md:mb-16 lg:mb-[60px] aspect-square md:aspect-[16/9]">
            <ImageWithFallback
              src={imageUrl}
              alt="Move in process"
              className="w-full h-full object-cover"
              loading="eager"
              fetchpriority="high"
            />
          </div>

          {/* Timeline Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0">
            {/* Step 1 - Active */}
            <div className="relative">
              <div className="h-[2px] bg-[#06060b] w-full mb-4"></div>
              <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[#06060b] text-[18px] md:text-[21px] mb-2">
                {content.step1Title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#06060b] text-[14px] leading-[18.2px]">
                {content.step1Description}
              </p>
            </div>

            {/* Step 2 - Inactive */}
            <div className="relative">
              <div className="h-px bg-[#999999] w-full mb-4"></div>
              <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[#999999] text-[18px] md:text-[21px] mb-2">
                {content.step2Title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#999999] text-[14px] leading-[18.2px]">
                {content.step2Description}
              </p>
            </div>

            {/* Step 3 - Inactive */}
            <div className="relative">
              <div className="h-px bg-[#999999] w-full mb-4"></div>
              <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[#999999] text-[18px] md:text-[21px] mb-2">
                {content.step3Title}
              </h3>
              <p className="font-['Inter',sans-serif] font-normal text-[#999999] text-[14px] leading-[18.2px]">
                {content.step3Description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const MoveIn8WeeksSection = memo(MoveIn8WeeksSectionComponent);