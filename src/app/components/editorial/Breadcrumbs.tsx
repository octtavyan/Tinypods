import { goTo } from "./ui";
import { useLanguage } from "../../contexts/LanguageContext";
import { localize } from "../../utils/siteLocale";

/** Visible breadcrumb trail (matches the BreadcrumbList JSON-LD emitted by useSeo). */
export function Breadcrumbs({ items, light = false }: { items: { label: string; href?: string }[]; light?: boolean }) {
  const { locale } = useLanguage();
  const tr = (l: string) => localize(locale,l);
  return (
    <nav aria-label={localize(locale,"Breadcrumb","Fir de navigare")} className="mb-5">
      <ol className={`flex flex-wrap items-center gap-2 font-['Inter',sans-serif] text-[13px] ${light ? "text-white/60" : "text-[#73766F]"}`}>
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.href ? (
              <a href={it.href + "?lang=" + locale} onClick={(e) => { if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return; e.preventDefault(); goTo(it.href!); }} className="hover:underline underline-offset-4">{tr(it.label)}</a>
            ) : (
              <span aria-current="page" className={light ? "text-white" : "text-[#202321]"}>{tr(it.label)}</span>
            )}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

