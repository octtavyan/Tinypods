import { useEffect, useMemo, useState } from "react";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "./LanguageContext";
import { useModels, type ModelEntry } from "./ModelsContext";
import { useSiteSettings, type PromoItem } from "./SiteSettingsContext";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";

/**
 * A model as the promo + configurator flows see it. Always derived from the
 * live model registry, so adding/removing/disabling a model updates every flow.
 */
export interface CatalogModel {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  nameRo: string;
  size: string;
  image: string;
  basePrice: string;
  turnkeyPrice: string;
}

const BUILTIN_IMAGE: Record<string, string> = {
  "black-star-detail": defaultModel1Image,
  "bunky-detail": defaultModel2Image,
};

const BUILTIN_PRICES: Record<string, { base: string; turnkey: string }> = {
  "black-star-detail": { base: "€20,000", turnkey: "€30,000" },
  "bunky-detail": { base: "€14,520", turnkey: "€21,780" },
};

interface Detail {
  gallery: string;
  base: string;
  turnkey: string;
}

export function useModelCatalog(): CatalogModel[] {
  const { language } = useLanguage();
  const { enabledModels } = useModels();
  const { settings } = useSiteSettings();
  const [details, setDetails] = useState<Record<string, Detail>>({});

  const idsKey = enabledModels.map((m) => m.id).join("|");

  useEffect(() => {
    let alive = true;
    (async () => {
      const entries = await Promise.all(
        enabledModels.map(async (m: ModelEntry): Promise<[string, Detail]> => {
          try {
            const section = await getSection(m.id, "Model Details");
            const c: any = section ? getLocalizedContent(section, language) : null;
            const g = c?.galleryImages?.[0]?.url || c?.mainImage?.[0]?.url || "";
            return [m.id, { gallery: g, base: c?.baseStructurePriceVat || "", turnkey: c?.turnkeyPriceVat || "" }];
          } catch {
            return [m.id, { gallery: "", base: "", turnkey: "" }];
          }
        })
      );
      if (alive) setDetails(Object.fromEntries(entries));
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, language]);

  return useMemo(
    () =>
      enabledModels.map((m) => {
        const d = details[m.id];
        const legacy =
          m.id === "black-star-detail"
            ? settings.formModelImageBlackStar
            : m.id === "bunky-detail"
            ? settings.formModelImageBunky
            : "";
        const image =
          settings.formModelImages?.[m.id] ||
          legacy ||
          m.cardImageUrl ||
          d?.gallery ||
          BUILTIN_IMAGE[m.id] ||
          "";
        const fallback = BUILTIN_PRICES[m.id];
        return {
          id: m.id,
          slug: m.slug,
          name: (language === "ro" ? m.nameRo : m.nameEn) || m.nameEn || m.nameRo || m.slug,
          nameEn: m.nameEn || m.nameRo || m.slug,
          nameRo: m.nameRo || m.nameEn || m.slug,
          size: m.size,
          image,
          basePrice: d?.base || fallback?.base || "",
          turnkeyPrice: d?.turnkey || fallback?.turnkey || "",
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabledModels, details, language, settings.formModelImages, settings.formModelImageBlackStar, settings.formModelImageBunky]
  );
}

/** Models a promo features, with its custom images applied. Never empty if any model exists. */
export function selectPromoModels(promo: PromoItem | null | undefined, catalog: CatalogModel[]): CatalogModel[] {
  if (!promo) return [];
  const picked =
    promo.allModels === false && promo.modelIds?.length
      ? catalog.filter((m) => promo.modelIds!.includes(m.id))
      : catalog;
  const list = picked.length > 0 ? picked : catalog;
  return list.map((m) => ({ ...m, image: promo.modelImages?.[m.id] || m.image }));
}

/** Match a model by id, slug or (either-language) name, case-insensitively. */
export function findCatalogModel(catalog: CatalogModel[], query?: string): CatalogModel | undefined {
  const q = (query || "").trim().toLowerCase();
  if (!q) return undefined;
  return catalog.find(
    (m) =>
      m.id.toLowerCase() === q ||
      m.slug.toLowerCase() === q ||
      m.nameEn.toLowerCase() === q ||
      m.nameRo.toLowerCase() === q
  ) || (q === "bunky" || q === "bunkie" ? catalog.find((m) => m.slug === "bunky") : undefined);
}
