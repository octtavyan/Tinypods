import { useLanguage } from "../../contexts/LanguageContext";
import { localize } from "../../utils/siteLocale";
import { Ruler, Move, Users, Home, Layers, Tag, Thermometer, Snowflake, AppWindow, Zap, Droplets, Sofa, Flame, Check, Factory, Truck, KeyRound, type LucideIcon } from "lucide-react";
import { display, body } from "./ui";

const RULES: [RegExp, LucideIcon][] = [
  [/footprint|m²|m2|sqm|floor/i, Ruler],
  [/insulation|thermal|foam|polyurethane/i, Thermometer],
  [/steel|frame|chassis|structure|metal/i, Layers],
  [/btu|\bac\b|air|heat|cool|inverter/i, Snowflake],
  [/window|glaz|profile|velux|salamander/i, AppWindow],
  [/electric|light|outlet|socket/i, Zap],
  [/bath|plumb|sanitary|water|boiler/i, Droplets],
  [/floor|furniture|mdf|osb|interior|kitchen/i, Sofa],
  [/fire|burn/i, Flame],
];
export function iconFor(text: string): LucideIcon {
  return RULES.find(([re]) => re.test(text))?.[1] ?? Check;
}

/** Splits CMS spec text ("Title - description" blocks separated by blank lines) into icon rows. */
export function SpecList({ text, hideInsulationThickness = false }: { text: string; hideInsulationThickness?: boolean }) {
  const { locale } = useLanguage();
  // Insulation thickness conflicts for some models until engineering confirms it: show a pointer to the project specification instead.
  const redact = (b: string) => hideInsulationThickness && /insulation|izola/i.test(b)
    ? b.replace(/\b\d+([.,]\d+)?\s?cm\b/gi, "").replace(/\s{2,}/g, " ").replace(/^\s*/, "").replace(/(closed cell\)|closed-cell\))?/i, "$1") 
    : b;
  const blocks = (text || "").split(/\n\s*\n/).map((b) => redact(b.trim())).filter(Boolean);
  return (
    <ul className="divide-y divide-[#171717]/10 border-y border-[#171717]/10">
      {blocks.map((b, i) => {
        const m = b.match(/^(.{2,70}?)\s[-–—]\s([\s\S]+)$/);
        const title = m ? localize(locale,m[1]).replace(/external footprint/g, localize(locale,"external footprint","suprafață exterioară")) : "";
        const desc = localize(locale,m ? m[2] : b).replace(/external footprint/g, localize(locale,"external footprint","suprafață exterioară"));
        const Icon = iconFor(b);
        return (
          <li key={i} className="flex gap-4 py-5">
            <span className="shrink-0 w-10 h-10 rounded-full bg-[#171717]/[0.06] text-[#555555] flex items-center justify-center"><Icon className="w-5 h-5" aria-hidden /></span>
            <div className={`${body} text-[15px] leading-[1.65] text-[#555555]`}>
              {title && <p className={`${display} text-[16px] font-medium text-[#171717] mb-0.5`}>{title}</p>}
              {desc}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function QuickFact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 border-b border-black/10 py-4 min-w-0">
      <span className="w-6 h-6 text-[#555555] flex items-center justify-center shrink-0"><Icon className="w-5 h-5" aria-hidden /></span>
      <div>
        <p className={`${body} text-[12px] text-[#666666]`}>{label}</p>
        <p className={`${display} text-[16px] font-medium text-[#171717]`}>{value}</p>
      </div>
    </div>
  );
}
export const FACT_ICONS = { Ruler, Move, Users, Home, Tag };
export const STEP_ICONS = [Factory, Truck, KeyRound];


