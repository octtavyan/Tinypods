import { API_URL } from "./api-url";
import { publicAnonKey } from "./supabase/info";
import { RO_DICT } from "../content/copy.ro";

/**
 * EN -> RO translation pipeline used for text that has no reviewed Romanian yet.
 * Order: reviewed dictionary -> Claude via the edge function (only when an ANTHROPIC key is configured).
 * No free third-party translation service is used. Untranslated text stays in English.
 */
const CACHE = "tp:mt:v2:";
// Purge cached output from earlier versions (including free-service results).
try { for (const k of Object.keys(localStorage)) if (k.startsWith("tp:mt:v1:") || k.startsWith("tp:ro:v1:")) localStorage.removeItem(k); } catch {}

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
  // No free translation service: untranslated text stays in English until a reviewed Romanian string exists.
  return result;
}
