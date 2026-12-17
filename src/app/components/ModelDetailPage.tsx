import { localize } from "../utils/siteLocale";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Check, X, Expand } from "lucide-react";
import { SpecList, QuickFact, FACT_ICONS } from "./editorial/SpecBlocks";
import { formatArea } from "./editorial/ui";
import { buildDefaultModelDetailsContent, buildDefaultModelDetailsContentRo } from "../utils/model-defaults";
import { AddonPicker } from "./editorial/AddonPicker";
import { ModelArchitecture, useArchitectureCopy } from "./editorial/ModelArchitecture";
import configCopy from "../content/model-experience.json";
import { ModelShowcase } from "./editorial/ModelShowcase";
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
import { ADDONS, formatEur } from "../content/addons";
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
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const cx = configCopy[locale];
  const architecture = useArchitectureCopy();
  const scrollConfigure = () => document.getElementById("configure")?.scrollIntoView({block:"start"});
  const extrasTotal = ADDONS.filter(a=>selectedAddons.includes(a.id)).reduce((sum,a)=>sum+a.price,0);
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
  const leadPhoto = registryModel?.cardImageUrl?.trim();
  const cardPhoto = leadPhoto ? [{id:"model-cover",url:leadPhoto,filename:"",type:"image"}] : [];
  // Black Star's original portrait card already cuts off part of the building.
  // Lead with the verified 1920 × 1080 exterior from its own Cloudinary gallery.
  const blackStarCover = {id:"black-star-landscape-cover",url:"https://res.cloudinary.com/driv1havv/image/upload/v1781777311/weeghwz8pf7mxqm5hg8w.webp",filename:"Black Star exterior at dusk",type:"image"};
  const showcaseImages = (slugForModel === "black-star"
    ? [blackStarCover, ...galleryImages, ...cardPhoto]
    : [...cardPhoto, ...galleryImages])
    .filter((image,index,list)=>image.url && list.findIndex(item=>item.url===image.url)===index);

  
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
      
      <div className="bg-white h-[84px]" aria-hidden />
      <main className="bg-white">
        <div className="site-grid pt-8 sm:pt-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Models', href: '/models' }, { label: displayName }]} />
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 lg:gap-14 mt-9 lg:mt-14 mb-10 lg:mb-14">
            <div className="max-w-3xl">
              <h1 className="font-sans font-medium tracking-[-0.055em] leading-[1.03] text-[clamp(3rem,7vw,7.5rem)] text-[#171717]">{displayName}</h1>
              <p className="font-sans mt-4 text-[17px] sm:text-[21px] leading-relaxed text-[#555555] max-w-xl">{shortDescription}</p>
            </div>
            <div className="flex flex-wrap items-center gap-5 lg:gap-8">
              <div>
                <p className="text-[13px] text-[#666666]">{offers.turnkey ? (offers.turnkey.vat === 'included' ? ui.turnkeyPriceIncl : ui.turnkeyPriceExcl) : ui.turnkeyTitle}</p>
                <p className="text-[26px] sm:text-[32px] leading-tight font-medium tracking-tight tabular-nums mt-1">{offers.turnkey ? offers.turnkey.price : pending ? localize(locale, "Loading price…", "Se încarcă prețul…") : ui.requestQuoteBlock}</p>
              </div>
              <button onClick={() => { track("quote_cta_click", { model: slugForModel, place: "title" }); scrollConfigure(); }} className="min-h-[52px] bg-[#171717] hover:bg-[#333333] text-white font-sans px-8 py-3 rounded-sm text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{ui.configureYours}</button>
            </div>
          </div>
          <nav aria-label={displayName} className="flex flex-wrap gap-x-7 gap-y-3 pb-6 text-sm font-medium"><a href="#model-gallery" className="underline underline-offset-4">{ui.viewAll}</a><a href="#layout" className="underline underline-offset-4">{architecture.title}</a><a href="#configure" className="underline underline-offset-4">{ui.configInclusions}</a><a href="#model-specs" className="underline underline-offset-4">{ui.keySpecs}</a></nav>
        </div>
        <div id="model-gallery" className="scroll-mt-24">
        {showcaseImages.length ? (
            <ModelShowcase key={slugForModel} images={showcaseImages} alt={displayName + " – " + ui.viewAll} wideCover={slugForModel === "black-star"} />
          ) : !cmsLoaded ? (
            <div aria-hidden className="aspect-[16/9] bg-[#f5f5f5] animate-pulse motion-reduce:animate-none" />
          ) : (
            <div className="aspect-[16/9] bg-[#f5f5f5] flex items-center justify-center text-[#666666]">{ui.photoSoon}</div>
          )}
        </div>
        {slugForModel === "nova" && <p className="site-grid pt-4 text-sm text-[#555]">{architecture.concept}</p>}
        <div className="site-grid">
          <div className="py-14 sm:py-20 lg:py-24">
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10 lg:gap-16">
              {[[ui.floorArea, formatArea(registryModel?.size)], [ui.dimensions, registryModel?.dimensions], [ui.layout, modelProfile.layout]].filter(([,v])=>v).map(([label,value])=>
                <div key={label} className="border-t border-black/15 pt-5 lg:pt-7">
                  <dt className="text-[15px] text-[#666666] mb-3">{label}</dt>
                  <dd className="font-medium text-[clamp(1.7rem,3vw,3rem)] leading-tight tracking-[-0.04em]">{value}</dd>
                </div>
              )}
            </dl>
            <p className="mt-6 font-sans text-[13px] text-[#666666] max-w-2xl">{ui.footprintNote}</p>
          </div>
          {floorPlans.length > 0 && (
            <figure className="mb-16 lg:mb-24 bg-[#f5f5f5] p-6 sm:p-12">
              <h2 className="font-sans text-[24px] font-semibold text-[#171717] mb-4">{ui.floorPlanTitle}</h2>
              <div className="grid sm:grid-cols-2 gap-8">
                {floorPlans.map((f, i) => (
                  <img key={f.id || i} src={f.url} alt={`${displayName} ${ui.floorPlanTitle.toLowerCase()}`} loading="lazy" decoding="async" className="w-full h-auto rounded-lg bg-[#f5f5f5]" />
                ))}
              </div>
              <figcaption className="mt-3 font-sans text-[13px] text-[#666666]">{ui.floorPlanIllustrative}</figcaption>
            </figure>
          )}
        </div>

        <ModelArchitecture slug={slugForModel} name={displayName} dimensions={registryModel?.dimensions} image={showcaseImages[1]?.url || showcaseImages[0]?.url} />

        <section id="configure" aria-label={ui.configInclusions} className="bg-[#f5f5f5] scroll-mt-28">
          <div className="site-grid py-16 sm:py-24 lg:py-32">
            <h2 className="text-[clamp(2rem,4vw,4rem)] leading-tight tracking-[-0.045em] font-medium mb-10 lg:mb-16">{cx.title} {displayName}</h2>
            <div className="grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-12 lg:gap-24">
              <div>
                {showcaseImages[0] && <img src={showcaseImages[0].url} alt={displayName} className="w-full aspect-[16/10] object-contain bg-[#ededed]" loading="lazy" decoding="async"/>}
                <h3 className="mt-8 text-2xl font-medium">{ui.turnkeyTitle}</h3>
                {offers.turnkey ? <><div className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-3">{offers.turnkey.items.map(t=><div key={t} className="flex items-start gap-2 text-[15px] leading-relaxed"><Check aria-hidden className="mt-1 shrink-0 w-4 h-4"/>{t}</div>)}</div>{offers.scopeNote && <p className="mt-5 text-sm text-[#555555]">{offers.scopeNote}</p>}</> : <p className="mt-4">{ui.quoteBlockText}</p>}
              </div>
              <div className="bg-white p-5 sm:p-8 lg:p-10 lg:sticky lg:top-28">
                <p className="text-sm text-[#666666]">{offers.turnkey ? (offers.turnkey.vat === "included" ? ui.turnkeyPriceIncl : ui.turnkeyPriceExcl) : ui.turnkeyTitle}</p>
                <p className="mt-2 text-[40px] font-medium tracking-tight">{offers.turnkey?.price || ui.requestQuoteBlock}</p>
                <AddonPicker value={selectedAddons} onChange={setSelectedAddons} className="mt-8"/>
                <div className="mt-8 border-t border-black/15 pt-5 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
                  <span className="text-sm text-[#555555]">{cx.extras}</span><strong className="text-xl font-medium">{formatEur(extrasTotal)}</strong>
                  {offers.turnkey && parsePrice(offers.turnkey.price)?.currency === "EUR" && <><span className="w-full text-sm text-[#555555]">{cx.estimate}</span><strong className="text-3xl font-medium tracking-tight">{formatEur(Number(parsePrice(offers.turnkey.price)!.value)+extrasTotal)}</strong></>}
                </div>
                <p className="text-sm leading-relaxed text-[#555555] mt-4">{cx.note}</p>
                <button type="button" onClick={()=>{track("quote_cta_click", {model:slugForModel,place:"configuration"});setShowContactModal(true);}} className="w-full text-white bg-[#171717] hover:bg-[#333333] py-4 px-5 mt-6 text-base font-medium rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2">{cx.cta}</button>
              </div>
            </div>
          </div>
        </section>

        {/* 7-9. Overview, ways to use, space planning */}
        <ModelEditorial part="intro" slug={slugForModel} name={displayName} size={registryModel?.size} dimensions={registryModel?.dimensions} description={registryModel?.descriptionEn} photos={showcaseImages.slice(3,5)} />

        {/* 9. Key technical specifications */}
        <section id="model-specs" aria-label={ui.keySpecs} className="bg-white scroll-mt-24">
          <div className="site-grid py-20 sm:py-28 lg:py-36">
            <h2 className="font-sans text-[30px] sm:text-[44px] leading-tight tracking-tight font-medium mb-10 text-[#171717]">{ui.keySpecs}</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24">
              <div>
                <h2 className="font-sans text-[24px] font-semibold text-[#171717] mb-4">{ui.dimensions}</h2>
                <SpecList text={specsText} hideInsulationThickness={slugForModel === "bunky"} />
              </div>
              <div>
                <h2 className="font-sans text-[24px] font-semibold text-[#171717] mb-4">{ui.configuration}</h2>
                <SpecList text={detailsText} />
              </div>
            </div>
          </div>
        </section>

        {/* 11. Delivery / site planning note */}
        <section aria-label={ui.deliveryTitle} className="bg-white">
          <div className="site-grid py-20 sm:py-28 lg:py-36 grid lg:grid-cols-2 gap-8">
            <h2 className="font-sans text-[28px] sm:text-[36px] font-semibold text-[#171717]">{ui.deliveryTitle}</h2>
            <p className="font-sans text-[16px] sm:text-[17px] leading-[1.7] text-[#555555]">{ui.deliveryNote}</p>
          </div>
        </section>

        {/* 12-14. Construction, model FAQ, related models, final CTA */}
        <ModelEditorial part="outro" slug={slugForModel} name={displayName} size={registryModel?.size} dimensions={registryModel?.dimensions} description={registryModel?.descriptionEn} />
      </main>

      {/* Footer */}
      <Footer />
      
      {/* Mobile Sticky Configure Button - Shows only when scrolled, with proper spacing from WhatsApp */}
      <button
        onClick={scrollConfigure}
        className={`md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-sans font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
          showConfigButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      {/* Desktop Sticky Configure Button - Positioned above WhatsApp */}
      <button
        onClick={scrollConfigure}
        className={`hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-sans font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100 ${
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
        preselectedAddons={selectedAddons}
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
