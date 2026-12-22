import { useMemo } from "react";
import { localize } from "./siteLocale";
import { useLanguage } from "../contexts/LanguageContext";

/** Recursively maps every string in a value. */
export function deepMap<T>(v: T, fn: (s: string) => string): T {
  if (typeof v === "string") return fn(v) as any;
  if (Array.isArray(v)) return v.map((x) => deepMap(x, fn)) as any;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepMap(x, fn)])) as any;
  return v;
}

/** Localize reviewed site copy synchronously, without a network translation dependency. */
export function useRo<T extends object>(value: T): T {
  const { locale } = useLanguage();
  const json = JSON.stringify(value);
  return useMemo(() => locale === "en" ? value : deepMap(JSON.parse(json) as T, (s) => localize(locale, s)), [locale, json]);
}
