/**
 * Optional extras offered on every model (same prices for all models), owner-provided.
 * Prices are in EUR and are shown separately from the Turnkey price (they are never added into it).
 */
export interface Addon {
  id: "kitchen" | "blinds" | "screws" | "terrace";
  price: number;
  name: { en: string; ro: string };
  includes?: { en: string[]; ro: string[] };
}

export const ADDONS: Addon[] = [
  {
    id: "kitchen",
    price: 3000,
    name: { en: "Kitchen", ro: "Bucătărie" },
    includes: {
      en: ["Fridge", "Electric stove", "Washing machine", "Sink"],
      ro: ["Frigider", "Aragaz electric", "Mașină de spălat", "Chiuvetă"],
    },
  },
  { id: "blinds", price: 2000, name: { en: "Exterior blinds", ro: "Jaluzele exterioare" } },
  { id: "screws", price: 2000, name: { en: "Ground screws", ro: "Șuruburi de sol" } },
  { id: "terrace", price: 2000, name: { en: "Terrace", ro: "Terasă" } },
];

export const formatEur = (n: number) => `€${n.toLocaleString("en-US")}`;

export const ADDON_COPY = {
  en: {
    title: "Optional extras",
    intro: "Prices below are in addition to the Turnkey price and are the same for every model. Select the extras you want when you configure yours.",
    subtotal: "Selected extras",
    includes: "Includes",
    legend: "Optional extras (added to the Turnkey price)",
    none: "No extras selected",
  },
  ro: {
    title: "Extra opționale",
    intro: "Prețurile de mai jos se adaugă la prețul la cheie și sunt aceleași pentru toate modelele. Selectați extra-urile dorite când vă configurați modelul.",
    subtotal: "Extra selectate",
    includes: "Include",
    legend: "Extra opționale (se adaugă la prețul la cheie)",
    none: "Niciun extra selectat",
  },
};

/** One-line summary for the enquiry text sent to the backend, e.g. "Kitchen (€3,000), Ground screws (€2,000) = €5,000". */
export function summarizeAddons(ids: string[], lang: "en" | "ro" = "en"): string {
  const chosen = ADDONS.filter((a) => ids.includes(a.id));
  if (!chosen.length) return "";
  const total = chosen.reduce((s, a) => s + a.price, 0);
  return `${chosen.map((a) => `${a.name[lang]} (${formatEur(a.price)})`).join(", ")} = ${formatEur(total)}`;
}
