import { useEffect, useState } from "react";
import { API_URL } from "./api-url";
import { publicAnonKey } from "./supabase/info";
import { useLanguage } from "../contexts/LanguageContext";

/**
 * Automatic EN -> RO translation for the English master copy.
 * Results are cached in localStorage (keyed by content hash) so each text block is translated once per browser.
 * English is shown until the translation arrives; failures fall back to English.
 * Romanian output is machine-generated and should be reviewed.
 */
const CACHE_PREFIX = "tp:ro:v1:";
const inflight = new Map<string, Promise<any>>();

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + s.length.toString(36);
}

async function post(path: string, content: unknown): Promise<any | null> {
  try {
    const r = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
      body: JSON.stringify({ content, targetLang: "ro" }),
    });
    if (!r.ok) return null;
    return (await r.json()).translated ?? null;
  } catch { return null; }
}

function sameShape(a: any, b: any): boolean {
  if (typeof a === "string") return typeof b === "string";
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => sameShape(x, b[i]));
  if (a && typeof a === "object") return !!b && typeof b === "object" && Object.keys(a).every((k) => sameShape(a[k], b[k]));
  return true;
}

function translate(content: object, key: string): Promise<any> {
  if (!inflight.has(key)) {
    inflight.set(key, (async () => {
      const t = (await post("/ai/translate", content)) ?? (await post("/translate-object", content));
      if (t && sameShape(content, t)) {
        try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(t)); } catch {}
        return t;
      }
      inflight.delete(key);
      return null;
    })());
  }
  return inflight.get(key)!;
}

export function useRo<T extends object>(value: T): T {
  const { language } = useLanguage();
  const json = JSON.stringify(value);
  const key = hash(json);
  const [out, setOut] = useState<T | null>(null);

  useEffect(() => {
    if (language !== "ro") { setOut(null); return; }
    let live = true;
    try {
      const c = localStorage.getItem(CACHE_PREFIX + key);
      if (c) { setOut(JSON.parse(c)); return; }
    } catch {}
    setOut(null);
    translate(JSON.parse(json), key).then((t) => { if (live && t) setOut(t); });
    return () => { live = false; };
  }, [language, key]);

  return language === "ro" && out ? out : value;
}

/** Recursively fills {name}/{area} tokens in every string of a value. */
export function deepMap<T>(v: T, fn: (s: string) => string): T {
  if (typeof v === "string") return fn(v) as any;
  if (Array.isArray(v)) return v.map((x) => deepMap(x, fn)) as any;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepMap(x, fn)])) as any;
  return v;
}
