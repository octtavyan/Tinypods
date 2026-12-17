import { localize } from "../utils/siteLocale";
import { useState, useEffect, useRef } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useLanguage } from "../contexts/LanguageContext";
import { useModels, getModelName } from "../contexts/ModelsContext";
import { useQuote } from "../contexts/QuoteContext";
import { MODEL_PROFILES } from "../content/copy";
import { staticRo } from "../utils/machineTranslate";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";

// Same fallbacks the homepage model cards use when no card image is set in the admin.
const MENU_FALLBACK_IMAGES: Record<string, string> = {
  "black-star-detail": defaultModel1Image,
  "bunky-detail": defaultModel2Image,
};

interface HeaderProps {
  currentPage?: string;
  onNavigate?: (page: string) => void;
}

/** When the page is scrolled the header turns white; these overrides flip the white-on-dark utility classes inside it. */
const LIGHT_CSS = `
header[data-light="true"] .text-white{color:#202321}
header[data-light="true"] .text-white\\/90{color:rgba(32,35,33,.9)}
header[data-light="true"] .text-white\\/75,header[data-light="true"] .text-white\\/70{color:rgba(32,35,33,.65)}
header[data-light="true"] .text-white\\/60{color:rgba(32,35,33,.6)}
header[data-light="true"] .text-white\\/40{color:rgba(32,35,33,.45)}
header[data-light="true"] .hover\\:text-white:hover{color:#202321}
header[data-light="true"] .bg-white\\/10,header[data-light="true"] .bg-white\\/5{background-color:rgba(32,35,33,.06)}
header[data-light="true"] .hover\\:bg-white\\/5:hover,header[data-light="true"] .hover\\:bg-white\\/10:hover{background-color:rgba(32,35,33,.07)}
header[data-light="true"] .border-white\\/10,header[data-light="true"] .border-white\\/20{border-color:rgba(32,35,33,.15)}
header[data-light="true"] .hover\\:bg-white\\/20:hover{background-color:rgba(32,35,33,.1)}
header[data-light="true"] .mega-panel{background-color:rgba(255,255,255,.98);border-color:rgba(32,35,33,.12);box-shadow:0 20px 40px rgba(32,35,33,.15)}
header[data-light="true"] .bg-white.text-\\[\\#202321\\]{background-color:#202321;color:#fff}
header[data-light="true"] .bg-white.text-\\[\\#202321\\]:hover{background-color:#383c39}
`;

export function Header({ currentPage = "home", onNavigate }: HeaderProps) {
  const { language , locale} = useLanguage();
  const { enabledModels } = useModels();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(false); // desktop dropdown
  const [mobileModelsOpen, setMobileModelsOpen] = useState(false); // mobile accordion
  const modelsRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Escape closes the open menu and returns focus to its toggle (no keyboard trap).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobileMenuOpen) { setMobileMenuOpen(false); menuButtonRef.current?.focus(); }
      if (modelsOpen) setModelsOpen(false);
      if (mobileModelsOpen) setMobileModelsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen, modelsOpen, mobileModelsOpen]);
  const { openQuote } = useQuote();
  const [scrolled, setScrolled] = useState(false);

  // Transparent over the hero, solid once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the desktop dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (modelsRef.current && !modelsRef.current.contains(e.target as Node)) {
        setModelsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Whether a model detail page is currently active (highlights the Models item)
  const isModelActive =
    currentPage === "blackstar" ||
    currentPage === "bunky" ||
    enabledModels.some((m) => currentPage === m.slug || currentPage === m.id);

  const staticItems = [
    { id: "construction", labelEn: "Construction", labelRo: "Construcție" },
    { id: "how-it-works", labelEn: "How it works", labelRo: "Cum funcționează" },
    { id: "about", labelEn: "About Us", labelRo: "Despre Noi" },
    { id: "faq", labelEn: "FAQ", labelRo: "FAQ" },
    { id: "contact", labelEn: "Contact", labelRo: "Contact" },
  ];

  const goTo = (path: string) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  const handleNavigation = (page: string) => {
    setMobileMenuOpen(false);
    setModelsOpen(false);
    setMobileModelsOpen(false);

    if (page === "home") goTo("/");
    else if (page === "about") goTo("/about");
    else if (page === "construction") goTo("/construction");
    else if (page === "how-it-works") goTo("/how-it-works");
    else if (page === "models") goTo("/models");
    else if (page === "faq") goTo("/faq");
    else if (page === "contact") goTo("/contact");

    if (onNavigate) onNavigate(page);
  };

  const handleModelClick = (slug: string) => {
    setMobileMenuOpen(false);
    setModelsOpen(false);
    setMobileModelsOpen(false);
    goTo(`/model/${slug}`);
    if (onNavigate) onNavigate(slug);
  };

  const openModels = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setModelsOpen(true);
  };
  const scheduleCloseModels = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setModelsOpen(false), 180);
  };

  return (
    <header data-light={scrolled ? "true" : "false"} className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${scrolled ? "bg-white/90 backdrop-blur-xl shadow-[0_1px_0_rgba(32,35,33,0.08)]" : mobileMenuOpen ? "bg-[#202321]" : "bg-transparent backdrop-blur-sm"}`}>
      <style>{LIGHT_CSS}</style>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[40px] xl:px-[80px]">
        <div className="flex justify-between items-center py-3">
          {/* Logo */}
          <button
            onClick={() => handleNavigation("home")}
            className="hover:opacity-80 transition-opacity"
            aria-label="Go to home"
          >
            <span className="block max-[359px]:[&>div]:!w-[108px] max-[359px]:[&>div]:!h-[42px]"><Logo width={140} height={55} dark={scrolled} /></span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-8 [&_a]:whitespace-nowrap [&_button]:whitespace-nowrap" aria-label="Main">
            {/* Models dropdown */}
            <div
              ref={modelsRef}
              className=""
              onMouseEnter={openModels}
              onMouseLeave={scheduleCloseModels}
            >
              <button
                onClick={() => setModelsOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={modelsOpen}
                className={`relative flex items-center gap-1.5 font-['Inter',sans-serif] font-normal text-[16px] xl:text-[17px] hover:text-white transition-colors pb-1 group ${
                  isModelActive ? "text-white font-['Inter',sans-serif] font-medium" : "text-white/70"
                }`}
              >
                {localize(locale, "Models", "Modele")}
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-300 ${modelsOpen ? "rotate-180" : ""}`}
                />
                <span
                  className={`absolute left-0 right-6 bottom-0 h-[2px] bg-white rounded-full transition-all duration-300 ${
                    isModelActive ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0 group-hover:opacity-70 group-hover:scale-x-100"
                  }`}
                  style={{ transformOrigin: "center" }}
                />
              </button>

              {/* Mega menu panel: wide, centred under the header, one picture card per model */}
              <div
                role="menu"
                aria-label={localize(locale, "Models", "Modele")}
                className={`absolute left-1/2 -translate-x-1/2 top-full w-[min(920px,calc(100vw-48px))] pt-2 transition-all duration-200 origin-top ${
                  modelsOpen
                    ? "opacity-100 visible translate-y-0"
                    : "opacity-0 invisible -translate-y-1 pointer-events-none"
                }`}
              >
                <div className="mega-panel rounded-[16px] border border-white/10 bg-[#0d0d0d]/95 backdrop-blur-md shadow-2xl overflow-hidden p-5">
                  {enabledModels.length === 0 ? (
                    <div className="px-2 py-3 text-white/40 text-[15px]">{localize(locale, "No models yet", "Niciun model încă")}</div>
                  ) : (
                    <div className={`grid gap-4 ${enabledModels.length >= 3 ? "grid-cols-3" : enabledModels.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                      {enabledModels.map((m) => {
                        const active = currentPage === m.slug || currentPage === m.id;
                        const img = m.cardImageUrl?.trim() || MENU_FALLBACK_IMAGES[m.id] || "";
                        const layout = MODEL_PROFILES[m.slug]?.layout;
                        const name = getModelName(m, language);
                        return (
                          <button
                            key={m.id}
                            role="menuitem"
                            onClick={() => handleModelClick(m.slug)}
                            className={`group/card text-left rounded-[12px] overflow-hidden border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E] ${
                              active ? "border-white/40 bg-white/10" : "border-white/10 hover:border-white/30 hover:bg-white/5"
                            }`}
                          >
                            <span className="block aspect-[16/10] w-full overflow-hidden bg-[#2a2d2b]">
                              {img && (
                                <img
                                  src={img}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  width={320}
                                  height={200}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105 motion-reduce:transition-none"
                                />
                              )}
                            </span>
                            <span className="block p-3.5">
                              <span className="block font-['Manrope','Inter',sans-serif] font-semibold text-[18px] text-white">{name}</span>
                              <span className="block mt-0.5 font-['Inter',sans-serif] text-[13px] text-white/60">
                                {[m.size?.replace(/\s*external footprint/i, "").replace(/\s*(sqm|mp|m2)\b/i, " m²"), m.dimensions].filter(Boolean).join(" · ")}
                              </span>
                              {layout && <span className="block mt-1 font-['Inter',sans-serif] text-[12px] text-white/40">{localize(locale,layout,staticRo(layout) ?? layout)}</span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    role="menuitem"
                    onClick={() => handleNavigation("models")}
                    className="mt-4 w-full flex items-center justify-between rounded-[10px] border border-white/10 px-4 py-3 text-white/90 hover:bg-white/5 hover:text-white transition-colors text-[15px] font-['Inter',sans-serif] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E]"
                  >
                    <span>{localize(locale, "Compare all models", "Comparați toate modelele")}</span>
                    <span aria-hidden>→</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Static items */}
            {staticItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
                className={`relative font-['Inter',sans-serif] font-normal text-[16px] xl:text-[17px] hover:text-white transition-colors pb-1 ${
                  currentPage === item.id ? "text-white font-['Inter',sans-serif] font-medium" : "text-white/70"
                } group`}
              >
                {localize(locale,item.labelEn,item.labelRo)}
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[2px] bg-white rounded-full transition-all duration-300 ${
                    currentPage === item.id ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0 group-hover:opacity-70 group-hover:scale-x-100"
                  }`}
                  style={{ transformOrigin: "center" }}
                />
              </button>
            ))}
            <LanguageSwitch />
            <button
              onClick={() => openQuote()}
              className="font-['Inter',sans-serif] font-medium text-[15px] bg-white text-[#202321] hover:bg-[#F5F4EF] rounded-[8px] px-5 py-2.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E]"
            >
              {localize(locale, "Configure yours", "Configurează")}
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-1.5 min-[360px]:gap-3">
            <button
              onClick={() => openQuote()}
              className="font-['Inter',sans-serif] font-medium text-[13px] bg-white text-[#202321] rounded-[8px] px-2 min-[360px]:px-3 py-2 min-h-[40px]"
            >
              {localize(locale, "Configure", "Configurează")}
            </button>
            <LanguageSwitch />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-white hover:bg-white/10 rounded-lg transition-colors"
              ref={menuButtonRef}
              aria-label="Toggle menu" aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-white/10 py-4">
            <div className="flex flex-col gap-1">
              {/* Models accordion */}
              <button
                onClick={() => setMobileModelsOpen((v) => !v)}
                aria-expanded={mobileModelsOpen}
                className={`flex items-center justify-between font-['Inter',sans-serif] font-normal text-[20px] transition-colors text-left py-3 px-3 rounded-lg hover:bg-white/5 ${
                  isModelActive ? "text-white font-['Inter',sans-serif] font-medium bg-white/5" : "text-white/70"
                }`}
              >
                {localize(locale, "Models", "Modele")}
                <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${mobileModelsOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileModelsOpen && (
                <div className="flex flex-col pl-3 border-l border-white/10 ml-3">
                  <button
                    onClick={() => handleNavigation("models")}
                    className="font-['Inter',sans-serif] font-normal text-[18px] text-white/90 text-left py-2.5 px-3 rounded-lg hover:bg-white/5"
                  >
                    {localize(locale, "All models", "Toate modelele")}
                  </button>
                  {enabledModels.map((m) => {
                    const active = currentPage === m.slug || currentPage === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleModelClick(m.slug)}
                        className={`font-['Inter',sans-serif] font-normal text-[18px] transition-colors text-left py-2.5 px-3 rounded-lg hover:bg-white/5 ${
                          active ? "text-white font-['Inter',sans-serif] font-medium" : "text-white/60"
                        }`}
                      >
                        {getModelName(m, language)}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Static items */}
              {staticItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  className={`font-['Inter',sans-serif] font-normal text-[20px] hover:text-white transition-colors text-left py-3 px-3 rounded-lg hover:bg-white/5 ${
                    currentPage === item.id ? "text-white font-['Inter',sans-serif] font-medium bg-white/5" : "text-white/70"
                  }`}
                >
                  {localize(locale,item.labelEn,item.labelRo)}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
