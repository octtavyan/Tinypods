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
  // Insulation thickness conflicts for some models until engineering confirms it: show a pointer to the project specification instead.
  const redact = (b: string) => hideInsulationThickness && /insulation|izola/i.test(b)
    ? b.replace(/\b\d+([.,]\d+)?\s?cm\b/gi, "").replace(/\s{2,}/g, " ").replace(/^\s*/, "").replace(/(closed cell\)|closed-cell\))?/i, "$1") + " Thickness: see project specification."
    : b;
  const blocks = (text || "").split(/\n\s*\n/).map((b) => redact(b.trim())).filter(Boolean);
  return (
    <ul className="divide-y divide-[#202321]/10 border-y border-[#202321]/10">
      {blocks.map((b, i) => {
        const m = b.match(/^(.{2,70}?)\s[-–—]\s([\s\S]+)$/);
        const title = m ? m[1] : "";
        const desc = m ? m[2] : b;
        const Icon = iconFor(b);
        return (
          <li key={i} className="flex gap-4 py-5">
            <span className="shrink-0 w-10 h-10 rounded-full bg-[#202321]/[0.06] text-[#B9784E] flex items-center justify-center"><Icon className="w-5 h-5" aria-hidden /></span>
            <div className={`${body} text-[15px] leading-[1.65] text-[#4a4d48]`}>
              {title && <p className={`${display} text-[17px] font-semibold text-[#202321] mb-0.5`}>{title}</p>}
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
    <div className="flex items-center gap-4 bg-white border border-[#202321]/10 rounded-2xl px-5 py-4 min-h-[92px]">
      <span className="w-11 h-11 rounded-full bg-[#F5F4EF] text-[#B9784E] flex items-center justify-center shrink-0"><Icon className="w-5 h-5" aria-hidden /></span>
      <div>
        <p className={`${body} text-[11px] uppercase tracking-[0.14em] text-[#73766F]`}>{label}</p>
        <p className={`${display} text-[17px] font-semibold text-[#202321]`}>{value}</p>
      </div>
    </div>
  );
}
export const FACT_ICONS = { Ruler, Move, Users, Home, Tag };
export const STEP_ICONS = [Factory, Truck, KeyRound];
