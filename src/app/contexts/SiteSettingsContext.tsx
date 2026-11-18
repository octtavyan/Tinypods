import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { kvGet, kvSet } from "../utils/supabase-direct";

// ── Types ────────────────────────────────────────────────────────
export interface PromoItem {
  id: string;
  name: string; // internal label shown in admin/broadcast
  enabled: boolean;
  headlineEn: string;
  headlineRo: string;
  subEn: string;
  subRo: string;
  taglineEn: string;
  taglineRo: string;
  bodyEn: string;
  bodyRo: string;
  primaryEn: string;
  primaryRo: string;
  secondaryEn: string;
  secondaryRo: string;
  footerEn: string;
  footerRo: string;
  /** Last valid day (YYYY-MM-DD). A promo without a current/future expiry is never shown. */
  expiresAt?: string;
  // Optional stock-model images shown side-by-side in the modal (display only).
  imageOneUrl?: string;
  imageTwoUrl?: string;
  // Which models this promo features. `allModels` (default when undefined) tracks
  // the live model registry, so newly added models appear automatically.
  allModels?: boolean;
  modelIds?: string[];
  // Optional per-model custom image (modelId -> url). Missing => model's default image.
  modelImages?: Record<string, string>;
}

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
  // Model card images shown in the Form 2 stepper (chosen from model galleries).
  // Empty => fall back to the first gallery image, then the bundled default.
  formModelImageBlackStar: string;
  formModelImageBunky: string;
  // Per-model override for any model in the registry (modelId -> url).
  formModelImages: Record<string, string>;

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

  // Multi-promo list (preferred). Legacy promo* fields above are kept
  // for backward-compat and used as a fallback when this list is empty.
  promos: PromoItem[];

  // Cloudinary CDN
  cloudinaryEnabled: boolean;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
}

export function makeEmptyPromo(): PromoItem {
  return {
    id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "New Promo",
    enabled: false,
    headlineEn: "",
    headlineRo: "",
    subEn: "",
    subRo: "",
    taglineEn: "",
    taglineRo: "",
    bodyEn: "",
    bodyRo: "",
    primaryEn: "Yes, I am interested!",
    primaryRo: "Da, sunt interesat!",
    secondaryEn: "No thank you",
    secondaryRo: "Nu, mulțumesc",
    footerEn: "",
    footerRo: "",
    imageOneUrl: "",
    imageTwoUrl: "",
    allModels: true,
    modelIds: [],
    modelImages: {},
  };
}

/**
 * Build a PromoItem from the legacy promo* fields. Used for migration
 * and as a fallback if no promos are configured yet.
 */
export function promoFromLegacy(s: SiteSettings): PromoItem {
  return {
    id: "promo-default",
    name: s.promoHeadlineEn || "Default Promo",
    enabled: !!s.promoEnabled,
    headlineEn: s.promoHeadlineEn,
    headlineRo: s.promoHeadlineRo,
    subEn: s.promoSubEn,
    subRo: s.promoSubRo,
    taglineEn: s.promoTaglineEn,
    taglineRo: s.promoTaglineRo,
    bodyEn: s.promoBodyEn,
    bodyRo: s.promoBodyRo,
    primaryEn: s.promoPrimaryEn,
    primaryRo: s.promoPrimaryRo,
    secondaryEn: s.promoSecondaryEn,
    secondaryRo: s.promoSecondaryRo,
    footerEn: s.promoFooterEn,
    footerRo: s.promoFooterRo,
    imageOneUrl: "",
    imageTwoUrl: "",
  };
}

/** Returns all promos, falling back to legacy single-promo if list is empty. */
export function getAllPromos(s: SiteSettings): PromoItem[] {
  if (Array.isArray(s.promos) && s.promos.length > 0) return s.promos;
  return [promoFromLegacy(s)];
}

/** Returns the first enabled promo, or null if none enabled. */
export function isPromoCurrent(p: PromoItem, now = new Date()): boolean {
  if (!p.expiresAt) return false;
  const end = new Date(`${p.expiresAt}T23:59:59`);
  return !isNaN(end.getTime()) && end.getTime() >= now.getTime();
}

/** Returns the first enabled promo with a valid, unexpired end date, or null. */
export function getActivePromo(s: SiteSettings): PromoItem | null {
  return getAllPromos(s).find((p) => p.enabled && isPromoCurrent(p)) || null;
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
  defaultMetaDescriptionEn: "TINYPODS builds premium modular tiny homes in Romania with exceptional insulation, high-performance insulated windows and efficient systems. Ready to move in within 8 weeks.",
  defaultMetaDescriptionRo: "TINYPODS construiește case modulare premium în România cu izolație excepțională, ferestre cu triplu vitraj și standarde de casă pasivă. Gata de mutat în 8 săptămâni.",
  defaultKeywords: "tiny homes Romania, modular homes, transportable homes, prefab homes Romania, case modulare, case mici, case pasive, TINYPODS",

  // Forms
  activeFormType: "form1",
  formModelImageBlackStar: "",
  formModelImageBunky: "",
  formModelImages: {},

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
  promoFooterEn: "",
  promoFooterRo: "",

  promos: [],

  // Cloudinary CDN
  cloudinaryEnabled: false,
  cloudinaryCloudName: "driv1havv",
  cloudinaryUploadPreset: "bluehand",
  cloudinaryApiKey: "896974791334947",
  cloudinaryApiSecret: "",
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
        const merged: SiteSettings = { ...DEFAULT_SETTINGS, ...stored };
        // Migrate legacy single-promo fields into promos[] if list is empty
        if (!Array.isArray(merged.promos) || merged.promos.length === 0) {
          merged.promos = [promoFromLegacy(merged)];
        }
        setSettings(merged);
      } else {
        // No stored settings yet — seed promos with the legacy defaults
        setSettings({ ...DEFAULT_SETTINGS, promos: [promoFromLegacy(DEFAULT_SETTINGS)] });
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