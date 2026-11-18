/**
 * Pricing / configuration resolution for model pages.
 *
 * Rules (Tinypods third audit):
 *  - Nothing commercial is shown unless the master switch `specApproved` is on.
 *  - A configuration (base structure / turnkey) is shown as an offer only when ALL are present:
 *    its own approval flag, an amount, an approved VAT treatment and a non-empty inclusion list.
 *    Otherwise that configuration falls back to "Request a quote" (no partial offer is published).
 *  - VAT is never assumed: the label comes from `vatTreatment` ("included" | "excluded").
 */
export interface Offer {
  key: "base" | "turnkey";
  title: string;
  price: string;
  vat: "included" | "excluded";
  items: string[];
}

export interface Resolved {
  approved: boolean;
  base?: Offer;
  turnkey?: Offer;
  /** Optional approved statement about transport, crane, placement, site works and utility connections. */
  scopeNote: string;
}

const clean = (items: unknown, title: string): string[] =>
  (Array.isArray(items) ? items : []).map((t) => String(t).trim()).filter((t) => t && t.toLowerCase() !== title.trim().toLowerCase());

export function resolveOffers(c: any): Resolved {
  if (!c?.specApproved) return { approved: false, scopeNote: "" };
  const vat = c.vatTreatment === "included" || c.vatTreatment === "excluded" ? c.vatTreatment : null;
  const build = (key: "base" | "turnkey"): Offer | undefined => {
    const flag = key === "base" ? c.basePriceApproved : c.turnkeyPriceApproved;
    const price = String((key === "base" ? c.baseStructurePriceVat : c.turnkeyPriceVat) ?? "").trim();
    const title = String((key === "base" ? c.baseStructureTitle : c.turnkeyTitle) || (key === "base" ? "Base structure" : "Turnkey")).trim();
    const items = clean(key === "base" ? c.baseStructureItems : c.turnkeyItems, title);
    if (!flag || !price || !vat || items.length === 0) return undefined;
    return { key, title, price, vat, items };
  };
  return { approved: true, base: build("base"), turnkey: build("turnkey"), scopeNote: String(c.scopeNote || "").trim() };
}

/** "€32,000" -> { value: 32000, currency: "EUR" } (null when it cannot be parsed unambiguously). */
export function parsePrice(price: string): { value: number; currency: string } | null {
  const currency = /€|eur/i.test(price) ? "EUR" : /ron|lei/i.test(price) ? "RON" : null;
  const digits = price.replace(/[^\d.,]/g, "");
  if (!currency || !digits) return null;
  const n = Number(digits.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? { value: n, currency } : null;
}
