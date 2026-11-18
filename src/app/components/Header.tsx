import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useLanguage } from "../contexts/LanguageContext";
import { getModelPageSlugs } from "../utils/cms-data";

interface HeaderProps {
  currentPage?: string;
  onNavigate?: (page: string) => void;
}

export function Header({ currentPage = "home", onNavigate }: HeaderProps) {
  const { language } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modelSlugs, setModelSlugs] = useState({
    blackStar: 'black-star-detail',
    bunky: 'bunky-detail'
  });

  // Load actual model page slugs from CMS on mount
  useEffect(() => {
    const loadSlugs = async () => {
      try {
        const slugs = await getModelPageSlugs();
        setModelSlugs(slugs);
      } catch (err) {
        // Use defaults if fetching fails
      }
    };
    loadSlugs();
  }, []);

  const menuItems = [
    { 
      id: "blackstar", 
      labelEn: "Blackstar", 
      labelRo: "Blackstar" 
    },
    { 
      id: "bunky", 
      labelEn: "Bunkie", 
      labelRo: "Bunkie" 
    },
    { 
      id: "about", 
      labelEn: "About Us", 
      labelRo: "Despre Noi" 
    },
    { 
      id: "faq", 
      labelEn: "FAQ", 
      labelRo: "FAQ" 
    },
    { 
      id: "contact", 
      labelEn: "Contact", 
      labelRo: "Contact" 
    },
  ];

  const handleNavigation = (page: string) => {
    setMobileMenuOpen(false);
    
    // Scroll to top when navigating
    window.scrollTo({ top: 0, behavior: 'instant' });
    
    if (page === "home") {
      window.history.pushState({}, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (page === "about") {
      window.history.pushState({}, "", "/about");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (page === "faq") {
      window.history.pushState({}, "", "/faq");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (page === "contact") {
      window.history.pushState({}, "", "/contact");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (page === "blackstar" || page === "bunky") {
      // Convert "blackstar" -> "black-star" for proper model slug
      const modelSlug = page === "blackstar" ? modelSlugs.blackStar : modelSlugs.bunky;
      window.history.pushState({}, "", `/model/${modelSlug}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
    
    if (onNavigate) {
      onNavigate(page);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-transparent backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
        <div className="flex justify-between items-center py-3">
          {/* Logo */}
          <button
            onClick={() => handleNavigation("home")}
            className="hover:opacity-80 transition-opacity"
            aria-label="Go to home"
          >
            <Logo width={140} height={55} />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
                className={`relative font-['Inter:Regular',sans-serif] text-[17px] hover:text-white transition-colors pb-1 ${
                  currentPage === item.id ? "text-white font-['Inter:Medium',sans-serif]" : "text-white/70"
                } group`}
              >
                {language === "en" ? item.labelEn : item.labelRo}
                {/* Active / hover underline */}
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[2px] bg-white rounded-full transition-all duration-300 ${
                    currentPage === item.id ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0 group-hover:opacity-70 group-hover:scale-x-100"
                  }`}
                  style={{ transformOrigin: "center" }}
                />
              </button>
            ))}
            <LanguageSwitch />
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-3">
            <LanguageSwitch />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-white hover:bg-white/10 rounded-lg transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-white/10 py-4">
            <div className="flex flex-col gap-3">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  className={`font-['Inter:Regular',sans-serif] text-[20px] hover:text-white transition-colors text-left py-3 px-3 rounded-lg hover:bg-white/5 ${
                    currentPage === item.id ? "text-white font-['Inter:Medium',sans-serif] bg-white/5" : "text-white/70"
                  }`}
                >
                  {language === "en" ? item.labelEn : item.labelRo}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}