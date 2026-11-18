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
import { supabase } from "./utils/supabase/client";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ModelPricesProvider } from "./contexts/ModelPricesContext";
import { ModelsProvider } from "./contexts/ModelsContext";
import { checkAndClearCache } from "./utils/cache-version";
import { warmupEdgeFunction, getSection, getLocalizedContent } from "./utils/cms-data";
import LeadsManagement from "./components/LeadsManagement";
import { LoginPage } from "./components/LoginPage";
import { SignupPage } from "./components/SignupPage";
import { AdminDashboard } from "./components/AdminDashboard";
import { PageEditorNew as PageEditor } from "./components/PageEditorNew";
import { SupabaseConnectionTest } from "./components/SupabaseConnectionTest";
import SiteSettingsEditor from "./components/SiteSettingsEditor";
import { SiteSettingsProvider, useSiteSettings, getActivePromo } from "./contexts/SiteSettingsContext";
import { setCloudinaryConfig } from "./utils/cloudinary";
import { PromoModal } from "./components/PromoModal";
import { useModelCatalog, selectPromoModels } from "./contexts/useModelCatalog";
import { ContactFormSwitch } from "./components/ContactFormSwitch";
import { UnsubscribePage } from "./components/UnsubscribePage";
import { ModelsPage } from "./components/editorial/ModelsPage";
import { ConstructionPage } from "./components/editorial/ConstructionPage";
import { HowItWorksPage } from "./components/editorial/HowItWorksPage";
import { QuoteProvider } from "./contexts/QuoteContext";
import { META } from "./content/copy";

type View = "public" | "login" | "signup" | "dashboard" | "editor" | "modelDetail" | "leads" | "contact" | "faq" | "about" | "terms" | "privacy" | "connectionTest" | "settings" | "unsubscribe" | "models" | "construction" | "howItWorks";

export default function App() {
  const [view, setView] = useState<View>("public");
  const [modelIdFromUrl, setModelIdFromUrl] = useState<string | null>(null);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Wrap setView in startTransition to avoid suspense errors with lazy components
  const changeView = (newView: View) => {
    setView(newView);
  };

  // 🚀 AUTOMATIC CACHE CLEARING ON VERSION CHANGE
  useEffect(() => {
    checkAndClearCache();
    
    // Warm up Edge Function to reduce cold start delays
    warmupEdgeFunction();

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

  // Dynamic SEO meta tags per page
  useEffect(() => {
    const SITE_URL = 'https://www.tinypods.ro';
    
    // Map view to URL path for canonical
    const pathMap: Record<string, string> = {
      public: '/',
      contact: '/contact',
      models: '/models',
      construction: '/construction',
      howItWorks: '/how-it-works',
      faq: '/faq',
      about: '/about',
      terms: '/terms',
      privacy: '/privacy',
      modelDetail: modelIdFromUrl ? `/model/${modelIdFromUrl}` : '/',
    };

    const seoMap: Record<string, { title: string; description: string; keywords?: string }> = {
      public: {
        title: 'TINYPODS - Premium Modular Tiny Homes in Romania | Transportable Prefabricated Pods',
        description: 'TINYPODS builds premium modular tiny homes in Romania with exceptional insulation, high-performance insulated windows and efficient systems. Ready to move in within 8 weeks. Transportable to your location. Bunkie 19.2 m² and Blackstar 24 m² models available.',
      },
      modelDetail: {
        title: modelIdFromUrl?.includes('black') 
          ? 'Blackstar 24 m² Loft Tiny House | TinyPods Romania | Specifications & Gallery'
          : modelIdFromUrl?.includes('bunk')
          ? 'Bunkie 19.2 m² Modular Guest House & Garden Office | TinyPods | Specifications & Gallery'
          : 'TINYPODS Model Details - Modular Tiny Home Specifications & Features',
        description: modelIdFromUrl?.includes('black')
          ? 'Explore the TINYPODS Blackstar modular tiny home. Closed-cell insulation, insulated Salamander windows, kitchen and bathroom. View gallery, floor plans, and request a quote. Transportable to your location.'
          : modelIdFromUrl?.includes('bunk')
          ? 'Discover the TINYPODS Bunkie compact modular tiny home. Energy-efficient, modern design with premium insulation. View gallery, specs, and get pricing. Delivered ready to move in.'
          : 'Explore TINYPODS modular tiny home specifications, floor plans, and features. High-performance insulation, energy-efficient windows, turnkey delivery.',
        keywords: 'TINYPODS, modular tiny home, floor plan, specifications, gallery, transportable home, Romania',
      },
      models: META.models,
      construction: META.construction,
      howItWorks: META.how,
      contact: {
        title: 'Contact TINYPODS - Get a Free Quote for Your Modular Tiny Home',
        description: 'Contact TINYPODS for a free consultation on our modular tiny homes. Request pricing, delivery options, and customization details for Blackstar and Bunkie models. Phone: +40 752 109 002.',
        keywords: 'contact TINYPODS, tiny home quote, modular home pricing, free consultation, Romania',
      },
      faq: {
        title: 'TINYPODS FAQ - Modular Tiny Homes Questions & Answers',
        description: 'Frequently asked questions about TINYPODS modular tiny homes. Learn about construction, insulation, transport, installation timeline, warranties, and pricing.',
        keywords: 'TINYPODS FAQ, tiny home questions, modular home construction, insulation, transport, warranty',
      },
      about: {
        title: 'About TINYPODS - Romanian Modular Tiny Home Builder',
        description: 'TINYPODS is a Romanian modular tiny home builder specializing in prefabricated compact homes with exceptional insulation, energy efficiency, and modern design. Delivered ready to move in.',
        keywords: 'about TINYPODS, Romanian home builder, modular construction, eco-friendly homes',
      },
      terms: {
        title: 'Terms & Conditions - TINYPODS Modular Homes',
        description: 'TINYPODS terms and conditions for modular tiny home purchases, delivery, and warranty.',
      },
      privacy: {
        title: 'Privacy Policy - TINYPODS Modular Homes',
        description: 'TINYPODS privacy policy detailing how we handle personal data and protect your information.',
      },
    };

    const seo = seoMap[view] || seoMap.public;
    const pagePath = pathMap[view] || '/';
    const pageUrl = `${SITE_URL}${pagePath}`;
    
    document.title = seo.title;

    // Update meta description
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', seo.description);

    // Update keywords if page-specific ones exist
    if (seo.keywords) {
      let metaKeywords = document.querySelector('meta[name="keywords"]');
      if (metaKeywords) metaKeywords.setAttribute('content', seo.keywords);
    }

    // Update canonical URL
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (canonical) canonical.href = pageUrl;

    // Update Open Graph tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seo.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', pageUrl);

    // Update Twitter tags
    const twitterTitle = document.querySelector('meta[property="twitter:title"]');
    if (twitterTitle) twitterTitle.setAttribute('content', seo.title);

    const twitterDesc = document.querySelector('meta[property="twitter:description"]');
    if (twitterDesc) twitterDesc.setAttribute('content', seo.description);

    const twitterUrl = document.querySelector('meta[property="twitter:url"]');
    if (twitterUrl) twitterUrl.setAttribute('content', pageUrl);

    // Update hreflang tags  
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => {
      (link as HTMLLinkElement).href = pageUrl;
    });

    // Noindex admin/internal pages
    const metaRobots = document.querySelector('meta[name="robots"]');
    if (metaRobots) {
      const isAdminPage = ['login', 'signup', 'dashboard', 'editor', 'leads', 'connectionTest'].includes(view);
      metaRobots.setAttribute('content', isAdminPage 
        ? 'noindex, nofollow' 
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      );
    }
  }, [view, modelIdFromUrl]);

  // Suppress Meta Pixel console warnings
  useEffect(() => {
    const originalConsoleWarn = console.warn;
    const originalConsoleError = console.error;
    
    console.warn = (...args) => {
      const message = args[0]?.toString() || '';
      // Ignore Meta Pixel traffic permission warnings
      if (message.includes('Meta pixel') || message.includes('facebook') || message.includes('fbevents')) {
        return;
      }
      originalConsoleWarn.apply(console, args);
    };
    
    console.error = (...args) => {
      const message = args[0]?.toString() || '';
      // Ignore Meta Pixel traffic permission errors
      if (message.includes('Meta pixel') || message.includes('facebook') || message.includes('fbevents')) {
        return;
      }
      originalConsoleError.apply(console, args);
    };
    
    return () => {
      console.warn = originalConsoleWarn;
      console.error = originalConsoleError;
    };
  }, []);

  // Initialize Meta Pixel
  useEffect(() => {
    // Check if fbq is already loaded
    if (typeof window.fbq !== 'undefined') {
      return;
    }

    // Load Meta Pixel script
    (function(f: any, b: Document, e: string, v: string, n?: any, t?: HTMLScriptElement, s?: Element) {
      if (f.fbq) return;
      n = f.fbq = function() {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e) as HTMLScriptElement;
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s?.parentNode?.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    // Initialize pixel and track page view with error handling
    try {
      window.fbq('init', '1080502560385030');
      window.fbq('track', 'PageView');
    } catch (error) {
      // Meta Pixel initialization failed - silent fail
    }

    // Add noscript fallback image
    const noscript = document.createElement('noscript');
    const img = document.createElement('img');
    img.height = 1;
    img.width = 1;
    img.style.display = 'none';
    img.src = 'https://www.facebook.com/tr?id=1080502560385030&ev=PageView&noscript=1';
    noscript.appendChild(img);
    document.body.appendChild(noscript);
  }, []);

  // Initialize Hotjar
  useEffect(() => {
    // Check if Hotjar is already loaded
    if (typeof window.hj !== 'undefined') {
      return;
    }

    // Load Hotjar tracking code
    (function(h: any, o: Document, t: string, j: string, a?: HTMLElement, r?: HTMLScriptElement) {
      h.hj = h.hj || function() { (h.hj.q = h.hj.q || []).push(arguments); };
      h._hjSettings = { hjid: 6627620, hjsv: 6 };
      a = o.getElementsByTagName('head')[0];
      r = o.createElement('script') as HTMLScriptElement;
      r.async = true;
      r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
      a.appendChild(r);
    })(window, document, 'https://static.hotjar.com/c/hotjar-', '.js?sv=');
  }, []);

  // Track initial page load
  useEffect(() => {
    const path = window.location.pathname;
    
    // Track initial page load with Meta Pixel (only on public pages)
    if (!path.startsWith('/admin') && !path.startsWith('/test-connection')) {
      if (typeof window.fbq !== 'undefined') {
        try {
          window.fbq('track', 'PageView');
        } catch (error) {
          // Silently ignore Meta Pixel errors
        }
      }
    }
  }, []);

  // Handle URL routing
  useEffect(() => {
    const handleRoute = () => {
      const path = window.location.pathname;
      
      // Track page view with Meta Pixel on route change
      if (typeof window.fbq !== 'undefined') {
        try {
          window.fbq('track', 'PageView');
        } catch (error) {
          // Silently ignore Meta Pixel errors
        }
      }
      
      // Check for unsubscribe page
      if (path === "/unsubscribe") {
        changeView("unsubscribe");
        return;
      }

      // Check for connection test
      if (path === "/test-connection") {
        changeView("connectionTest");
        return;
      }
      
      // Check for model detail pages (both /model/X and direct /X formats)
      if (path.startsWith("/model/")) {
        changeView("modelDetail");
        // Extract modelId from /model/something
        setModelIdFromUrl(path.split("/model/")[1]);
        return;
      }
      
      // Check for direct model pages (bunkie, bunky, black-star-detail, etc.)
      // This handles URLs like /bunkie or /black-star-detail directly
      const directModelPaths = ['bunkie', 'bunky', 'bunky-detail', 'black-star', 'black-star-detail', 'blackstar'];
      const pathSegment = path.replace(/^\//, ''); // Remove leading slash
      if (directModelPaths.some(modelPath => pathSegment.includes(modelPath))) {
        changeView("modelDetail");
        setModelIdFromUrl(pathSegment);
        return;
      }
      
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
      
      if (path === "/admin") {
        changeView("dashboard");
        return;
      }
      
      // Default to public view
      if (path === "/") {
        changeView("public");
      }
    };

    handleRoute();
    
    // Listen for popstate (browser back/forward)
    window.addEventListener("popstate", handleRoute);
    return () => window.removeEventListener("popstate", handleRoute);
  }, []);

  useEffect(() => {
    // Check if user is already logged in - non-blocking
    const checkAuth = async () => {
      try {
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Auth check timeout')), 2000) // Reduced from 5s to 2s
        );
        
        const authPromise = supabase.auth.getSession();
        
        const { data: { session }, error } = await Promise.race([authPromise, timeoutPromise]) as any;
        
        // If there's an error with the session (like invalid refresh token), clear it
        if (error) {
          await supabase.auth.signOut();
          setIsAuthenticated(false);
        } else {
          setIsAuthenticated(!!session);
          // Only go to dashboard if explicitly on /admin route
          const path = window.location.pathname;
          if (session && path === "/admin") {
            changeView("dashboard");
          }
        }
      } catch (error) {
        // Silently continue without auth on timeout/error
      }
      // Removed setCheckingAuth(false) - no longer blocking page load
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Handle token refresh errors
      if (event === 'TOKEN_REFRESHED' && !session) {
        await supabase.auth.signOut();
        setIsAuthenticated(false);
        if (view !== "public") {
          changeView("login");
        }
      } else if (event === 'SIGNED_OUT') {
        setIsAuthenticated(false);
        if (view !== "public") {
          changeView("login");
        }
      } else {
        setIsAuthenticated(!!session);
        if (!session && view !== "public") {
          changeView("login");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    changeView("dashboard");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    changeView("public");
    window.history.pushState({}, "", "/");
  };

  const handleEditPage = (pageId: string) => {
    setEditingPageId(pageId);
    changeView("editor");
  };

  const handleBackToDashboard = () => {
    setEditingPageId(null);
    changeView("dashboard");
  };

  const handleViewWebsite = () => {
    changeView("public");
  };

  // Removed checkingAuth blocking - page loads immediately

  return (
    <LanguageProvider>
      <ModelPricesProvider>
        <ModelsProvider>
        <SiteSettingsProvider>
        <QuoteProvider>
          <Toaster />
          
          {/* WhatsApp Button - Show on public pages only */}
          {(view === "public" || view === "modelDetail" || view === "models" || view === "construction" || view === "howItWorks" || view === "contact" || view === "faq" || view === "about" || view === "terms" || view === "privacy") && <WhatsAppButton />}

          {view === "public" && <LandingPage onAdminClick={() => changeView("login")} />}
          {view === "models" && <ModelsPage />}
          {view === "construction" && <ConstructionPage />}
          {view === "howItWorks" && <HowItWorksPage />}
          {view === "faq" && <FAQPage />}
          {view === "about" && <AboutPage />}
          {view === "terms" && <TermsPage />}
          {view === "privacy" && <PrivacyPage />}
          {view === "login" && (
            <LoginPage 
              onLoginSuccess={handleLoginSuccess} 
              onSignupClick={() => changeView("signup")}
            />
          )}
          {view === "signup" && (
            <SignupPage 
              onSignupSuccess={() => changeView("login")}
              onBackToLogin={() => changeView("login")}
            />
          )}
          {/* Protected Routes - Only render if authenticated */}
          {view === "dashboard" && isAuthenticated && (
            <AdminDashboard 
              onLogout={handleLogout} 
              onEditPage={handleEditPage}
              onViewWebsite={handleViewWebsite}
              onViewLeads={() => changeView("leads")}
              onViewSettings={() => changeView("settings")}
            />
          )}
          {view === "dashboard" && !isAuthenticated && (
            <LoginPage 
              onLoginSuccess={handleLoginSuccess} 
              onSignupClick={() => changeView("signup")}
            />
          )}
          {view === "editor" && editingPageId && isAuthenticated && (
            <PageEditor 
              pageId={editingPageId} 
              onBack={handleBackToDashboard}
              onViewWebsite={handleViewWebsite}
            />
          )}
          {view === "editor" && !isAuthenticated && (
            <LoginPage 
              onLoginSuccess={handleLoginSuccess} 
              onSignupClick={() => changeView("signup")}
            />
          )}
          {view === "modelDetail" && modelIdFromUrl && (
            <ModelDetailPage modelId={modelIdFromUrl} />
          )}
          {view === "leads" && isAuthenticated && (
            <LeadsManagement 
              onBack={handleBackToDashboard}
              onViewWebsite={handleViewWebsite}
              onLogout={handleLogout}
            />
          )}
          {view === "leads" && !isAuthenticated && (
            <LoginPage 
              onLoginSuccess={handleLoginSuccess} 
              onSignupClick={() => changeView("signup")}
            />
          )}
          {view === "contact" && <ContactPage />}
          {view === "unsubscribe" && <UnsubscribePage />}
          {view === "connectionTest" && (
            <SupabaseConnectionTest />
          )}
          {view === "settings" && isAuthenticated && (
            <SiteSettingsEditor 
              onBack={handleBackToDashboard}
              onViewWebsite={handleViewWebsite}
              onLogout={handleLogout}
              onViewDashboard={handleBackToDashboard}
              onViewLeads={() => changeView("leads")}
            />
          )}
          {view === "settings" && !isAuthenticated && (
            <LoginPage 
              onLoginSuccess={handleLoginSuccess} 
              onSignupClick={() => changeView("signup")}
            />
          )}
          {(view === "public" || view === "modelDetail" || view === "models" || view === "construction" || view === "howItWorks" || view === "contact" || view === "faq" || view === "about" || view === "terms" || view === "privacy") && <PromoHost />}
          <CloudinaryBridge />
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

/** Syncs Cloudinary config from SiteSettings context into the cloudinary util module. */
function CloudinaryBridge() {
  const { settings } = useSiteSettings();
  useEffect(() => {
    setCloudinaryConfig({
      enabled: !!settings.cloudinaryEnabled,
      cloudName: settings.cloudinaryCloudName || "",
      uploadPreset: settings.cloudinaryUploadPreset || "",
      apiKey: settings.cloudinaryApiKey || "",
      apiSecret: settings.cloudinaryApiSecret || "",
    });
  }, [
    settings.cloudinaryEnabled,
    settings.cloudinaryCloudName,
    settings.cloudinaryUploadPreset,
    settings.cloudinaryApiKey,
    settings.cloudinaryApiSecret,
  ]);
  return null;
}
