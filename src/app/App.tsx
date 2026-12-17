import { useState, useEffect, useMemo } from "react";
import { LandingPage } from "./components/LandingPage";
import { ModelDetailPage } from "./components/ModelDetailPage";
import { ContactPage } from "./components/ContactPage";
import { FAQPage } from "./components/FAQPage";
import { AboutPage } from "./components/AboutPage";
import { TermsPage } from "./components/TermsPage";
import { PrivacyPage } from "./components/PrivacyPage";
import { WhatsAppButton } from "./components/WhatsAppButton";
import { Toaster } from "./components/ui/sonner";
import { ResourceHints } from "./components/ResourceHints";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ModelPricesProvider } from "./contexts/ModelPricesContext";
import { ModelsProvider } from "./contexts/ModelsContext";
import { warmupEdgeFunction, getSection, getLocalizedContent } from "./utils/cms-data";
import { SiteSettingsProvider, useSiteSettings, getActivePromo } from "./contexts/SiteSettingsContext";
import { PromoModal } from "./components/PromoModal";
import { useModelCatalog, selectPromoModels } from "./contexts/useModelCatalog";
import { ContactFormSwitch } from "./components/ContactFormSwitch";
import { ModelsPage } from "./components/editorial/ModelsPage";
import { ConstructionPage } from "./components/editorial/ConstructionPage";
import { HowItWorksPage } from "./components/editorial/HowItWorksPage";
import { QuoteProvider } from "./contexts/QuoteContext";
import { applySeo, breadcrumbLd } from "./utils/seo";
import { FAQ_MASTER } from "./content/copy";
import { NotFoundPage } from "./components/editorial/NotFoundPage";

import { InternationalQuote } from "./components/InternationalQuote";
import { MarketingChoice } from "./components/MarketingChoice";
import { replacePath } from "./utils/adJourney";

type View = "public" | "login" | "signup" | "dashboard" | "editor" | "modelDetail" | "leads" | "contact" | "faq" | "about" | "terms" | "privacy" | "connectionTest" | "settings" | "unsubscribe" | "models" | "construction" | "howItWorks" | "notFound" | "internationalQuote";

export default function App() {
  const [view, setView] = useState<View>(() => /^\/quote\/?$/.test(location.pathname) ? "internationalQuote" : "public");
  const [modelIdFromUrl, setModelIdFromUrl] = useState<string | null>(null);

  // Wrap setView in startTransition to avoid suspense errors with lazy components
  const changeView = (newView: View) => {
    setView(newView);
  };

  // 🚀 AUTOMATIC CACHE CLEARING ON VERSION CHANGE
  useEffect(() => {


    // Prefetch the About page content and its first images so opening it is instant
    getSection("about-page", "About Section")
      .then((sec) => {
        if (!sec) return;
        const c: any = getLocalizedContent(sec, "en");
        [c.heroImageLeft?.[0], c.heroImageRight?.[0], ...(c.galleryImages || []).slice(0, 5)]
          .filter((m) => m?.url)
          .forEach((m) => {
            const i = new Image();
            i.src = m.url;
          });
      })
      .catch(() => {});
  }, []);

  // Per-route SEO (title, description, canonical, robots, OG, JSON-LD). Model pages set their own via useSeo.
  useEffect(() => {
    if (view === "modelDetail" || view === "internationalQuote") return;
    const pages: Record<string, { title: string; description: string; path: string }> = {
      public: { title: "Tinypods | Modular Tiny Homes Designed in Romania", description: "Explore Tinypods modular tiny homes: Black Star, Bunkie and Nova. Compare compact spaces for work, guest accommodation and living, built with a steel structure and insulated envelope.", path: "/" },
      models: { title: "Compare Modular Tiny Homes | Black Star, Bunkie & Nova | Tinypods", description: "Compare Tinypods modular models by external footprint, dimensions, layout and configuration. Find a compact space for a garden office, guests or longer stays.", path: "/models" },
      construction: { title: "Modular Home Construction & Insulation | Tinypods Romania", description: "Learn how Tinypods modular buildings are constructed, including galvanized steel framing, closed-cell polyurethane insulation, exterior cladding, windows and chassis.", path: "/construction" },
      howItWorks: { title: "How Tinypods Modular Homes Are Configured and Delivered", description: "Understand the Tinypods process, from model selection and specification to site preparation, off-site production, delivery and placement.", path: "/how-it-works" },
      about: { title: "About Tinypods | Romanian Modular Home Manufacturer", description: "Meet Tinypods, a Romanian company designing and manufacturing compact modular buildings for work, guest accommodation and modern living.", path: "/about" },
      faq: { title: "Modular Tiny Home FAQs | Construction, Prices & Delivery | Tinypods", description: "Find answers about Tinypods model dimensions, insulation, equipment, pricing, delivery, site preparation, warranties and modular home placement.", path: "/faq" },
      contact: { title: "Contact Tinypods | Request a Modular Home Quote", description: "Contact Tinypods in Movilita, Romania to discuss Black Star, Bunkie or Nova, request pricing and plan delivery to your location.", path: "/contact" },
      terms: { title: "Terms & Conditions | Tinypods", description: "Tinypods terms and conditions for modular building purchases, delivery and warranty.", path: "/terms" },
      privacy: { title: "Privacy Policy | Tinypods", description: "How Tinypods handles personal data and protects your information.", path: "/privacy" },
    };
    const crumbs: Record<string, { name: string; path?: string }[]> = {
      models: [{ name: "Home", path: "/" }, { name: "Models" }],
      faq: [{ name: "Home", path: "/" }, { name: "FAQ" }],
    };
    const noindexViews = ["login", "signup", "dashboard", "editor", "leads", "connectionTest", "settings", "unsubscribe", "notFound"];
    if (noindexViews.includes(view)) {
      applySeo({ title: view === "notFound" ? "Page not found | Tinypods" : "Tinypods", description: "", path: window.location.pathname, noindex: true });
      return;
    }
    const p = pages[view] || pages.public;
    const ld: object[] = crumbs[view] ? [breadcrumbLd(crumbs[view])] : [];
    // FAQ markup mirrors the visible Q&A on the page.
    if (view === "faq") ld.push({ "@type": "FAQPage", mainEntity: FAQ_MASTER.flatMap((g) => g.items).map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) });
    applySeo({ ...p, jsonLd: ld });
  }, [view]);

  // Handle URL routing
  useEffect(() => {
    const handleRoute = () => {
      const path = window.location.pathname;
      

      
      // Only public routes are supported.
      // Check for model detail pages (both /model/X and direct /X formats)
      if (path.startsWith("/model/")) {
        changeView("modelDetail");
        // Extract modelId from /model/something ("bunkie" is an alias of the canonical "bunky" route)
        let rawSlug = path.split("/model/")[1].replace(/\/$/, "");
        if (rawSlug === "bunkie" || rawSlug === "blackstar") {
          rawSlug = rawSlug === "bunkie" ? "bunky" : "black-star";
          replacePath("/model/" + rawSlug);
        }
        setModelIdFromUrl(rawSlug);
        return;
      }
      
      // Legacy/alternate model URLs are redirected to the canonical /model/<slug> route (no duplicate indexable copies).
      const legacy: Record<string, string> = {
        bunkie: "bunky", bunky: "bunky", "bunky-detail": "bunky",
        "black-star": "black-star", "black-star-detail": "black-star", blackstar: "black-star",
        nova: "nova", "nova-detail": "nova",
      };
      const seg = path.replace(/^\//, "").replace(/\/$/, "");
      if (Object.prototype.hasOwnProperty.call(legacy,seg)) {
        replacePath(`/model/${legacy[seg]}`);
        changeView("modelDetail");
        setModelIdFromUrl(legacy[seg]);
        return;
      }

      if (path === "/quote" || path === "/quote/") { changeView("internationalQuote"); return; }
      if (path === "/models") { changeView("models"); return; }
      if (path === "/construction") { changeView("construction"); return; }
      if (path === "/how-it-works") { changeView("howItWorks"); return; }

      // Check for contact page
      if (path === "/contact") {
        changeView("contact");
        return;
      }
      
      // Check for FAQ page
      if (path === "/faq") {
        changeView("faq");
        return;
      }
      
      // Check for About page
      if (path === "/about") {
        changeView("about");
        return;
      }
      
      // Check for Terms page
      if (path === "/terms") {
        changeView("terms");
        return;
      }
      
      // Check for Privacy page
      if (path === "/privacy") {
        changeView("privacy");
        return;
      }
      

      
      // Default to public view; unknown URLs get a real "not found" page (noindex) instead of duplicating the homepage.
      if (path === "/") {
        changeView("public");
      } else {
        changeView("notFound");
      }
    };

    handleRoute();
    
    // Listen for popstate (browser back/forward)
    window.addEventListener("popstate", handleRoute);
    return () => window.removeEventListener("popstate", handleRoute);
  }, []);



  return (
    <LanguageProvider>
      <ModelPricesProvider>
        <ModelsProvider>
        <SiteSettingsProvider>
        <QuoteProvider>
          <Toaster />
          <MarketingChoice active={["internationalQuote","public","modelDetail","models","construction","howItWorks","contact","faq","about","terms","privacy"].includes(view)} />
          
          {/* WhatsApp Button - Show on public pages only */}
          {(view === "public" || view === "modelDetail" || view === "models" || view === "construction" || view === "howItWorks" || view === "contact" || view === "faq" || view === "about" || view === "terms" || view === "privacy") && <WhatsAppButton />}

          {view === "public" && <LandingPage />}
          {view === "internationalQuote" && <InternationalQuote />}
          {view === "notFound" && <NotFoundPage />}
          {view === "models" && <ModelsPage />}
          {view === "construction" && <ConstructionPage />}
          {view === "howItWorks" && <HowItWorksPage />}
          {view === "faq" && <FAQPage />}
          {view === "about" && <AboutPage />}
          {view === "terms" && <TermsPage />}
          {view === "privacy" && <PrivacyPage />}
          {view === "modelDetail" && modelIdFromUrl && (
            <ModelDetailPage key={modelIdFromUrl} modelId={modelIdFromUrl} />
          )}
          {view === "contact" && <ContactPage />}
          {(view === "public" || view === "modelDetail" || view === "models" || view === "construction" || view === "howItWorks" || view === "contact" || view === "faq" || view === "about" || view === "terms" || view === "privacy") && <PromoHost />}
          <ResourceHints />
        </QuoteProvider>
        </SiteSettingsProvider>
        </ModelsProvider>
      </ModelPricesProvider>
    </LanguageProvider>
  );
}

function PromoHost() {
  const { settings, loading } = useSiteSettings();
  const catalog = useModelCatalog();
  const [open, setOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);

  const promo = getActivePromo(settings);
  const promoModels = useMemo(() => selectPromoModels(promo, catalog), [promo, catalog]);

  useEffect(() => {
    if (loading) return;
    if (!getActivePromo(settings)) return;
    const delay = Math.max(0, Number(settings.promoDelayMs) || 0);
    const timer = setTimeout(() => setOpen(true), delay);
    return () => clearTimeout(timer);
  }, [loading, settings, settings.promoDelayMs]);

  const overrides = useMemo(
    () => Object.fromEntries(promoModels.map((m) => [m.id, m.image])),
    [promoModels]
  );

  return (
    <>
      <PromoModal
        isOpen={open}
        promo={promo}
        models={promoModels}
        onClose={() => setOpen(false)}
        onPrimary={() => {
          setOpen(false);
          setConfigOpen(true);
        }}
      />
      <ContactFormSwitch
        isOpen={configOpen}
        onClose={() => setConfigOpen(false)}
        allowedModelIds={promoModels.map((m) => m.id)}
        imageOverrides={overrides}
        preselectedModel={promoModels.length === 1 ? promoModels[0].nameEn : undefined}
        promoName={promo?.name}
      />
    </>
  );
}

