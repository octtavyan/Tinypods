import { localize } from "../../utils/siteLocale";
import { ADDONS, ADDON_COPY, formatEur } from "../../content/addons";
import { useLanguage } from "../../contexts/LanguageContext";

/** Accessible checklist of optional extras used inside the quote forms. Controlled by the parent. */
export function AddonPicker({ value, onChange, tone = "light", className = "" }: { value: string[]; onChange: (ids: string[]) => void; tone?: "light" | "dark"; className?: string }) {
  const { language , locale} = useLanguage();
  const l = language === "ro" ? "ro" : "en";
  const c = Object.fromEntries(Object.entries(ADDON_COPY[l]).map(([k,v])=>[k, localize(locale,v)])) as typeof ADDON_COPY.en;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const total = ADDONS.filter((a) => value.includes(a.id)).reduce((s, a) => s + a.price, 0);
  const dark = tone === "dark";
  return (
    <fieldset className={className}>
      <legend className={`font-sans text-[14px] mb-3 ${dark ? "text-white" : "text-[#171717]"}`}>{c.legend}</legend>
      <div className="space-y-2">
        {ADDONS.map((a) => {
          const checked = value.includes(a.id);
          return (
            <label key={a.id} className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${checked ? (dark ? "border-white bg-white/10" : "border-[#171717] bg-[#e8e8e8]") : (dark ? "border-white/20 hover:border-white/40" : "border-[#858585] bg-white hover:border-[#171717]")}`}>
              <input type="checkbox" checked={checked} onChange={() => toggle(a.id)} className="mt-1 w-5 h-5 shrink-0 accent-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]" />
              <span className="flex-1 min-w-0">
                <span className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 font-sans text-[15px] font-medium ${dark ? "text-white" : "text-[#171717]"}`}>
                  {localize(locale,a.name[l])}<span className="shrink-0">+{formatEur(a.price)}</span>
                </span>
                {a.includes && <span className={`block mt-0.5 text-[12px] ${dark ? "text-white/60" : "text-[#555555]"}`}>{c.includes}: {a.includes[l].map(v=>localize(locale,v)).join(", ")}</span>}
              </span>
            </label>
          );
        })}
      </div>
      <p className={`mt-2 text-[13px] font-sans ${dark ? "text-white/70" : "text-[#555555]"}`} aria-live="polite">
        {value.length ? `${c.subtotal}: ${formatEur(total)}` : c.none}
      </p>
    </fieldset>
  );
}

