import { useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { useModels, getModelName, getModelDescription, type ModelEntry } from "../contexts/ModelsContext";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { OptimizedImage } from "./OptimizedImage";
import { MODEL_PROFILES, HOME } from "../content/copy";
import { useRo } from "../utils/autoTranslate";
import { track } from "../utils/analytics";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";

// Normalised card shape used for rendering, resolved from the registry.
interface Card {
  id: string;
  slug: string;
  name: string;
  size: string;
  dimensions: string;
  description: string;
  imageUrl: string;
}

// Builtins keep their bundled default artwork when no custom card image is set.
const BUILTIN_IMAGES: Record<string, string> = {
  "black-star-detail": defaultModel1Image,
  "bunky-detail": defaultModel2Image,
};

export function ModelsSection() {
  const { language } = useLanguage();
  const { enabledModels } = useModels();
  const cardCopy = useRo({
    explore: HOME.cards.explore,
    note: HOME.cards.areaNote,
    desc: Object.fromEntries(Object.entries(MODEL_PROFILES).map(([k, v]) => [k, v.cardDescription])) as Record<string, string>,
  });
  const [hoveredModel, setHoveredModel] = useState<number | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // Scroll state (used for the >2 model layout)
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeCard, setActiveCard] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  // True only when cards overflow the viewport (i.e. some are hidden).
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const resolveImage = (m: ModelEntry): string =>
    m.cardImageUrl?.trim() || BUILTIN_IMAGES[m.id] || "";

  const cards: Card[] = enabledModels.map((m) => ({
    id: m.id,
    slug: m.slug,
    name: getModelName(m, language),
    size: m.size,
    dimensions: m.dimensions,
    description: cardCopy.desc[m.slug] || getModelDescription(m, language),
    imageUrl: resolveImage(m),
  }));

  const isScrollLayout = cards.length > 2;

  // Auto-advance the 2-up mobile slider only
  useEffect(() => {
    if (isScrollLayout || !isAutoPlaying || !isMobile || cards.length < 2) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % cards.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, currentSlide, isMobile, isScrollLayout, cards.length]);

  const navigate = (slug: string) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    window.history.pushState({}, "", `/model/${slug}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  // ── Widths for the ≤2 side-by-side layout (hover expand) ──
  const getModelWidth = (index: number) => {
    if (hoveredModel === null) return "50%";
    if (hoveredModel === index) return "55%";
    return "45%";
  };

  const nextSlide = () => setCurrentSlide((p) => (p + 1) % cards.length);
  const prevSlide = () => setCurrentSlide((p) => (p - 1 + cards.length) % cards.length);

  // ── Scroll helpers for the >2 layout ──
  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const overflowing = scrollWidth > clientWidth + 8;
    setIsOverflowing(overflowing);
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(overflowing && scrollLeft < scrollWidth - clientWidth - 8);
    const firstCard = el.querySelector<HTMLElement>("[data-card]");
    const step = firstCard ? firstCard.offsetWidth + 20 : clientWidth * 0.8;
    setActiveCard(Math.round(scrollLeft / step));
  }, []);

  useEffect(() => {
    updateScrollState();
  }, [updateScrollState, cards.length]);

  const scrollByCards = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>("[data-card]");
    const step = firstCard ? firstCard.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const scrollToCard = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>("[data-card]");
    const step = firstCard ? firstCard.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollTo({ left: index * step, behavior: "smooth" });
  };

  // ── Full-size card (used in the ≤2 layout) ──
  const BigCard = ({ card, index }: { card: Card; index: number }) => (
    <div
      className="relative h-[500px] md:h-[600px] lg:h-[765px] rounded-[10px] overflow-hidden transition-all duration-[1400ms] ease-in-out group flex-shrink-0 w-full sm:w-auto cursor-pointer"
      style={{ width: isMobile ? "100%" : getModelWidth(index) }}
      onMouseEnter={() => !isMobile && setHoveredModel(index)}
      onMouseLeave={() => !isMobile && setHoveredModel(null)}
      onClick={() => { track("model_card_click", { model: card.slug }); navigate(card.slug); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); track("model_card_click", { model: card.slug }); navigate(card.slug); } }}
      role="link"
      tabIndex={0}
      aria-label={`${cardCopy.explore} ${card.name}`}
      data-model-slug={card.slug}
    >
      <div className="absolute inset-0 transition-transform duration-1000 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110 pointer-events-none z-0">
        {card.imageUrl ? (
          <OptimizedImage src={card.imageUrl} alt={card.name} className="w-full h-full object-cover" loading="eager" blurColor="#1a1a1a" />
        ) : (
          <div className="w-full h-full bg-gray-800" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-10" />
      <div className="absolute top-0 left-0 right-0 h-[304px] pointer-events-none z-10">
        <div className="w-full h-full bg-gradient-to-b from-black/30 to-transparent" />
      </div>
      <div className="absolute inset-0 bg-black/20 pointer-events-none z-10" />
      <div className="absolute inset-0 flex flex-col items-center justify-between px-6 py-8 md:py-12 lg:py-[49px] pointer-events-none z-20">
        <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[24px] md:text-[28px] lg:text-[34px] text-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110">
          {card.name}
        </h3>
        <div className="flex flex-col gap-4 md:gap-6 items-center w-full max-w-[408px] transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]">
          <div className="font-['Inter',sans-serif] font-semibold text-center text-white">
            <p className="mb-2">
              <span className="text-[18px] md:text-[20px]">{card.size} · </span>
              <span className="font-['Inter',sans-serif] font-normal font-normal text-[14px] md:text-[16px]">{card.dimensions}</span>
            </p>
            <p className="font-['Inter',sans-serif] font-normal font-normal text-[14px] md:text-[16px]">{card.description}</p>
          </div>
          <div className="w-full bg-white text-[#191919] px-6 py-3 md:px-[22px] md:py-[16px] rounded-[8px] font-['Inter',sans-serif] font-normal text-[16px] md:text-[20px] text-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:shadow-lg">
            {cardCopy.explore} {card.name}
          </div>
        </div>
      </div>
    </div>
  );

  // ── Compact card (used in the >2 scroll layout) ──
  const CompactCard = ({ card }: { card: Card }) => (
    <div
      data-card
      className="snap-start shrink-0 w-[80%] xs:w-[70%] sm:w-[48%] md:w-[33%] lg:w-[360px] relative h-[440px] md:h-[520px] rounded-[10px] overflow-hidden group cursor-pointer"
      onClick={() => { track("model_card_click", { model: card.slug }); navigate(card.slug); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); track("model_card_click", { model: card.slug }); navigate(card.slug); } }}
      role="link"
      tabIndex={0}
      aria-label={`${cardCopy.explore} ${card.name}`}
      data-model-slug={card.slug}
    >
      <div className="absolute inset-0 transition-transform duration-1000 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110 pointer-events-none z-0">
        {card.imageUrl ? (
          <OptimizedImage src={card.imageUrl} alt={card.name} className="w-full h-full object-cover" loading="lazy" blurColor="#1a1a1a" />
        ) : (
          <div className="w-full h-full bg-gray-800" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/25 pointer-events-none z-10" />
      <div className="absolute inset-0 flex flex-col items-center justify-between px-5 py-7 md:py-9 pointer-events-none z-20">
        <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-white text-[22px] md:text-[26px] text-center">{card.name}</h3>
        <div className="flex flex-col gap-3 items-center w-full max-w-[340px]">
          <div className="font-['Inter',sans-serif] font-semibold text-center text-white">
            <p className="mb-1.5">
              <span className="text-[16px] md:text-[18px]">{card.size} · </span>
              <span className="font-['Inter',sans-serif] font-normal font-normal text-[13px] md:text-[14px]">{card.dimensions}</span>
            </p>
            <p className="font-['Inter',sans-serif] font-normal font-normal text-[13px] md:text-[14px]">{card.description}</p>
          </div>
          <div className="w-full bg-white text-[#191919] px-5 py-3 rounded-[8px] font-['Inter',sans-serif] font-normal text-[15px] md:text-[17px] text-center transition-all duration-500 group-hover:shadow-lg">
            {cardCopy.explore} {card.name}
          </div>
        </div>
      </div>
    </div>
  );

  if (cards.length === 0) return null;

  return (
    <section className="bg-[#060606] w-full">
      <div className="flex justify-center px-4 sm:px-6 md:px-8 py-12 md:py-16 lg:py-[77px]">
        {isScrollLayout ? (
          // ── >2 models: horizontal scroll with peek, arrows and dots ──
          <div className="w-full max-w-[1280px] relative">
            <div
              ref={scrollRef}
              onScroll={updateScrollState}
              className={`flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth ${
                isOverflowing ? "justify-start" : "justify-center"
              }`}
            >
              {cards.map((card) => (
                <CompactCard key={card.id} card={card} />
              ))}
            </div>

            {/* Left arrow */}
            <button
              onClick={() => scrollByCards(-1)}
              className={`hidden sm:flex absolute left-2 top-[220px] md:top-[260px] -translate-y-1/2 items-center justify-center w-12 h-12 rounded-full bg-white/90 hover:bg-white text-black shadow-lg transition-all z-30 ${
                canScrollLeft ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
              aria-label="Previous models"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Right arrow — signals hidden cards */}
            <button
              onClick={() => scrollByCards(1)}
              className={`hidden sm:flex absolute right-2 top-[220px] md:top-[260px] -translate-y-1/2 items-center justify-center w-12 h-12 rounded-full bg-white/90 hover:bg-white text-black shadow-lg transition-all z-30 ${
                canScrollRight ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
              aria-label="Next models"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            {/* Dots — only when some cards are hidden off-screen */}
            {isOverflowing && (
              <div className="flex justify-center items-center gap-2.5 mt-6">
                {cards.map((card, i) => (
                  <button
                    key={card.id}
                    onClick={() => scrollToCard(i)}
                    aria-label={`Go to ${card.name}`}
                    className={`rounded-full transition-all duration-300 ${
                      activeCard === i ? "w-6 h-2 bg-white" : "w-2 h-2 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : isMobile ? (
          // ── ≤2 models, mobile slider ──
          <div className="w-full max-w-[1280px] relative">
            <div className="overflow-hidden">
              <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
                {cards.map((card, index) => (
                  <BigCard key={card.id} card={card} index={index} />
                ))}
              </div>
            </div>
            {cards.length > 1 && (
              <>
                <button
                  onClick={() => { prevSlide(); setIsAutoPlaying(false); }}
                  disabled={currentSlide === 0}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white disabled:opacity-30 text-black p-3 rounded-full transition-all z-20 shadow-lg"
                  aria-label="Previous model"
                >
                  <ChevronLeft className="w-8 h-8" />
                </button>
                <button
                  onClick={() => { nextSlide(); setIsAutoPlaying(false); }}
                  disabled={currentSlide === cards.length - 1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white disabled:opacity-30 text-black p-3 rounded-full transition-all z-20 shadow-lg"
                  aria-label="Next model"
                >
                  <ChevronRight className="w-8 h-8" />
                </button>
              </>
            )}
          </div>
        ) : (
          // ── ≤2 models, desktop side-by-side ──
          <div className="hidden sm:flex w-full max-w-[1280px] gap-4 md:gap-5 lg:gap-[20px]">
            {cards.map((card, index) => (
              <BigCard key={card.id} card={card} index={index} />
            ))}
          </div>
        )}
      </div>
      <p className="font-['Inter',sans-serif] text-center text-[13px] text-white/60 px-6 pb-10 max-w-3xl mx-auto">{cardCopy.note}</p>
    </section>
  );
}
