import { kvGet, kvGetByPrefix, kvSet } from "./supabase-direct";
import { forceClearCMSCache } from "./cms-data";
import { needsTranslation, staticRo, translateMany } from "./machineTranslate";

/** Keys whose values are not natural-language text (media, links, ids, prices, contact data). */
const SKIP_KEY = /(image|media|logo|url|link|href|email|phone|price|latitude|longitude|id|filename|type|key|slug|path|code|src|color|align)s?$/i;

export interface FillResult { ok: boolean; translated: number; sections: string[]; remaining: number; backupKey?: string; error?: string }

type Job = { set: (v: string) => void; en: string };

function isMissing(en: string, ro: unknown): boolean {
  if (typeof ro !== "string" || !ro.trim()) return true;
  // Identical long text means the Romanian field was copied from English.
  return ro.trim() === en.trim() && en.trim().length > 20 && /\s/.test(en);
}

/** content_en / content_ro walk: every English string with no Romanian counterpart becomes a job. */
function walkContent(en: any, ro: any, jobs: Job[]) {
  if (typeof en === "string") return;
  if (Array.isArray(en)) {
    en.forEach((v, i) => {
      if (typeof v === "string") {
        if (needsTranslation(v) || staticRo(v)) {
          if (isMissing(v, ro[i])) jobs.push({ en: v, set: (t) => { ro[i] = t; } });
        }
      } else if (v && typeof v === "object") {
        if (!ro[i] || typeof ro[i] !== "object") ro[i] = Array.isArray(v) ? [] : {};
        walkContent(v, ro[i], jobs);
      }
    });
    return;
  }
  if (en && typeof en === "object") {
    for (const [k, v] of Object.entries(en)) {
      if (SKIP_KEY.test(k)) continue;
      if (typeof v === "string") {
        if ((needsTranslation(v) || staticRo(v)) && isMissing(v, ro[k])) jobs.push({ en: v, set: (t) => { ro[k] = t; } });
      } else if (v && typeof v === "object") {
        if (!ro[k] || typeof ro[k] !== "object") ro[k] = Array.isArray(v) ? [] : {};
        walkContent(v, ro[k], jobs);
      }
    }
  }
}

/** Settings / registry style objects: "fooEn" next to "fooRo". */
function walkPairs(obj: any, jobs: Job[]) {
  if (Array.isArray(obj)) { obj.forEach((o) => walkPairs(o, jobs)); return; }
  if (!obj || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string" && k.endsWith("En")) {
      const roKey = k.slice(0, -2) + "Ro";
      if (v.trim() && (needsTranslation(v) || staticRo(v)) && roKey in obj && isMissing(v, obj[roKey])) jobs.push({ en: v, set: (t) => { obj[roKey] = t; } });
      else if (v.trim() && (needsTranslation(v) || staticRo(v)) && !(roKey in obj) && /^(headline|sub|tagline|body|primary|secondary|footer|description|name|title)/i.test(k)) jobs.push({ en: v, set: (t) => { obj[roKey] = t; } });
    } else if (v && typeof v === "object") walkPairs(v, jobs);
  }
}

/**
 * Finds every CMS section, the models registry and site settings with missing Romanian text and fills it:
 * reviewed dictionary first, then automatic translation. Existing Romanian text is never overwritten.
 */
export async function fillMissingRomanian(): Promise<FillResult> {
  const sections = await kvGetByPrefix("section:");
  const targets: { key: string; value: any; jobs: Job[] }[] = [];

  for (const { key, value } of sections) {
    if (!value || typeof value !== "object") continue;
    const clone = JSON.parse(JSON.stringify(value));
    const en = clone.content_en || clone.content;
    if (!en) continue;
    if (!clone.content_ro || typeof clone.content_ro !== "object") clone.content_ro = {};
    const jobs: Job[] = [];
    walkContent(en, clone.content_ro, jobs);
    targets.push({ key, value: clone, jobs });
  }
  for (const key of ["models:registry", "site:settings"]) {
    const v = await kvGet(key);
    if (!v) continue;
    const clone = JSON.parse(JSON.stringify(v));
    const jobs: Job[] = [];
    walkPairs(clone, jobs);
    targets.push({ key, value: clone, jobs });
  }

  const all = targets.flatMap((t) => t.jobs);
  if (!all.length) return { ok: true, translated: 0, sections: [], remaining: 0 };

  const unique = [...new Set(all.map((j) => j.en))];
  const translated = await translateMany(unique);
  const map = new Map(unique.map((s, i) => [s, translated[i]] as const));

  let done = 0, remaining = 0;
  const touched: string[] = [];
  const backup: Record<string, any> = {};
  for (const t of targets) {
    let changed = false;
    for (const j of t.jobs) {
      const r = map.get(j.en);
      if (r) { j.set(r); done++; changed = true; } else remaining++;
    }
    if (changed) touched.push(t.key);
  }
  if (!touched.length) return { ok: remaining === 0, translated: 0, sections: [], remaining, error: remaining ? "Automatic translation was not available (rate limit or offline). Try again later." : undefined };

  for (const t of targets) if (touched.includes(t.key)) backup[t.key] = await kvGet(t.key);
  const backupKey = `backup:fill-ro:${Date.now()}`;
  if (!(await kvSet(backupKey, backup))) return { ok: false, translated: 0, sections: [], remaining, error: "Could not save backup; nothing was changed." };
  for (const t of targets) {
    if (!touched.includes(t.key)) continue;
    if (!(await kvSet(t.key, t.value))) return { ok: false, translated: done, sections: touched, remaining, backupKey, error: `Failed to save ${t.key}. Backup: ${backupKey}` };
  }
  await kvSet("content:version", Date.now().toString());
  forceClearCMSCache();
  return { ok: true, translated: done, sections: touched, remaining, backupKey };
}
