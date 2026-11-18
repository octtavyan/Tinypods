import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { kvGet, kvSet } from "../utils/supabase-direct";

// ── Types ────────────────────────────────────────────────────────
export interface SiteSettings {
  // Company
  companyName: string;
  legalName: string;
  vatNumber: string;
  euid: string;
  copyrightYear: string;

  // Contact
  phone: string;
  email: string;
  address: string;
  addressLocality: string;
  addressCountry: string;

  // Location / Maps
  mapLatitude: string;
  mapLongitude: string;
  googleMapsUrl: string;
  wazeUrl: string;

  // Social Media
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;

  // WhatsApp
  whatsappNumber: string;
  whatsappMessageEn: string;
  whatsappMessageRo: string;

  // Analytics
  metaPixelId: string;
  hotjarId: string;

  // SEO
  siteUrl: string;
  defaultMetaDescriptionEn: string;
  defaultMetaDescriptionRo: string;
  defaultKeywords: string;

  // Forms
  activeFormType: string; // "form1" (classic) | "form2" (modern stepper)

  // Promo Modal
  promoEnabled: boolean;
  promoDelayMs: number;
  promoHeadlineEn: string;
  promoHeadlineRo: string;
  promoSubEn: string;
  promoSubRo: string;
  promoTaglineEn: string;
  promoTaglineRo: string;
  promoBodyEn: string;
  promoBodyRo: string;
  promoPrimaryEn: string;
  promoPrimaryRo: string;
  promoSecondaryEn: string;
  promoSecondaryRo: string;
  promoFooterEn: string;
  promoFooterRo: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  // Company
  companyName: "TINYPODS",
  legalName: "TINYPODS S.R.L.",
  vatNumber: "50508421",
  euid: "ROONRC.J2024019956002",
  copyrightYear: "2025",

  // Contact
  phone: "+40 752 109 002",
  email: "hello@tinypods.ro",
  address: "Str. Bisericii nr. 5, Movilita, Romania",
  addressLocality: "Movilita",
  addressCountry: "RO",

  // Location / Maps
  mapLatitude: "44.6316",
  mapLongitude: "26.4769",
  googleMapsUrl: "",
  wazeUrl: "",

  // Social Media
  facebookUrl: "https://www.facebook.com/profile.php?id=61579009795373",
  instagramUrl: "https://www.instagram.com/tinypodsoffice",
  tiktokUrl: "",
  youtubeUrl: "",
  linkedinUrl: "",

  // WhatsApp
  whatsappNumber: "40752109002",
  whatsappMessageEn: "Hello, I am interested in one of your tinyhomes!",
  whatsappMessageRo: "Bună ziua, sunt interessat de una dintre casele dumneavoastră modulare!",

  // Analytics
  metaPixelId: "1080502560385030",
  hotjarId: "6627620",

  // SEO
  siteUrl: "https://www.tinypods.ro",
  defaultMetaDescriptionEn: "TINYPODS builds premium modular tiny homes in Romania with exceptional insulation, triple-glazed windows, and passive house standards. Ready to move in within 8 weeks.",
  defaultMetaDescriptionRo: "TINYPODS construiește case modulare premium în România cu izolație excepțională, ferestre cu triplu vitraj și standarde de casă pasivă. Gata de mutat în 8 săptămâni.",
  defaultKeywords: "tiny homes Romania, modular homes, passive house, transportable homes, prefab homes Romania, case modulare, case mici, case pasive, TINYPODS",

  // Forms
  activeFormType: "form1",

  // Promo Modal
  promoEnabled: true,
  promoDelayMs: 1500,
  promoHeadlineEn: "Summer Stock Sale",
  promoHeadlineRo: "Stoc de Vară",
  promoSubEn: "Up to 10% OFF Ready Tiny Homes",
  promoSubRo: "Până la 10% REDUCERE la Case Tiny gata de livrare",
  promoTaglineEn: "Your dream TinyPod is ready now – at the best price of the season.",
  promoTaglineRo: "TinyPod-ul tău de vis este gata acum – la cel mai bun preț al sezonului.",
  promoBodyEn:
    "For a limited time only, save up to 10% on our most popular ready-to-deliver TinyPods. Fully equipped, high-quality homes with modern insulation and beautiful interiors — ready to move in immediately.",
  promoBodyRo:
    "Pentru o perioadă limitată, economisești până la 10% la cele mai populare TinyPods gata de livrare. Case complet echipate, de înaltă calitate, cu izolație modernă și interioare frumoase — gata să te muți imediat.",
  promoPrimaryEn: "Yes, I am interested!",
  promoPrimaryRo: "Da, sunt interesat!",
  promoSecondaryEn: "No thank you",
  promoSecondaryRo: "Nu, mulțumesc",
  promoFooterEn: "Limited stock • Offer ends soon",
  promoFooterRo: "Stoc limitat • Oferta se încheie curând",
};

const KV_KEY = "site:settings";

// ── Context ──────────────────────────────────────────────────────
interface SiteSettingsContextType {
  settings: SiteSettings;
  loading: boolean;
  saveSettings: (newSettings: SiteSettings) => Promise<boolean>;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  saveSettings: async () => false,
  refreshSettings: async () => {},
});

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}

// ── Provider ─────────────────────────────────────────────────────
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    try {
      const stored = await kvGet(KV_KEY);
      if (stored && typeof stored === "object") {
        // Merge with defaults so new fields are always present
        setSettings({ ...DEFAULT_SETTINGS, ...stored });
      }
    } catch {
      // Use defaults on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveSettings = useCallback(async (newSettings: SiteSettings): Promise<boolean> => {
    const success = await kvSet(KV_KEY, newSettings);
    if (success) {
      setSettings(newSettings);
    }
    return success;
  }, []);

  const refreshSettings = useCallback(async () => {
    setLoading(true);
    await loadSettings();
  }, [loadSettings]);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, saveSettings, refreshSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}