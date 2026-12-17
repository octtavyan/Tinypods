import { showroom, contactLinks } from "../content/contactLinks";
import { localize } from "../utils/siteLocale";
import { useState, useEffect } from "react";
import { getSection } from "../utils/cms-data";
import svgPaths from "../imports/svg-sk9fwd17qf";
import { useLanguage } from "../contexts/LanguageContext";
import { useSiteSettings } from "../contexts/SiteSettingsContext";
import { useModels, getModelName } from "../contexts/ModelsContext";

interface FooterLink {
  label: string;
  url: string;
}

interface FooterColumn {
  title?: string;
  links: FooterLink[];
}

interface FooterContent {
  companyName: string;
  tagline?: string;
  email: string;
  phone: string;
  address?: string;
  copyrightText: string;
  legalInfo: string;
  aboutLink?: string;
  termsLink?: string;
  privacyLink?: string;
  navigationColumns: FooterColumn[];
}

export function Footer() {
  const { t, language , locale} = useLanguage();
  const { enabledModels } = useModels();
  const { settings } = useSiteSettings();
  const [content, setContent] = useState<FooterContent>({
    companyName: "TINYPODS",
    email: "hello@tinypods.ro",
    phone: "+40 752 109 002",
    copyrightText: "© 2025 All rights reserved.",
    legalInfo: "TINYPODS S.R.L ; VAT50508421 ; (EUID): ROONRC.J2024019956002",
    aboutLink: "About Us",
    termsLink: "Terms & Conditions",
    privacyLink: "Privacy Policy",
    navigationColumns: []
  });

  useEffect(() => {
    const loadFooterContent = async () => {
      const section = await getSection("landing-page", "Footer Section");
      if (section?.content) {
        setContent(prevContent => ({
          ...prevContent,
          ...section.content,
          // Always use the hardcoded phone number, don't override from CMS
          phone: "+40 752 109 002"
        }));
      }
    };
    loadFooterContent();
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    window.history.pushState({}, '', path + '?lang=' + locale);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <footer className="bg-black w-full relative min-h-[427px] py-8 md:py-12">
      <div className="site-grid">
        <div className="relative">
          
          {/* Logo - Same as Hero Section */}
          <div className="mb-8 md:mb-12">
            <div className="h-[55px] w-[140px] md:h-[60px] md:w-[150px] lg:h-[65.493px] lg:w-[165.242px] relative">
              <div className="absolute h-[44.609px] left-[24.38px] top-[47.54px] w-[208.103px] scale-[0.65] md:scale-[0.7] lg:scale-[0.8] origin-top-left" data-name="Vector">
                <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 209 45">
                  <g id="Vector">
                    <path d={svgPaths.p3c12b500} fill="white" />
                    <path d={svgPaths.p2cc99d00} fill="white" />
                    <path d={svgPaths.p2f5a100} fill="white" />
                    <path d={svgPaths.p1caafb00} fill="white" />
                    <path d={svgPaths.p1decea80} fill="white" />
                    <path d={svgPaths.p3d016c80} fill="white" />
                    <path d={svgPaths.p174eab00} fill="white" />
                    <path d={svgPaths.p37354d00} fill="white" />
                  </g>
                </svg>
              </div>
              <div className="absolute h-[74.25px] left-0 top-0 w-[70.161px] scale-[0.65] md:scale-[0.7] lg:scale-[0.8] origin-top-left" data-name="Vector">
                <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 71 75">
                  <g id="Vector">
                    <path d={svgPaths.p22734bf0} fill="#FE4747" />
                    <path d={svgPaths.p35883800} fill="#FE4747" />
                    <path d={svgPaths.p2c3d0800} fill="#FE4747" />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* Navigation Links - Responsive Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 mb-12 md:mb-16">
            
            {/* Products Column */}
            <div className="flex flex-col gap-2">
              <p className="font-sans font-medium text-white text-[14px] leading-[21.6px] mb-1">
                {localize(locale,"Products","Modele")}
              </p>
              {enabledModels.map((m) => (
                <a
                  key={m.id}
                  href={`/model/${m.slug}?lang=${locale}`}
                  onClick={(e) => handleNavClick(e, `/model/${m.slug}`)}
                  className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors"
                >
                  {getModelName(m, language)}
                </a>
              ))}
              <a href={"/models?lang="+locale} onClick={(e)=>handleNavClick(e,"/models")} className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors">{localize(locale,"All models","Toate modelele")}</a>
            </div>

            {/* Company Column */}
            <div className="flex flex-col gap-2">
              <p className="font-sans font-medium text-white text-[14px] leading-[21.6px] mb-1">
                {localize(locale,"Company","Companie")}
              </p>
              <a 
                href={"/about?lang="+locale} 
                onClick={(e) => handleNavClick(e, '/about')}
                className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors"
              >
                {localize(locale,"About Us","Despre noi")}
              </a>
              <a href={"/construction?lang="+locale} onClick={(e)=>handleNavClick(e,"/construction")} className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors">{localize(locale,"Construction","Construcție")}</a>
              <a href={"/how-it-works?lang="+locale} onClick={(e)=>handleNavClick(e,"/how-it-works")} className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors">{localize(locale,"How it works","Cum funcționează")}</a>
            </div>

            {/* Support Column */}
            <div className="flex flex-col gap-2">
              <p className="font-sans font-medium text-white text-[14px] leading-[21.6px] mb-1">
                {localize(locale,"Support","Asistență")}
              </p>
              <a 
                href={"/faq?lang="+locale} 
                onClick={(e) => handleNavClick(e, '/faq')}
                className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors"
              >
                {localize(locale,"FAQ","Întrebări frecvente")}
              </a>
              <a 
                href={"/contact?lang="+locale} 
                onClick={(e) => handleNavClick(e, '/contact')}
                className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors"
              >
                {localize(locale,"Contact","Contact")}
              </a>
              
            </div>

            {/* Contact Info Column */}
            <div className="flex flex-col gap-2">
              <a href={`mailto:${settings.email || content.email}`} className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors">
                {settings.email || content.email}
              </a>
              <a href={`tel:${(settings.phone || content.phone).replace(/\s/g, '')}`} className="font-sans font-normal text-[#b3b3b3] hover:text-white text-[14px] leading-[21.6px] transition-colors">
                {settings.phone || content.phone}
              </a>
              <a href={contactLinks.maps} target="_blank" rel="noopener noreferrer" className="text-[#b3b3b3] hover:text-white text-[14px] leading-[1.5]">{showroom.address}</a>
              <div className="flex flex-wrap gap-3">
                <a href={contactLinks.facebook} target="_blank" rel="noopener noreferrer" className="text-[#b3b3b3] hover:text-white text-[14px] underline-offset-4 hover:underline">Facebook</a>
                <a href={contactLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-[#b3b3b3] hover:text-white text-[14px] underline-offset-4 hover:underline">Instagram</a>
              </div>
            </div>
          </div>

          {/* Bottom Section - Legal Info and Links */}
          <div className="border-t border-[#333333] pt-6 md:pt-8">
            <div className="flex flex-wrap items-end gap-4 md:gap-[19px] font-sans font-light text-[14px] leading-[23.04px]">
              <p className="text-[#737579]">
                {settings.legalName ? `${settings.legalName} ; VAT${settings.vatNumber} ; (EUID): ${settings.euid}` : content.legalInfo}
              </p>
              <p className="text-[#737579]">
                {`© ${settings.copyrightYear || '2025'} ${localize(locale,"All rights reserved.","Toate drepturile rezervate.")}`}
              </p>
              <a 
                href={"/terms?lang="+locale} 
                onClick={(e) => handleNavClick(e, '/terms')}
                className="text-[#cfd0d5] underline decoration-solid [text-underline-position:from-font] hover:text-white transition-colors"
              >
                {localize(locale,content.termsLink || "Terms & Conditions","Termeni și condiții")}
              </a>
              <a 
                href={"/privacy?lang="+locale} 
                onClick={(e) => handleNavClick(e, '/privacy')}
                className="text-[#cfd0d5] underline decoration-solid [text-underline-position:from-font] hover:text-white transition-colors"
              >
                {localize(locale,content.privacyLink || "Privacy Policy","Politica de confidențialitate")}
              </a>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
}


