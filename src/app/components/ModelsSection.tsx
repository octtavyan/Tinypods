import { useLanguage } from "../contexts/LanguageContext";
import { useModels, getModelName, getModelDescription } from "../contexts/ModelsContext";
import { ArrowUpRight } from "lucide-react";
import { OptimizedImage } from "./OptimizedImage";
import { MODEL_PROFILES, HOME } from "../content/copy";
import { useRo } from "../utils/autoTranslate";
import { track } from "../utils/analytics";
import { PRICES } from "../content/catalog";
import visualCopy from "../content/visual-copy.json";
import { formatArea, goTo } from "./editorial/ui";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";
const BUILTIN_IMAGES:Record<string,string>={"black-star-detail":defaultModel1Image,"bunky-detail":defaultModel2Image};
export function ModelsSection(){
 const { language, locale }=useLanguage();
 const { enabledModels }=useModels();
 const t=visualCopy[locale];
 const cardCopy=useRo({explore:HOME.cards.explore,note:HOME.cards.areaNote,desc:Object.fromEntries(Object.entries(MODEL_PROFILES).map(([id,p])=>[id,p.cardDescription])) as Record<string,string>});
 if(!enabledModels.length)return null;
 return <section className="w-full bg-[#F5F4EF] text-[#202321]" aria-labelledby="model-range">
   <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px] py-14 sm:py-20 lg:py-24">
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-8 lg:mb-12">
      <div className="max-w-3xl"><h2 id="model-range" className="font-['Manrope','Inter',sans-serif] font-medium text-[clamp(2.1rem,4.2vw,4.5rem)] leading-[1.07] tracking-[-0.045em]">{t.heading}</h2><p className="mt-3 text-[#4a4d48] text-base leading-relaxed max-w-xl">{t.catalogIntro}</p></div>
      <a href={"/models?lang="+locale} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();goTo("/models");}} className="inline-flex items-center gap-2 shrink-0 self-start md:self-end underline underline-offset-4 font-medium text-sm focus-visible:outline-2 focus-visible:outline-[#202321] py-2">{t.compare}<ArrowUpRight className="w-4 h-4" aria-hidden /></a>
    </div>
    <div className={`grid gap-8 md:gap-5 xl:gap-7 ${enabledModels.length===1?"grid-cols-1":enabledModels.length===2?"grid-cols-1 md:grid-cols-2":"grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
      {enabledModels.map(m=>{
        const name=getModelName(m,language);const image=m.cardImageUrl?.trim()||BUILTIN_IMAGES[m.id]||"";const price=PRICES[m.id];
        const path="/model/"+m.slug;
        return <article key={m.id} data-model-slug={m.slug} className="min-w-0 flex flex-col bg-white/65 border border-[#202321]/10 rounded-[14px] overflow-hidden">
          <a href={path+"?lang="+locale} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();track("model_card_click",{model:m.slug});goTo(path);}} className="group flex flex-col h-full focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#B9784E]">
            <div className="aspect-[16/11] overflow-hidden bg-[#D8D4CA]">
              {image&&<OptimizedImage src={image} alt={name+" – "+t.photo} className="w-full h-full group-hover:scale-[1.035] motion-safe:transition-transform motion-safe:duration-500" blurColor="#D8D4CA" loading="lazy"/>}
            </div>
            <div className="p-5 sm:p-6 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2"><h3 className="font-['Manrope','Inter',sans-serif] text-[28px] tracking-[-0.035em] font-medium">{name}</h3><span className="shrink-0 rounded-full border border-[#202321]/20 w-10 h-10 grid place-items-center group-hover:bg-[#202321] group-hover:text-white transition-colors"><ArrowUpRight className="w-5 h-5" aria-hidden/></span></div>
              <p className="text-sm mt-2 text-[#4a4d48]">{formatArea(m.size)} · {m.dimensions}</p>
              <p className="text-[15px] leading-relaxed text-[#4a4d48] mt-4 mb-5">{cardCopy.desc[m.slug]||getModelDescription(m,language)}</p>
              {price?.approved&&price.amount&&<div className="mt-auto border-t border-[#202321]/12 pt-4"><p className="text-[12px] text-[#73766F]">{t.price}</p><p className="mt-1 text-[25px] tracking-tight font-medium tabular-nums">{price.amount}</p></div>}
              <span className="sr-only">{cardCopy.explore} {name}</span>
            </div>
          </a>
        </article>;
      })}
    </div>
    <p className="text-[13px] text-[#4a4d48] mt-6 max-w-3xl">{cardCopy.note}</p>
   </div>
 </section>;
}
