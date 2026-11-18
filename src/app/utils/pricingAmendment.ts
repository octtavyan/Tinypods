import { kvGet, kvSet } from "./supabase-direct";
import { forceClearCMSCache } from "./cms-data";

/**
 * Owner amendment (18 Nov 2026): Turnkey is the only public configuration. Gross, VAT-included (21%) prices.
 * Only the listed fields of the three model detail records are touched; record IDs, slugs and relationships are unchanged.
 * Inclusion lists are never created or edited here (only an existing Romanian list is reused for Nova when the English lists are identical).
 */
const MODELS: Record<string, { gross: string; net: string; vat: string }> = {
  "black-star-detail": { gross: "€45,000", net: "€37,190.08", vat: "€7,809.92" },
  "bunky-detail": { gross: "€28,000", net: "€23,140.50", vat: "€4,859.50" },
  "nova-detail": { gross: "€49,000", net: "€40,495.87", vat: "€8,504.13" },
};

export interface AmendmentResult {
  ok: boolean;
  error?: string;
  backupKey?: string;
  changed: string[];
  verified: Record<string, { price: string; approved: boolean; vat: string; vatRate: number; baseApproved: boolean; basePrice: string; inclusionItems: number; technicalSpecApproved: boolean }>;
  blocked: string[]; // models whose price stays hidden because the turnkey inclusion list is empty
}

const keyFor = (id: string) => `section:${id}:model-details`;

export async function applyPricingAmendment(): Promise<AmendmentResult> {
  const result: AmendmentResult = { ok: false, changed: [], verified: {}, blocked: [] };
  const records: Record<string, any> = {};
  const backup: Record<string, any> = {};
  for (const id of Object.keys(MODELS)) {
    const v = await kvGet(keyFor(id));
    if (!v) return { ...result, error: `Record ${keyFor(id)} not found. Nothing was changed.` };
    backup[keyFor(id)] = JSON.parse(JSON.stringify(v));
    records[id] = JSON.parse(JSON.stringify(v));
  }

  for (const [id, p] of Object.entries(MODELS)) {
    const v = records[id];
    for (const variant of ["content", "content_en", "content_ro"] as const) {
      const c = v[variant];
      if (!c || typeof c !== "object") continue;
      c.turnkeyPriceVat = p.gross;   // gross customer price, VAT included
      c.turnkeyPrice = p.net;        // internal reference (net of VAT)
      c.baseStructurePriceVat = "";  // base structure is not published
      c.baseStructurePrice = "";
      if (variant !== "content_ro") {
        c.specApproved = true;             // master switch stays on
        c.technicalSpecApproved = false;   // free-text technical claims stay unpublished
        c.turnkeyPriceApproved = true;
        c.basePriceApproved = false;
        c.vatTreatment = "included";
        c.vatRate = 21;
      }
    }
  }
  // Nova: its Romanian inclusion list is still the English text; reuse the existing Romanian translation of the identical Black Star list.
  const bs = records["black-star-detail"], nv = records["nova-detail"];
  const same = JSON.stringify(nv.content_ro?.turnkeyItems) === JSON.stringify(bs.content_en?.turnkeyItems);
  if (same && JSON.stringify(bs.content_ro?.turnkeyItems) !== JSON.stringify(bs.content_en?.turnkeyItems)) {
    nv.content_ro.turnkeyItems = bs.content_ro.turnkeyItems;
    nv.content_ro.turnkeyTitle = bs.content_ro.turnkeyTitle || "La cheie";
  }

  const backupKey = `backup:pricing-amendment:${Date.now()}`;
  if (!(await kvSet(backupKey, backup))) return { ...result, error: "Could not save the backup. Nothing was changed." };
  for (const id of Object.keys(MODELS)) {
    if (!(await kvSet(keyFor(id), records[id]))) return { ...result, backupKey, error: `Failed to save ${keyFor(id)}. Backup: ${backupKey}` };
    result.changed.push(keyFor(id));
  }
  await kvSet("content:version", Date.now().toString());
  forceClearCMSCache();

  // Read every record back and verify the exact saved values.
  let allGood = true;
  for (const [id, p] of Object.entries(MODELS)) {
    const saved = await kvGet(keyFor(id));
    const c = saved?.content_en || saved?.content || {};
    const items = (Array.isArray(c.turnkeyItems) ? c.turnkeyItems : []).filter((t: string) => String(t).trim() && String(t).trim().toLowerCase() !== "turnkey");
    result.verified[id] = { price: c.turnkeyPriceVat, approved: c.turnkeyPriceApproved === true, vat: c.vatTreatment, vatRate: c.vatRate, baseApproved: c.basePriceApproved === true, basePrice: c.baseStructurePriceVat, inclusionItems: items.length, technicalSpecApproved: c.technicalSpecApproved === true };
    const ok = c.turnkeyPriceVat === p.gross && c.turnkeyPriceApproved === true && c.vatTreatment === "included" && c.vatRate === 21 && c.basePriceApproved === false && !c.baseStructurePriceVat && c.technicalSpecApproved === false && c.specApproved === true;
    if (!ok) allGood = false;
    if (items.length === 0) result.blocked.push(id);
  }
  result.ok = allGood;
  if (!allGood) result.error = "Read-back verification failed for at least one field. See the backup to restore.";
  return result;
}
