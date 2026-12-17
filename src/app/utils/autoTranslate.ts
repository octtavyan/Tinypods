import { useEffect, useMemo, useState } from "react";
import { localize } from "./siteLocale";
import { useLanguage } from "../contexts/LanguageContext";
import { needsTranslation, staticRo, translateMany } from "./machineTranslate";

/** Recursively maps every string in a value. */
export function deepMap<T>(v: T, fn: (s: string) => string): T {
  if (typeof v === "string") return fn(v) as any;
  if (Array.isArray(v)) return v.map((x) => deepMap(x, fn)) as any;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepMap(x, fn)])) as any;
  return v;
}

function collect(v: unknown, into: Set<string>) {
  if (typeof v === "string") { if (needsTranslation(v)) into.add(v); }
  else if (Array.isArray(v)) v.forEach((x) => collect(x, into));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collect(x, into));
}

/**
 * Returns `value` in the active language. English is returned as-is. For Romanian every string is
 * looked up in the reviewed dictionary (content/copy.ro.ts) first; any remaining natural-language
 * text is machine-translated in the background (cached) and falls back to English until ready.
 */
export function useRo<T extends object>(value: T): T {
  const { language, locale } = useLanguage();
  const json = JSON.stringify(value);
  const [mt, setMt] = useState<Record<string, string>>({});

  const missing = useMemo(() => {
    if (language !== "ro") return [] as string[];
    const set = new Set<string>(); collect(JSON.parse(json), set); return [...set];
  }, [language, json]);

  useEffect(() => {
    const todo = missing.filter((s) => !(s in mt));
    if (!todo.length) return;
    let live = true;
    translateMany(todo).then((res) => {
      if (!live) return;
      const add: Record<string, string> = {};
      todo.forEach((s, i) => { if (res[i]) add[s] = res[i]!; });
      if (Object.keys(add).length) setMt((p) => ({ ...p, ...add }));
    });
    return () => { live = false; };
  }, [missing]);

  return useMemo(
    () => (language === "ro" ? deepMap(JSON.parse(json) as T, (s) => staticRo(s) ?? mt[s] ?? s) : locale === "en" ? value : deepMap(JSON.parse(json) as T, (s) => localize(locale,s))),
    [language, locale, json, mt],
  );
}
