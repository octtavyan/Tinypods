import { localize } from "../utils/siteLocale";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Check, X, Expand } from "lucide-react";
import { SpecList, QuickFact, FACT_ICONS } from "./editorial/SpecBlocks";
import { formatArea } from "./editorial/ui";
import { buildDefaultModelDetailsContent, buildDefaultModelDetailsContentRo } from "../utils/model-defaults";
import { ModelMosaic } from "./editorial/ModelMosaic";
import { ModelEditorial, profileFor } from "./editorial/ModelEditorial";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { OptimizedImage } from "./OptimizedImage";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import svgPaths from "../imports/svg-8jsx2fn4su";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { useModels, getModelName } from "../contexts/ModelsContext";
import { Breadcrumbs } from "./editorial/Breadcrumbs";
import { useSeo, breadcrumbLd } from "../utils/seo";
import { fill, UI } from "../content/copy";
import { ADDONS, ADDON_COPY, formatEur } from "../content/addons";
import { track } from "../utils/analytics";
import { useRo } from "../utils/autoTranslate";
import { resolveOffers, parsePrice } from "../utils/offers";
import { Skeleton, SkeletonText, SkeletonHeading, SkeletonImage } from "./ui/skeleton";
import { FullscreenGallery } from "./FullscreenGallery";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface ModelDetailContent {
  name: string;
  baseStructurePrice: string;
  baseStructurePriceVat: string;
  turnkeyPrice: string;
  turnkeyPriceVat: string;
  mainImage?: MediaItem[];
  galleryImages?: MediaItem[];
  specs: string;
  details: string;
  baseStructureTitle: string;
  baseStructureItems: string[];
  turnkeyTitle: string;
  turnkeyItems: string[];
  askForInfoButton: string;
  /** Set in the admin once the detailed specification, prices and inclusions are approved for publication. */
  specApproved?: boolean;
  vatTreatment?: "included" | "excluded" | "";
  basePriceApproved?: boolean;
  turnkeyPriceApproved?: boolean;
  scopeNote?: string;
  technicalSpecApproved?: boolean;
  floorPlanImages?: MediaItem[];
  timelineStep1Title: string;
  timelineStep1Description: string;
  timelineStep2Title: string;
  timelineStep2Description: string;
  timelineStep3Title: string;
  timelineStep3Description: string;
  timelineImage?: MediaItem[];
}

interface ModelDetailPageProps {
  modelId: string;
}

/** Removes paragraph blocks that make unsupported claims (material comparisons, fire/pest/moisture, warranty periods). */
export function scrubClaims(text: string): string {
  const bad = /30\s?%?\s?(to|-|–)\s?50\s?%|lighter than|fire[ -]?(resist|proof)|highly resistant|pest|moisture[ -]?proof|warrant|garan[tț]|\b\d+[- ]?year|ani\b.*garan/i;
  return (text || '').split(/\n\s*\n/).filter((b) => !bad.test(b)).join('\n\n');
}

/** Fixed day/week promises are not approved for publication; fall back to neutral timeline wording. */
function safeTimeline(c: ModelDetailContent, lang: string): ModelDetailContent {
  const d = lang === 'ro' ? buildDefaultModelDetailsContentRo({ nameEn: '', size: '', dimensions: '' } as any) : buildDefaultModelDetailsContent({ nameEn: '', size: '', dimensions: '' } as any);
  const bad = (t?: string) => !t || /\d/.test(t);
  return {
    ...c,
    timelineStep1Title: d.timelineStep1Title, timelineStep2Title: d.timelineStep2Title, timelineStep3Title: d.timelineStep3Title,
    timelineStep1Description: bad(c.timelineStep1Description) ? d.timelineStep1Description : c.timelineStep1Description,
    timelineStep2Description: bad(c.timelineStep2Description) ? d.timelineStep2Description : c.timelineStep2Description,
    timelineStep3Description: bad(c.timelineStep3Description) ? d.timelineStep3Description : c.timelineStep3Description,
  };
}

import {modelView} from "../utils/analytics";

export function ModelDetailPage({ modelId }: ModelDetailPageProps) {
  const { language , locale} = useLanguage();
  const { models } = useModels();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Resolve the incoming modelId (which may be a slug or a detail pageId) to a
  // registry entry so both builtin and admin-added models route/highlight correctly.
  const registryModel = models.find((m) => m.slug === modelId || m.id === modelId);
  const [showContactModal, setShowContactModal] = useState(false);
  // Removed isLoading state - content displays immediately as it loads
  const [showConfigButton, setShowConfigButton] = useState(false);
  const [showFullscreenGallery, setShowFullscreenGallery] = useState(false);
  
  // Determine which menu item should be highlighted based on modelId
  // modelId can be "black-star-detail", "black-star", "blackstar", "bunky-detail", "bunky", "bunkie"
  const getCurrentPage = () => {
    // Prefer the registry slug so the header "Models" dropdown highlights any model.
    if (registryModel) {
      if (registryModel.id === 'black-star-detail') return 'blackstar';
      if (registryModel.id === 'bunky-detail') return 'bunky';
      return registryModel.slug;
    }
    const lowerModelId = modelId.toLowerCase();
    if (lowerModelId.includes('black') || lowerModelId.includes('star')) {
      return 'blackstar';
    } else if (lowerModelId.includes('bunk')) {
      return 'bunky';
    }
    return 'home';
  };
  
  const currentPage = getCurrentPage();
  // Registry first; before it loads (or for unknown ids) derive the slug from the URL id so each model keeps its own copy and metadata.
  const slugForModel = registryModel?.slug || (['nova', 'bunky', 'black-star'].find((k) => modelId.toLowerCase().includes(k)) ?? (modelId.toLowerCase().includes('bunk') ? 'bunky' : modelId.toLowerCase().includes('black') ? 'black-star' : modelId));

  // Default fallback content function - must be defined before use
  const getDefaultContent = (modelId: string, currentLanguage: string = 'en'): ModelDetailContent => {
    // Unverified specs/prices are never hard-coded: defaults are neutral until the CMS record loads.
    const entry = registryModel || ({ nameEn: modelId.includes('nova') ? 'Nova' : modelId.includes('bunk') ? 'Bunkie' : 'Black Star', size: '', dimensions: '' } as any);
    const base: any = currentLanguage === 'ro' ? buildDefaultModelDetailsContentRo(entry) : buildDefaultModelDetailsContent(entry);
    return base as ModelDetailContent;
  };

  // Initialize with defaults so the page renders INSTANTLY — CMS data upgrades in background
  const [content, setContent] = useState<ModelDetailContent>(getDefaultContent(modelId, language));
  const [galleryImages, setGalleryImages] = useState<MediaItem[]>([]);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  // Detailed specs/prices/inclusions from the CMS are only published once approved (specApproved) and never include unsupported claims.
  const approved = !!content.specApproved;
  const safeDefaults: any = language === 'ro'
    ? buildDefaultModelDetailsContentRo({ nameEn: '', size: registryModel?.size || '', dimensions: registryModel?.dimensions || '' } as any)
    : buildDefaultModelDetailsContent({ nameEn: '', size: registryModel?.size || '', dimensions: registryModel?.dimensions || '' } as any);
  // Free-form CMS technical text is published only with its own explicit approval (master switch AND technicalSpecApproved),
  // because older records contain unverified equipment, insulation and warranty claims.
  const techApproved = approved && !!content.technicalSpecApproved;
  const specsText = techApproved ? scrubClaims(content.specs) : safeDefaults.specs;
  const detailsText = techApproved ? scrubClaims(content.details) : safeDefaults.details;
  const offers = resolveOffers(content);
  const [pending,setPending] = useState(true);
  const addonLang: "en" | "ro" = language === "ro" ? "ro" : "en";
  const addonCopy = ADDON_COPY[addonLang];
  const modelProfile0 = profileFor(slugForModel, registryModel?.descriptionEn || "");
  const T = useRo({ ui: UI, profile: { tagline: modelProfile0.tagline, layout: modelProfile0.layout, capacity: modelProfile0.capacity || "" } });
  const ui = T.ui;
  const modelProfile = { ...modelProfile0, ...T.profile, capacity: T.profile.capacity || undefined };
  const shortDescription = modelProfile.tagline;
  const floorPlans: MediaItem[] = Array.isArray((content as any).floorPlanImages) ? (content as any).floorPlanImages : [];
  useEffect(() => {
    const send = () => { if (cmsLoaded && registryModel) modelView(slugForModel); };
    send();
    window.addEventListener("tinypods:ready",send);
    return () => window.removeEventListener("tinypods:ready",send);
  }, [cmsLoaded,slugForModel,registryModel]);
  const seoProfile = profileFor(slugForModel, registryModel?.descriptionEn || "");
  const seoName = registryModel ? getModelName(registryModel, 'en') : content.name;
  const seoVars = { name: seoName, area: formatArea(registryModel?.size), dims: registryModel?.dimensions };
  useSeo({
    title: fill(seoProfile.seoTitle, seoVars),
    description: fill(seoProfile.seoDescription, seoVars),
    path: `/model/${slugForModel}`,
    image: galleryImages[0]?.url,
    jsonLd: [
      breadcrumbLd([{ name: "Home", path: "/" }, { name: "Models", path: "/models" }, { name: seoName }]),
      // Product/Offer markup only for a complete, approved, publicly visible price (never assumed availability or reviews).
      ...(offers.turnkey && parsePrice(offers.turnkey.price)
        ? [{
            "@type": "Product",
            name: `${seoName} (${offers.turnkey.title})`,
            description: fill(seoProfile.seoDescription, seoVars),
            brand: { "@type": "Brand", name: "Tinypods" },
            ...(galleryImages[0]?.url ? { image: [galleryImages[0].url] } : {}),
            offers: {
              "@type": "Offer",
              url: `https://www.tinypods.ro/model/${slugForModel}`,
              priceCurrency: parsePrice(offers.turnkey.price)!.currency,
              price: parsePrice(offers.turnkey.price)!.value,
              priceSpecification: { "@type": "PriceSpecification", price: parsePrice(offers.turnkey.price)!.value, priceCurrency: parsePrice(offers.turnkey.price)!.currency, valueAddedTaxIncluded: offers.turnkey.vat === "included" },
            },
          }]
        : []),
    ],
  });
  // The registry (admin Models) is the source of truth for the visible name; CMS legacy names (Bunky/Blackstar) are ignored.
  const displayName = registryModel ? getModelName(registryModel, language) : content.name;
  
  // Load model content from Supabase on mount and language change
  useEffect(() => {
    let isMounted = true;
    
    const loadContent = async () => {
      try {
        // Resolve the CMS detail pageId. The registry is the source of truth;
        // fall back to the legacy map / raw modelId for safety.
        const pageIdMap: Record<string, string> = {
          'black-star': 'black-star-detail',
          'bunky': 'bunky-detail'
        };

        const pageId = registryModel?.id || pageIdMap[modelId] || modelId;
        
        // Only load current model section - prices loaded by shared context
        const currentModelSection = await getSection(pageId, 'Model Details');
        
        if (!isMounted) return;
        if (registryModel || pageIdMap[modelId]) setCmsLoaded(true); // not final until the registry resolves the real page id
        
        if (currentModelSection) {
          // Get localized content
          const localizedContent = getLocalizedContent(currentModelSection, language);
          
          setContent(safeTimeline(localizedContent as ModelDetailContent, language));
          
          // Set gallery images
          if (localizedContent.galleryImages) {
            setGalleryImages(localizedContent.galleryImages);
          }
        }
        // If no CMS data, defaults are already showing
      } catch (err) {
        if (isMounted) setCmsLoaded(true); // Defaults are already showing — no action needed
      }
    };

    setPending(true);
    const fallback = window.setTimeout(() => { if (isMounted) setPending(false); },8000);
    loadContent().finally(() => {
      window.clearTimeout(fallback);
      if (isMounted) setPending(false);
    });
    
    return () => {
      window.clearTimeout(fallback);
      isMounted = false;
    };
  }, [modelId, language, registryModel?.id]);

  // Scroll detection for showing/hiding mobile button
  useEffect(() => {
    const handleScroll = () => {
      // Show button after scrolling down 400px
      if (window.scrollY > 400) {
        setShowConfigButton(true);
      } else {
        setShowConfigButton(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const Logo = () => (
    <div className="h-[92.144px] relative w-[232.485px]">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 233 93">
        <g clipPath="url(#clip0_10_2435)">
          <g>
            <path d={svgPaths.p31936080} fill="#060606" />
            <path d={svgPaths.p1d3a04c0} fill="#060606" />
            <path d={svgPaths.p68d0300} fill="#060606" />
            <path d={svgPaths.p1fa1a100} fill="#060606" />
            <path d={svgPaths.p2ef36800} fill="#060606" />
            <path d={svgPaths.p14d30180} fill="#060606" />
            <path d={svgPaths.p99c4c00} fill="#060606" />
            <path d={svgPaths.p36d0eb00} fill="#060606" />
          </g>
          <g>
            <path d={svgPaths.p22734bf0} fill="#FE4747" />
            <path d={svgPaths.p35883800} fill="#FE4747" />
            <path d={svgPaths.p2c3d0800} fill="#FE4747" />
          </g>
        </g>
        <defs>
          <clipPath id="clip0_10_2435">
            <rect fill="white" height="92.1439" width="232.485" />
          </clipPath>
        </defs>
      </svg>
    </div>
  );

  const currentImage = galleryImages[currentImageIndex] || galleryImages[0];
  
  const handleThumbnailClick = (index: number) => {
    setCurrentImageIndex(index);
  };

  const handlePreviousImage = () => {
    if (galleryImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (galleryImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1));
  };

  // Touch swipe support for main image
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);

  const handleMainImageTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    touchMoveRef.current = null;
    setSwipeOffset(0);
  }, []);

  const handleMainImageTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1 || !touchStartRef.current) return;
    const touch = e.touches[0];
    touchMoveRef.current = { x: touch.clientX, y: touch.clientY };
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    // Only track horizontal swipes (not vertical scrolling)
    if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 10) {
      e.preventDefault();
      setSwipeOffset(dx);
    }
  }, []);

  const handleMainImageTouchEnd = useCallback(() => {
    const start = touchStartRef.current;
    const end = touchMoveRef.current;
    
    if (start && end && galleryImages.length > 1) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const elapsed = Date.now() - start.time;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      
      const SWIPE_THRESHOLD = 50;
      const isQuickSwipe = elapsed < 300 && absDx > 30;
      
      if ((absDx > SWIPE_THRESHOLD || isQuickSwipe) && absDx > absDy * 1.2) {
        if (dx < 0) {
          handleNextImage();
        } else {
          handlePreviousImage();
        }
      }
    }
    
    touchStartRef.current = null;
    touchMoveRef.current = null;
    setSwipeOffset(0);
  }, [galleryImages.length, handleNextImage, handlePreviousImage]);

  // Removed dead code: toggleConfig, handleAskForInfo, handleFormSubmit
  // ContactModal now handles all form logic internally

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <Header currentPage={currentPage} />
      
      {/* Charcoal strip behind the transparent header only */}
      <div className="bg-[#202321] h-[84px]" aria-hidden />

      <main className="bg-[#F5F4EF]">
        {/* 1-3. Name, positioning, external footprint / dimensions / layout */}
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] pt-10 sm:pt-14">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Models', href: '/models' }, { label: displayName }]} />
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
            <h1 className="font-['Manrope','Inter',sans-serif] font-semibold tracking-[-0.025em] leading-[1.04] text-[44px] sm:text-[64px] lg:text-[80px] text-[#202321]">{displayName}</h1>
            <button
              onClick={() => { track("quote_cta_click", { model: slugForModel, place: "title" }); setShowContactModal(true); }}
              className="shrink-0 min-h-[52px] bg-[#202321] hover:bg-[#383c39] text-white font-['Inter',sans-serif] px-8 rounded-xl text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E] sm:mb-2"
            >
              {ui.configureYours}
            </button>
          </div>
          <p className="font-['Inter',sans-serif] mt-4 max-w-2xl text-[17px] sm:text-[19px] leading-[1.6] text-[#4a4d48]">{shortDescription}</p>

          {/* External footprint / dimensions / layout / price on one level */}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <QuickFact icon={FACT_ICONS.Ruler} label={ui.floorArea} value={formatArea(registryModel?.size)} />
            <QuickFact icon={FACT_ICONS.Move} label={ui.dimensions} value={registryModel?.dimensions} />
            <QuickFact icon={FACT_ICONS.Home} label={ui.layout} value={modelProfile.layout} />
            {offers.turnkey ? (
              <QuickFact icon={FACT_ICONS.Tag} label={offers.turnkey.vat === 'included' ? ui.turnkeyPriceIncl : ui.turnkeyPriceExcl} value={offers.turnkey.price} />
            ) : (
              <QuickFact icon={FACT_ICONS.Tag} label={ui.turnkeyTitle} value={pending ? (localize(locale, "Loading price…", "Se încarcă prețul…")) : ui.requestQuoteBlock} />
            )}
          </div>
          <p className="mt-3 font-['Inter',sans-serif] text-[13px] text-[#73766F]">{ui.footprintNote}</p>

          {/* 6. Gallery and approved floor plan */}
          <div className="mt-8">
            {!cmsLoaded && galleryImages.length === 0 ? (
              // Reserve the gallery's space while the CMS content loads to avoid layout shift.
              <div aria-hidden className="h-[320px] sm:h-[460px] lg:h-[600px] rounded-[20px] sm:rounded-[28px] bg-[#E6E3DA] animate-pulse motion-reduce:animate-none" />
            ) : galleryImages.length > 0 ? (
              <ModelMosaic images={galleryImages} alt={`Tinypods ${displayName} modular tiny home${registryModel?.dimensions ? `, ${registryModel.dimensions} footprint` : ''}`} />
            ) : (
              <div className="rounded-[20px] sm:rounded-[28px] bg-[#D8D4CA] aspect-[16/7] flex items-center justify-center text-[#73766F] font-['Inter',sans-serif] text-[15px]">{ui.photoSoon}</div>
            )}
          </div>
          {floorPlans.length > 0 && (
            <figure className="mt-6 rounded-2xl bg-white border border-[#202321]/10 p-5 sm:p-8">
              <h2 className="font-['Manrope','Inter',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{ui.floorPlanTitle}</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {floorPlans.map((f, i) => (
                  <img key={f.id || i} src={f.url} alt={`${displayName} ${ui.floorPlanTitle.toLowerCase()}`} loading="lazy" decoding="async" className="w-full h-auto rounded-lg bg-[#F5F4EF]" />
                ))}
              </div>
              <figcaption className="mt-3 font-['Inter',sans-serif] text-[13px] text-[#73766F]">{ui.floorPlanIllustrative}</figcaption>
            </figure>
          )}
        </div>

        {/* 7-9. Overview, ways to use, space planning */}
        <ModelEditorial part="intro" slug={slugForModel} name={displayName} size={registryModel?.size} dimensions={registryModel?.dimensions} description={registryModel?.descriptionEn} />

        {/* 9. Key technical specifications */}
        <section aria-label={ui.keySpecs} className="bg-white">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-16 sm:py-24">
            <p className="font-['Inter',sans-serif] text-[12px] tracking-[0.18em] uppercase font-medium mb-5 text-[#B9784E]">{ui.keySpecs}</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
              <div>
                <h2 className="font-['Manrope','Inter',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{ui.dimensions}</h2>
                <SpecList text={specsText} hideInsulationThickness={slugForModel === "bunky"} />
              </div>
              <div>
                <h2 className="font-['Manrope','Inter',sans-serif] text-[24px] font-semibold text-[#202321] mb-4">{ui.configuration}</h2>
                <SpecList text={detailsText} />
              </div>
            </div>
          </div>
        </section>

        {/* 10. Configuration options and inclusions (only complete, approved offers) */}
        <section aria-label={ui.configInclusions} className="bg-[#F5F4EF]">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-16 sm:py-24">
            <h2 className="font-['Manrope','Inter',sans-serif] text-[28px] sm:text-[36px] font-semibold text-[#202321] mb-8">{ui.configInclusions}</h2>
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-10 items-start">
              <div>
            {offers.turnkey ? (
              <>
                <article className="bg-white border border-[#202321]/10 rounded-2xl p-6 sm:p-8">
                  <h3 className="font-['Manrope','Inter',sans-serif] text-[22px] font-semibold text-[#202321]">{ui.turnkeyTitle}</h3>
                  <p className="mt-1 font-['Manrope','Inter',sans-serif] text-[28px] font-semibold text-[#B9784E]">{offers.turnkey.price}</p>
                  <p className="font-['Inter',sans-serif] text-[14px] text-[#73766F]">{offers.turnkey.vat === 'included' ? ui.vatIncluded : ui.vatExcluded}</p>
                  <ul className="mt-5 space-y-2">
                    {offers.turnkey.items.map((t) => (
                      <li key={t} className="flex gap-2.5 font-['Inter',sans-serif] text-[15px] text-[#4a4d48]"><Check className="w-4 h-4 mt-1 shrink-0 text-[#A8B2A0]" aria-hidden />{t}</li>
                    ))}
                  </ul>
                </article>
                {offers.scopeNote && <p className="mt-4 font-['Inter',sans-serif] text-[14px] text-[#4a4d48]">{offers.scopeNote}</p>}
              </>
            ) : (
              <p className="font-['Inter',sans-serif] text-[16px] leading-[1.7] text-[#4a4d48]">{ui.quoteBlockText}</p>
            )}

              </div>

            {/* Optional extras: same prices on every model, listed separately from (and never included in) the Turnkey price */}
            <div aria-labelledby="extras-title">
              <h3 id="extras-title" className="font-['Manrope','Inter',sans-serif] text-[22px] sm:text-[26px] font-semibold text-[#202321]">{addonCopy.title}</h3>
              <p className="mt-2 font-['Inter',sans-serif] text-[15px] leading-[1.7] text-[#4a4d48]">{addonCopy.intro}</p>
              <ul className="mt-6 grid gap-4">
                {ADDONS.map((a) => (
                  <li key={a.id} className="bg-white border border-[#202321]/10 rounded-2xl p-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="font-['Manrope','Inter',sans-serif] text-[18px] font-semibold text-[#202321]">{a.name[addonLang]}</h4>
                      <p className="shrink-0 font-['Manrope','Inter',sans-serif] text-[18px] font-semibold text-[#B9784E]">+{formatEur(a.price)}</p>
                    </div>
                    {a.includes && (
                      <p className="mt-2 font-['Inter',sans-serif] text-[14px] text-[#4a4d48]"><span className="text-[#73766F]">{addonCopy.includes}: </span>{a.includes[addonLang].join(", ")}</p>
                    )}
                  </li>
                ))}
              </ul>
              <button onClick={() => setShowContactModal(true)} className="mt-6 min-h-[48px] rounded-xl bg-[#202321] hover:bg-[#383c39] text-white font-['Inter',sans-serif] px-7 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E]">{ui.configureYours}</button>
            </div>
            </div>
          </div>
        </section>

        {/* 11. Delivery / site planning note */}
        <section aria-label={ui.deliveryTitle} className="bg-white">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-14 sm:py-20 grid lg:grid-cols-2 gap-8">
            <h2 className="font-['Manrope','Inter',sans-serif] text-[28px] sm:text-[36px] font-semibold text-[#202321]">{ui.deliveryTitle}</h2>
            <p className="font-['Inter',sans-serif] text-[16px] sm:text-[17px] leading-[1.7] text-[#4a4d48]">{ui.deliveryNote}</p>
          </div>
        </section>

        {/* 12-14. Construction, model FAQ, related models, final CTA */}
        <ModelEditorial part="outro" slug={slugForModel} name={displayName} size={registryModel?.size} dimensions={registryModel?.dimensions} description={registryModel?.descriptionEn} />
      </main>

      {/* Footer */}
      <Footer />
      
      {/* Mobile Sticky Configure Button - Shows only when scrolled, with proper spacing from WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      {/* Desktop Sticky Configure Button - Positioned above WhatsApp */}
      <button
        onClick={() => setShowContactModal(true)}
        className={`hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>
      
      {/* Contact Modal - prices loaded internally via ModelPricesContext */}
      <ContactFormSwitch 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        preselectedModel={registryModel ? getModelName(registryModel, 'en') : displayName}
        preselectedConfig={undefined}
      />

      {/* Fullscreen Gallery Lightbox */}
      <FullscreenGallery
        images={galleryImages}
        initialIndex={currentImageIndex}
        isOpen={showFullscreenGallery}
        onClose={() => setShowFullscreenGallery(false)}
      />
    </div>
  );
}