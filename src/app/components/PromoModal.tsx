import { useEffect } from "react";
import { X, Sun } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import type { PromoItem } from "../contexts/SiteSettingsContext";
import type { CatalogModel } from "../contexts/useModelCatalog";

interface PromoCardProps {
  promo: PromoItem;
  models: CatalogModel[];
  lang: "en" | "ro";
  onPrimary: () => void;
  onClose: () => void;
  preview?: boolean;
}

/** The promo panel. Shared by the live modal and the admin preview. */
export function PromoCard({ promo, models, lang, onPrimary, onClose, preview }: PromoCardProps) {
  const ro = lang === "ro";
  const t = {
    headline: ro ? promo.headlineRo : promo.headlineEn,
    sub: ro ? promo.subRo : promo.subEn,
    tagline: ro ? promo.taglineRo : promo.taglineEn,
    body: ro ? promo.bodyRo : promo.bodyEn,
    primary: ro ? promo.primaryRo : promo.primaryEn,
    secondary: ro ? promo.secondaryRo : promo.secondaryEn,
    footer: (() => {
      const raw = (ro ? promo.footerRo : promo.footerEn) || "";
      const until = promo.expiresAt ? new Date(`${promo.expiresAt}T00:00:00`).toLocaleDateString(ro ? "ro-RO" : "en-GB") : "";
      // Generic urgency text is replaced by the real end date.
      if (/limited stock|offer ends soon|stoc limitat/i.test(raw) || !raw) return until ? (ro ? `Ofertă valabilă până la ${until}` : `Offer valid until ${until}`) : "";
      return raw;
    })(),
    closeLabel: ro ? "Închide" : "Close",
  };

  const count = models.length;
  const cols = count <= 1 ? "grid-cols-1" : count === 2 || count === 4 ? "grid-cols-2" : "grid-cols-3";
  const aspect = count === 1 ? "aspect-[16/9]" : count >= 3 && count !== 4 ? "aspect-square" : "aspect-[4/3]";

  return (
    <div
      className={`relative w-full max-w-[400px] sm:max-w-[540px] bg-white rounded-[18px] sm:rounded-[20px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.25)] p-6 sm:p-10 text-black ${
        preview ? "" : "max-h-[92vh] overflow-y-auto"
      }`}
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
          {t.headline || (preview ? <span className="text-black/30 italic">Headline</span> : null)}
        </h2>

        {(t.sub || preview) && (
          <p
            style={{ fontSize: "clamp(15px, 3.5vw, 18px)", fontWeight: 500, lineHeight: 1.35 }}
            className="mt-2 sm:mt-3 text-black/80"
          >
            {t.sub || <span className="text-black/30 italic">Sub-headline</span>}
          </p>
        )}

        {t.tagline && (
          <p
            style={{ fontSize: "clamp(18px, 4vw, 20px)", lineHeight: 1.35 }}
            className="mt-3 sm:mt-5 italic text-[#2f8f6f]"
          >
            “{t.tagline}”
          </p>
        )}

        {t.body && (
          <p
            style={{ fontSize: "clamp(13.5px, 3.2vw, 15px)", lineHeight: 1.55 }}
            className="mt-3 sm:mt-4 text-black/70"
          >
            {t.body}
          </p>
        )}

        {count > 0 && (
          <div className={`w-full mt-4 sm:mt-5 grid ${cols} gap-2.5 sm:gap-3 ${count > 6 ? "max-h-[300px] overflow-y-auto" : ""}`}>
            {models.map((m) => (
              <div key={m.id} className="text-left select-none">
                <div className={`${aspect} overflow-hidden rounded-[12px] bg-[#f1f1f0]`}>
                  {m.image && (
                    <img
                      src={m.image}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      loading="lazy"
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  )}
                </div>
                <p className="mt-1.5 text-[13px] font-semibold text-black/85 leading-tight">
                  {ro ? m.nameRo : m.nameEn}
                  {m.size && <span className="ml-1.5 font-normal text-black/45">{m.size}</span>}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="w-full mt-4 sm:mt-5 flex flex-col gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onPrimary}
            style={{ fontWeight: 700, fontSize: "clamp(13px, 3vw, 14px)" }}
            className="w-full min-h-[42px] sm:min-h-[44px] rounded-[10px] bg-[#2f8f6f] hover:bg-[#267559] text-white transition-colors px-5"
          >
            {t.primary || (preview ? "Primary Button" : "")}
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{ fontWeight: 500, fontSize: "clamp(13px, 3vw, 14px)" }}
            className="w-full min-h-[42px] sm:min-h-[44px] rounded-[10px] bg-[#f1f1f0] hover:bg-[#e6e6e4] text-black/80 transition-colors px-5"
          >
            {t.secondary || (preview ? "Secondary Button" : "")}
          </button>
        </div>

        {t.footer && (
          <p style={{ fontSize: "11.5px", letterSpacing: "0.02em" }} className="mt-4 sm:mt-5 text-black/45 uppercase">
            {t.footer}
          </p>
        )}
      </div>
    </div>
  );
}

interface PromoModalProps {
  isOpen: boolean;
  promo: PromoItem | null;
  models: CatalogModel[];
  onClose: () => void;
  onPrimary: () => void;
}

export function PromoModal({ isOpen, promo, models, onClose, onPrimary }: PromoModalProps) {
  const { language } = useLanguage();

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

  if (!isOpen || !promo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-modal-headline"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-[92%] max-w-[400px] sm:max-w-[540px] animate-in zoom-in-95 duration-200">
        <PromoCard promo={promo} models={models} lang={language} onPrimary={onPrimary} onClose={onClose} />
      </div>
    </div>
  );
}
