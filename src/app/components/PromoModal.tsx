import { useEffect } from "react";
import { X, Sun } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

interface PromoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrimary: () => void;
}

const COPY = {
  en: {
    headline: "Summer Stock Sale",
    sub: "Up to 10% OFF Ready Tiny Homes",
    tagline: "Your dream TinyPod is ready now – at the best price of the season.",
    body:
      "For a limited time only, save up to 10% on our most popular ready-to-deliver TinyPods. Fully equipped, high-quality homes with modern insulation and beautiful interiors — ready to move in immediately.",
    primary: "Yes, I am interested!",
    secondary: "No thank you",
    footer: "Limited stock • Offer ends soon",
    closeLabel: "Close",
  },
  ro: {
    headline: "Stoc de Vară",
    sub: "Până la 10% REDUCERE la Case Tiny gata de livrare",
    tagline: "TinyPod-ul tău de vis este gata acum – la cel mai bun preț al sezonului.",
    body:
      "Pentru o perioadă limitată, economisești până la 10% la cele mai populare TinyPods gata de livrare. Case complet echipate, de înaltă calitate, cu izolație modernă și interioare frumoase — gata să te muți imediat.",
    primary: "Da, sunt interesat!",
    secondary: "Nu, mulțumesc",
    footer: "Stoc limitat • Oferta se încheie curând",
    closeLabel: "Închide",
  },
} as const;

export function PromoModal({ isOpen, onClose, onPrimary }: PromoModalProps) {
  const { language } = useLanguage();
  const t = COPY[language === "ro" ? "ro" : "en"];

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-modal-headline"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[92%] max-w-[400px] sm:max-w-[540px] bg-white rounded-[18px] sm:rounded-[20px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.25)] p-6 sm:p-10 text-black animate-in zoom-in-95 duration-200"
      >
        <button
          type="button"
          aria-label={t.closeLabel}
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 w-9 h-9 rounded-full flex items-center justify-center text-black/60 hover:text-black hover:bg-black/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#e8f5f0] flex items-center justify-center mb-3 sm:mb-5">
            <Sun className="w-5 h-5 sm:w-6 sm:h-6 text-[#2f8f6f]" />
          </div>

          <h2
            id="promo-modal-headline"
            style={{ fontSize: "clamp(23px, 5vw, 30px)", fontWeight: 700, lineHeight: 1.15 }}
            className="tracking-tight"
          >
            {t.headline}
          </h2>

          <p
            style={{ fontSize: "clamp(15px, 3.5vw, 18px)", fontWeight: 500, lineHeight: 1.35 }}
            className="mt-2 sm:mt-3 text-black/80"
          >
            {t.sub}
          </p>

          <p
            style={{ fontSize: "clamp(18px, 4vw, 20px)", lineHeight: 1.35 }}
            className="mt-3 sm:mt-5 italic text-[#2f8f6f]"
          >
            “{t.tagline}”
          </p>

          <p
            style={{ fontSize: "clamp(13.5px, 3.2vw, 15px)", lineHeight: 1.55 }}
            className="mt-3 sm:mt-5 text-black/70"
          >
            {t.body}
          </p>

          <div className="w-full mt-5 sm:mt-7 flex flex-col gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onPrimary}
              style={{ fontWeight: 700 }}
              className="w-full min-h-[50px] sm:min-h-[54px] rounded-[12px] bg-[#2f8f6f] hover:bg-[#267559] text-white transition-colors px-5"
            >
              {t.primary}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{ fontWeight: 500 }}
              className="w-full min-h-[50px] sm:min-h-[54px] rounded-[12px] bg-[#f1f1f0] hover:bg-[#e6e6e4] text-black/80 transition-colors px-5"
            >
              {t.secondary}
            </button>
          </div>

          <p
            style={{ fontSize: "11.5px", letterSpacing: "0.02em" }}
            className="mt-4 sm:mt-5 text-black/45 uppercase"
          >
            {t.footer}
          </p>
        </div>
      </div>
    </div>
  );
}
