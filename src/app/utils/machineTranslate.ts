import { API_URL } from "./api-url";
import { publicAnonKey } from "./supabase/info";
import { RO_DICT } from "../content/copy.ro";

/**
 * EN -> RO translation pipeline used for text that has no reviewed Romanian yet.
 * Order: reviewed dictionary -> Claude via the edge function (when ANTHROPIC key is configured)
 * -> MyMemory public API (no key, rate limited). Results are cached per browser.
 * All machine output must be reviewed by a Romanian speaker.
 */
const CACHE = "tp:mt:v1:";

export function staticRo(text: string): string | undefined {
  return RO_DICT[text];
}

/** True for text that is worth translating (natural-language, not ids, urls, numbers or token templates). */
export function needsTranslation(s: string): boolean {
  const t = s.trim();
  if (t.length < 4) return false;
  if (RO_DICT[t] !== undefined) return false;
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(t) || /@/.test(t) && !/\s/.test(t)) return false;
  if (/[{}]/.test(t)) return false;
  if (!/[A-Za-z]{3}/.test(t)) return false;
  if (!/\s/.test(t) && (/^[a-z0-9_-]+$/.test(t) || /^[A-Z0-9_-]+$/.test(t) || /\d/.test(t))) return false;
  return true;
}

function cacheGet(s: string): string | null {
  try { return localStorage.getItem(CACHE + s); } catch { return null; }
}
function cacheSet(s: string, v: string) {
  try { localStorage.setItem(CACHE + s, v); } catch {}
}

let aiKey: Promise<boolean> | null = null;
function hasAiKey(): Promise<boolean> {
  if (!aiKey) {
    aiKey = fetch(`${API_URL}/ai/status`, { headers: { Authorization: `Bearer ${publicAnonKey}` } })
      .then((r) => r.json()).then((j) => !!j?.hasKey).catch(() => false);
  }
  return aiKey;
}

async function viaAi(strings: string[]): Promise<string[] | null> {
  try {
    const r = await fetch(`${API_URL}/ai/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
      body: JSON.stringify({ content: { items: strings }, targetLang: "ro" }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const items = j?.translated?.items;
    return Array.isArray(items) && items.length === strings.length ? items : null;
  } catch { return null; }
}

/** Splits long text into <=450 char pieces on sentence boundaries (MyMemory limit is 500). */
function pieces(text: string): string[] {
  if (text.length <= 450) return [text];
  const out: string[] = []; let cur = "";
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if ((cur + " " + sentence).length > 450 && cur) { out.push(cur); cur = sentence; }
    else cur = cur ? `${cur} ${sentence}` : sentence;
  }
  if (cur) out.push(cur);
  return out;
}

let quotaHit = false;
async function viaMyMemory(text: string): Promise<string | null> {
  if (quotaHit) return null;
  const parts: string[] = [];
  for (const piece of pieces(text)) {
    try {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(piece)}&langpair=en|ro`);
      if (!r.ok) return null;
      const j = await r.json();
      const t: string | undefined = j?.responseData?.translatedText;
      if (j?.responseStatus === 429 || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t || "")) { quotaHit = true; return null; }
      if (!t) return null;
      parts.push(t);
    } catch { return null; }
  }
  return parts.join(" ");
}

const inflight = new Map<string, Promise<string | null>>();

/** Translates strings; entries that cannot be translated resolve to null (caller keeps English). */
export async function translateMany(strings: string[]): Promise<(string | null)[]> {
  const result: (string | null)[] = strings.map((s) => staticRo(s) ?? cacheGet(s));
  const todo = strings.map((s, i) => [s, i] as const).filter(([, i]) => result[i] == null);
  if (!todo.length) return result;

  if (await hasAiKey()) {
    const ai = await viaAi(todo.map(([s]) => s));
    if (ai) todo.forEach(([s, i], k) => { result[i] = ai[k]; cacheSet(s, ai[k]); });
    return result;
  }
  // Free API: modest concurrency.
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const [s, i] = todo[next++];
      if (!inflight.has(s)) inflight.set(s, viaMyMemory(s));
      const t = await inflight.get(s)!;
      inflight.delete(s);
      if (t) { result[i] = t; cacheSet(s, t); }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return result;
}
