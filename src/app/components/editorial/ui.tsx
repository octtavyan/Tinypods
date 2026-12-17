import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ArrowRight } from "lucide-react";

/** Editorial palette (Tinypods redesign). */
export const C = {
  charcoal: "#202321",
  offwhite: "#F5F4EF",
  stone: "#D8D4CA",
  sage: "#A8B2A0",
  copper: "#B9784E",
  muted: "#73766F",
};

export const display = "font-['Manrope','Poppins',sans-serif]";
export const body = "font-['Inter',sans-serif]";

export function goTo(path: string) {
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  const url = new URL(path, location.href);
  const lang = new URLSearchParams(location.search).get("lang");
  if (lang && !url.searchParams.has("lang")) url.searchParams.set("lang",lang);
  window.history.pushState({}, "", url.pathname + url.search + url.hash);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** Normalises admin-entered areas ("27 sqm", "27 mp") to "27 m²" for copy. */
export function formatArea(size?: string): string {
  if (!size) return "";
  return size
    .replace(/\s*external footprint/i, "")
    .replace(/\s*(sqm|mp|m2)\b/i, " m²")
    .replace(/(\d)m²/, "$1 m²")
    .trim();
}

/** Fade/slide-in on scroll; disabled for reduced-motion users. */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`${body} text-[12px] tracking-[0.18em] uppercase font-medium mb-5 ${light ? "text-white/60" : "text-[#B9784E]"}`}>
      {children}
    </p>
  );
}

export function H2({ children, light = false, className = "" }: { children: ReactNode; light?: boolean; className?: string }) {
  return (
    <h2 className={`${display} font-semibold tracking-[-0.02em] leading-[1.08] text-[34px] sm:text-[44px] lg:text-[56px] ${light ? "text-white" : "text-[#202321]"} ${className}`}>
      {children}
    </h2>
  );
}

export function P({ children, light = false, className = "" }: { children: ReactNode; light?: boolean; className?: string }) {
  return <p className={`${body} text-[16px] sm:text-[17px] leading-[1.7] ${light ? "text-white/75" : "text-[#4a4d48]"} ${className}`}>{children}</p>;
}

type BtnProps = {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "secondary" | "ghost-light" | "light";
  className?: string;
};

/** Link-styled button. Internal hrefs navigate client-side. */
export function Btn({ children, onClick, href, variant = "primary", className = "" }: BtnProps) {
  const styles = {
    primary: "bg-[#202321] text-white hover:bg-[#383c39] border border-[#202321]",
    secondary: "bg-transparent text-[#202321] border border-[#202321]/40 hover:border-[#202321] hover:bg-[#202321]/5",
    "ghost-light": "bg-transparent text-white border border-white/50 hover:border-white hover:bg-white/10",
    light: "bg-white text-[#202321] border border-white hover:bg-[#F5F4EF]",
  }[variant];
  const cls = `${body} inline-flex items-center justify-center gap-2 rounded-[8px] px-6 py-3.5 text-[15px] font-medium transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9784E] min-h-[48px] ${styles} ${className}`;
  if (href) {
    return (
      <a href={href} className={cls} onClick={(e) => { e.preventDefault(); onClick?.(); goTo(href); }}>
        {children}
      </a>
    );
  }
  return <button type="button" onClick={onClick} className={cls}>{children}</button>;
}

export function TextLink({ children, href, onClick, light = false }: { children: ReactNode; href?: string; onClick?: () => void; light?: boolean }) {
  const cls = `${body} group inline-flex items-center gap-2 text-[15px] font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B9784E] ${light ? "text-white" : "text-[#202321]"}`;
  const inner = <>{children}<ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /></>;
  return href ? (
    <a href={href} className={cls} onClick={(e) => { e.preventDefault(); onClick?.(); goTo(href); }}>{inner}</a>
  ) : (
    <button type="button" className={cls} onClick={onClick}>{inner}</button>
  );
}

export interface AccItem { q: string; a: string }

/** Accessible accordion (button + region, animated height, keyboard operable). */
export function Accordion({ items, light = false }: { items: AccItem[]; light?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const uid = useId();
  return (
    <div className={`divide-y ${light ? "divide-white/15 border-y border-white/15" : "divide-[#202321]/12 border-y border-[#202321]/12"}`}>
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <h3>
              <button
                type="button"
                id={`${uid}-b${i}`}
                aria-expanded={isOpen}
                aria-controls={`${uid}-p${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className={`${display} w-full flex items-center justify-between gap-4 text-left py-5 text-[18px] sm:text-[20px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B9784E] ${light ? "text-white" : "text-[#202321]"}`}
              >
                {it.q}
                <ChevronDown className={`w-5 h-5 shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>
            </h3>
            <div
              id={`${uid}-p${i}`}
              role="region"
              aria-labelledby={`${uid}-b${i}`}
              className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden">
                <p className={`${body} pb-6 pr-8 text-[16px] leading-[1.7] ${light ? "text-white/70" : "text-[#4a4d48]"}`}>{it.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Section({ children, tone = "light", id, className = "", label }: { children: ReactNode; tone?: "light" | "white" | "dark" | "stone"; id?: string; className?: string; label?: string }) {
  const bg = { light: "bg-[#F5F4EF]", white: "bg-white", dark: "bg-[#202321]", stone: "bg-[#ebe9e1]" }[tone];
  return (
    <section id={id} aria-label={label} className={`${bg} w-full scroll-mt-24 ${className}`}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-16 sm:py-24 lg:py-32">{children}</div>
    </section>
  );
}
