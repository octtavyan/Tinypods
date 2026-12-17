import copy from "../../content/architecture-copy.json";
import { useLanguage } from "../../contexts/LanguageContext";

const footprints: Record<string, number> = {bunky:6, "black-star":7.5, nova:10};
export function useArchitectureCopy(){ const {locale}=useLanguage(); return copy[locale]; }

export function Footprint({slug, name, compact=false, dimensions}: {slug:string; name:string;compact?:boolean;dimensions?:string}){
  const c=useArchitectureCopy();
  const length=footprints[slug];
  // Do not display an outdated diagram if the registry dimensions change.
  const numbers=(dimensions||"").replace(/,/g,".").match(/\d+(?:\.\d+)?/g)?.map(Number);
  if(!length || !numbers || numbers.length!==2 || !numbers.includes(3.2) || !numbers.includes(length))return null;
  return <figure className={compact?"min-w-0":"w-full max-w-[850px] mx-auto"}>
    <figcaption className="mb-3 text-sm font-medium">{name} · {c.footprint}</figcaption>
    <div className="relative w-full max-w-full" style={{paddingRight:"2rem"}}>
      <div className="mb-2 border-b border-black/40 text-center text-xs tabular-nums" style={{width: length*10+"%"}}>{length} m</div>
      <div className="relative border-2 border-[#171717] bg-white flex" style={{width:length*10+"%",aspectRatio:length/3.2}}>
        <div className="absolute inset-2 border border-black/15"/>
        <div className="absolute left-full top-0 h-full flex items-center pl-1.5 whitespace-nowrap text-xs tabular-nums">3.2 m</div>
        <span className="m-auto text-[clamp(0.7rem,2vw,1.3rem)] font-medium tabular-nums">{Number((length*3.2).toFixed(1))} m²</span>
      </div>
    </div>
  </figure>;
}

export function ModelArchitecture({slug,name,dimensions,image}:{slug:string;name:string;dimensions?:string;image?:string}){
  const c=useArchitectureCopy();
  if(!footprints[slug])return null;
  return <section id="layout" className="site-grid scroll-mt-24 pb-20 lg:pb-32">
    <h2 className="font-medium tracking-[-0.045em] leading-tight text-[clamp(2rem,4vw,4rem)] mb-8 lg:mb-14">{c.title}</h2>
    <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-stretch">
      {image && <figure className="bg-[#f5f5f5]"><img src={image} alt={name} loading="lazy" decoding="async" className="w-full aspect-[4/3] object-contain"/>{slug==="nova" && <figcaption className="px-4 pb-4 text-sm text-[#555]">{c.concept}</figcaption>}</figure>}
      <div className="bg-[#f5f5f5] p-5 sm:p-10 lg:p-12 flex flex-col justify-center">
        <Footprint slug={slug} name={name} dimensions={dimensions}/>
        {slug==="nova" && <div className="mt-8"><p className="text-sm font-medium mb-3">{c.conceptPlan}</p><div className="grid grid-cols-2 sm:grid-cols-[3fr_2fr_2fr] gap-1 text-xs"><div className="p-3 bg-white border border-black/10">{c.living}</div><div className="p-3 bg-[#e5e5e5] border border-black/10">{c.service}</div><div className="p-3 bg-white border border-black/10">{c.private}</div></div></div>}
        <p className="mt-8 text-sm leading-relaxed text-[#555]">{c.note}</p>
      </div>
    </div>
  </section>;
}

export function MaterialOverview(){
  const c=useArchitectureCopy();
  return <section className="site-grid pt-16 pb-12 lg:pt-28 lg:pb-20">
    <h2 className="font-medium tracking-[-0.045em] leading-tight text-[clamp(2rem,4vw,4rem)] mb-10">{c.materials}</h2>
    <div className="grid sm:grid-cols-3 gap-8">
      {[c.steel,c.foam,c.glass].map((title,i)=><figure key={title}>
        <div aria-hidden className="bg-[#f5f5f5] aspect-[4/3] flex items-center justify-center">
          {i===0?<div className="w-2/3 h-2/3 flex border-[8px] border-[#626262] justify-evenly"><div className="w-2 bg-[#626262]"/><div className="w-2 bg-[#626262]"/></div>:i===1?<div className="w-2/3 h-2/3 rounded-sm border border-[#999] bg-[#d6d6d6]" style={{backgroundImage:"radial-gradient(circle,#aaa 1px,transparent 1px)",backgroundSize:"8px 8px"}}/>:<div className="w-2/3 h-2/3 flex justify-center items-center gap-3 -skew-y-6">{[0,1,2].map(n=><div key={n} className="w-1/4 h-full border-2 border-[#777] bg-white/70"/>)}</div>}
        </div><figcaption className="mt-4 text-xl font-medium">{title}</figcaption>
      </figure>)}
    </div><p className="mt-5 text-sm text-[#555]">{c.materialNote}</p>
  </section>;
}
