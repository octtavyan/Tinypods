import { showroom } from "../content/contactLinks";
import buyerCopy from "../content/buyer-copy.json";
import { getSiteLocale, parseLocale, localize } from "./siteLocale";
import { useEffect } from "react";

export const SITE_URL = "https://www.tinypods.ro";

export interface SeoOptions {
  title: string;
  description: string;
  /** Canonical path, e.g. "/model/black-star". */
  path: string;
  noindex?: boolean;
  image?: string;
  /** Extra page-specific JSON-LD nodes (BreadcrumbList etc.). */
  jsonLd?: object[];
}

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", content);
}

/** Verified entity facts only (taken from the site's own Contact/Footer content). */
const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Tinypods",
  url: `${SITE_URL}/`,
  telephone: "+40 752 109 002",
  email: "hello@tinypods.ro",
  address: { "@type": "PostalAddress", streetAddress: "Str. Bisericii nr. 5", addressLocality: "Movilița", postalCode: "927180", addressCountry: "RO" },
  sameAs: [showroom.facebook, showroom.instagram],
};
const WEBSITE = { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Tinypods", url: `${SITE_URL}/`, publisher: { "@id": `${SITE_URL}/#organization` } };

export function breadcrumbLd(items: { name: string; path?: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem", position: i + 1, name: it.name,
      ...(it.path ? { item: `${SITE_URL}${it.path}` } : {}),
    })),
  };
}

export function applySeo(o: SeoOptions) {
  const locale=getSiteLocale();
  const explicit=parseLocale(new URLSearchParams(location.search).get("lang"));
  const path=o.path === "/" ? "/" : o.path;
  const key=({"/":"home","/models":"models","/how-it-works":"delivery","/model/bunky":"bunky","/model/black-star":"blackstar","/model/nova":"nova"} as const)[path as "/"|"/models"|"/how-it-works"|"/model/bunky"|"/model/black-star"|"/model/nova"];
  const localized=key ? buyerCopy[locale].meta[key] : undefined;
  const title=localized?.[0] || localize(locale,o.title);
  const description=localized?.[1] || localize(locale,o.description);
  // Do not index preliminary SK/CS/PL variants before complete translation.
  const unfinished=explicit!==undefined && !["en","ro"].includes(explicit);
  const production=["tinypods.ro","www.tinypods.ro"].includes(location.hostname);
  const noindex=!!o.noindex || unfinished || !production;
  const url=`${SITE_URL}${path}${explicit==="ro" && key?"?lang=ro":""}`;
  document.title = title;
  setMeta("name", "description", description);
  setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1");
  let canon = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canon) { canon = document.createElement("link"); canon.rel = "canonical"; document.head.appendChild(canon); }
  canon.href = url;
  document.head.querySelectorAll('link[data-tp-language]').forEach(el=>el.remove());
  if(key && !unfinished && !o.noindex) for(const [lang,suffix] of [["en",""],["ro","?lang=ro"],["x-default",""]]) {
    const link=document.createElement("link"); link.rel="alternate"; link.hreflang=lang; link.href=SITE_URL+path+suffix; link.dataset.tpLanguage="true"; document.head.appendChild(link);
  }
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", "Tinypods");
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:url", url);
  if (o.image) { setMeta("property", "og:image", o.image); setMeta("name", "twitter:image", o.image); }
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);

  let ld = document.getElementById("tp-jsonld") as HTMLScriptElement | null;
  if (o.noindex || unfinished) { ld?.remove(); return; }
  if (!ld) { ld = document.createElement("script"); ld.id = "tp-jsonld"; ld.type = "application/ld+json"; document.head.appendChild(ld); }
  const nodes=(o.jsonLd ?? []).filter((n:any)=>n["@type"]!=="FAQPage" || locale==="en").map((n:any)=>n["@type"]==="Product"?{...n,description,offers:{...n.offers,url}}:n);
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [ORGANIZATION, WEBSITE, {"@type":"WebPage",url,name:title,description,inLanguage:locale}, ...nodes] });
}

export function useSeo(o: SeoOptions | null) {
  const key = o ? JSON.stringify(o) : "";
  useEffect(() => { if (!o) return; const update=()=>applySeo(o); update(); window.addEventListener("tinypods:locale",update); return()=>window.removeEventListener("tinypods:locale",update); }, [key]);
}


