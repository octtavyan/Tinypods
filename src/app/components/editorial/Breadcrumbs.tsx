import { goTo } from "./ui";

/** Visible breadcrumb trail (matches the BreadcrumbList JSON-LD emitted by useSeo). */
export function Breadcrumbs({ items, light = false }: { items: { label: string; href?: string }[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className={`flex flex-wrap items-center gap-2 font-['Inter',sans-serif] text-[13px] ${light ? "text-white/60" : "text-[#73766F]"}`}>
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.href ? (
              <a href={it.href} onClick={(e) => { e.preventDefault(); goTo(it.href!); }} className="hover:underline underline-offset-4">{it.label}</a>
            ) : (
              <span aria-current="page" className={light ? "text-white" : "text-[#202321]"}>{it.label}</span>
            )}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
