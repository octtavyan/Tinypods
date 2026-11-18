/**
 * Pricing resolution for model pages. Tinypods publishes ONE configuration: Turnkey (Romanian "La cheie").
 *
 * A Turnkey offer is shown only when ALL of these hold; otherwise the page shows "Request a quote":
 *  - master switch `specApproved` is on
 *  - `turnkeyPriceApproved` is on
 *  - a turnkey amount is present
 *  - VAT treatment is approved (`vatTreatment` = "included" | "excluded"); VAT is never assumed
 *  - the owner-maintained turnkey inclusion list is non-empty (guard: inclusions are never invented)
 * Base-structure data is ignored entirely, even if still stored in the CMS.
 */
export interface Offer {
  title: string;
  price: string;
  vat: "included" | "excluded";
  vatRate?: number;
  items: string[];
}

export interface Resolved {
  approved: boolean;
  turnkey?: Offer;
  /** Why no offer is shown (for diagnostics / admin messaging). */
  blocked?: "switch-off" | "not-approved" | "no-price" | "no-vat" | "no-inclusions";
  scopeNote: string;
}

/** Component brands are not confirmed as standard for a given model, so they are not named in published inclusion lists. */
export function neutralizeBrands(item: string): string {
  return item
    .replace(/\bSalamander\s+(GreenEvolution\s+\d+\s+MD\s+PREMIUM\s+)?/i, "")
    .replace(/\bVelux\b/gi, "roof")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const clean = (items: unknown, title: string): string[] =>
  (Array.isArray(items) ? items : [])
    .map((t) => neutralizeBrands(String(t).trim()))
    .filter((t) => t && t.toLowerCase() !== title.trim().toLowerCase());

export function resolveOffers(c: any): Resolved {
  if (!c?.specApproved) return { approved: false, blocked: "switch-off", scopeNote: "" };
  const scopeNote = String(c.scopeNote || "").trim();
  if (!c.turnkeyPriceApproved) return { approved: true, blocked: "not-approved", scopeNote };
  const price = String(c.turnkeyPriceVat ?? "").trim();
  if (!price || !parsePrice(price)) return { approved: true, blocked: "no-price", scopeNote };
  const vat = c.vatTreatment === "included" || c.vatTreatment === "excluded" ? c.vatTreatment : null;
  if (!vat) return { approved: true, blocked: "no-vat", scopeNote };
  const title = String(c.turnkeyTitle || "Turnkey").trim();
  const items = clean(c.turnkeyItems, title);
  if (items.length === 0) return { approved: true, blocked: "no-inclusions", scopeNote };
  const rate = Number(c.vatRate);
  return { approved: true, turnkey: { title, price, vat, vatRate: Number.isFinite(rate) && rate > 0 ? rate : undefined, items }, scopeNote };
}

/** "€28,000" -> { value: 28000, currency: "EUR" } (null when it cannot be parsed unambiguously). */
export function parsePrice(price: string): { value: number; currency: string } | null {
  const currency = /€|eur/i.test(price) ? "EUR" : /ron|lei/i.test(price) ? "RON" : null;
  const digits = price.replace(/[^\d.,]/g, "");
  if (!currency || !digits) return null;
  const n = Number(digits.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? { value: n, currency } : null;
}
