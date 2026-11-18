import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { kvGet, kvSet } from "../utils/supabase-direct";

// ── Types ────────────────────────────────────────────────────────
// A model is a tiny-home product. The registry is the single source of truth
// that drives the header "Models" dropdown, the landing model cards, and the
// slug → detail-page routing. Detail-page CONTENT still lives in the CMS under
// the model's `id` (used as the detail pageId, e.g. "black-star-detail").
export interface ModelEntry {
  id: string;            // detail pageId, stable, never changes (e.g. "black-star-detail")
  slug: string;          // route slug used in /model/<slug> (e.g. "black-star")
  nameEn: string;
  nameRo: string;
  enabled: boolean;      // show in menu + landing
  order: number;         // sort order (ascending)
  size: string;          // e.g. "24 m² external footprint"
  dimensions: string;    // e.g. "3.2 × 7.5 m"
  descriptionEn: string;
  descriptionRo: string;
  cardImageUrl: string;  // landing card background image (empty => builtin default / gray)
  builtin?: boolean;     // seeded models — protected from deletion
}

const KV_KEY = "models:registry";

// Seeded models — the two that already exist. Never removed; editable but not deletable.
export const SEED_MODELS: ModelEntry[] = [
  {
    id: "black-star-detail",
    slug: "black-star",
    nameEn: "Black Star",
    nameRo: "Black Star",
    enabled: true,
    order: 0,
    size: "24 m² external footprint",
    dimensions: "3.2 × 7.5 m",
    descriptionEn: "specifically build for your Garden Office/Air Bnb/Tiny Living",
    descriptionRo: "construită special pentru Biroul de Grădină/Air Bnb/Tiny Living",
    cardImageUrl: "",
    builtin: true,
  },
  {
    id: "bunky-detail",
    slug: "bunky",
    nameEn: "Bunkie",
    nameRo: "Bunkie",
    enabled: true,
    order: 1,
    size: "19.2 m² external footprint",
    dimensions: "3.2 × 6 m",
    descriptionEn: "specifically build for your Garden Office/Air Bnb/Tiny Living",
    descriptionRo: "construită special pentru Biroul de Grădină/Air Bnb/Tiny Living",
    cardImageUrl: "",
    builtin: true,
  },
];

/** Merge stored models with the seeds so the builtins are ALWAYS present. */
function withSeeds(stored: ModelEntry[] | null | undefined): ModelEntry[] {
  const list: ModelEntry[] = Array.isArray(stored) ? [...stored] : [];
  for (const seed of SEED_MODELS) {
    const existing = list.find((m) => m.id === seed.id);
    if (!existing) {
      list.push({ ...seed });
    } else {
      // Keep admin edits, but guarantee the protected flags/keys exist.
      existing.builtin = true;
      if (!existing.slug) existing.slug = seed.slug;
    }
  }
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Localised model name helper. */
/** Official visible spellings (registry values from older content may read "Blackstar" / "Bunky"). */
function officialName(n: string): string {
  return n.replace(/^blackstar$/i, "Black Star").replace(/^bunky$/i, "Bunkie");
}

export function getModelName(m: ModelEntry, language: "en" | "ro"): string {
  return officialName((language === "ro" ? m.nameRo : m.nameEn) || m.nameEn || m.nameRo || m.slug);
}

/** Localised model description helper. */
export function getModelDescription(m: ModelEntry, language: "en" | "ro"): string {
  return (language === "ro" ? m.descriptionRo : m.descriptionEn) || m.descriptionEn || "";
}

// ── Context ──────────────────────────────────────────────────────
interface ModelsContextType {
  models: ModelEntry[];              // all models (incl. disabled), sorted by order
  enabledModels: ModelEntry[];       // enabled only, sorted by order
  loading: boolean;
  saveModels: (next: ModelEntry[]) => Promise<boolean>;
  refreshModels: () => Promise<void>;
}

const ModelsContext = createContext<ModelsContextType>({
  models: SEED_MODELS,
  enabledModels: SEED_MODELS,
  loading: true,
  saveModels: async () => false,
  refreshModels: async () => {},
});

export function useModels() {
  return useContext(ModelsContext);
}

// ── Provider ─────────────────────────────────────────────────────
export function ModelsProvider({ children }: { children: ReactNode }) {
  const [models, setModels] = useState<ModelEntry[]>(withSeeds(null));
  const [loading, setLoading] = useState(true);

  const loadModels = useCallback(async () => {
    try {
      const stored = await kvGet(KV_KEY);
      setModels(withSeeds(stored?.models ?? stored));
    } catch {
      setModels(withSeeds(null));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  const saveModels = useCallback(async (next: ModelEntry[]): Promise<boolean> => {
    // Normalise order to match array position and always keep the seeds.
    const normalised = withSeeds(next).map((m, i) => ({ ...m, order: i }));
    const ok = await kvSet(KV_KEY, { models: normalised });
    if (ok) setModels(normalised);
    return ok;
  }, []);

  const refreshModels = useCallback(async () => {
    setLoading(true);
    await loadModels();
  }, [loadModels]);

  const enabledModels = models.filter((m) => m.enabled);

  return (
    <ModelsContext.Provider value={{ models, enabledModels, loading, saveModels, refreshModels }}>
      {children}
    </ModelsContext.Provider>
  );
}
