import { LayoutGrid, Rows3 } from "lucide-react";
import { Footprint, useArchitectureCopy } from "./ModelArchitecture";
import buyerCopy from "../../content/buyer-copy.json";
import { useEffect, useState } from "react";
import { Header } from "../Header";
import { Footer } from "../Footer";
import { useModels, getModelName, getModelDescription, type ModelEntry } from "../../contexts/ModelsContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useQuote } from "../../contexts/QuoteContext";
import { getSection, getLocalizedContent } from "../../utils/cms-data";
import { MODELS_PAGE, UI } from "../../content/copy";
import { useRo } from "../../utils/autoTranslate";
import { profileFor } from "./ModelEditorial";
import type { MosaicImage } from "./ModelMosaic";
import { PRICES } from "../../content/catalog";
import visualCopy from "../../content/visual-copy.json";
import { goTo } from "./ui";
import { Breadcrumbs } from "./Breadcrumbs";
import { Btn, Eyebrow, H2, P, Reveal, Section, TextLink, formatArea, display, body } from "./ui";

/** Gallery photos come from each model's CMS "Model Details" section; the card image is the fallback. */
function useModelImages(m: ModelEntry): MosaicImage[] {
  const [imgs, setImgs] = useState<MosaicImage[]>([]);
  useEffect(() => {
    let live = true;
    getSection(m.id, "Model Details")
      .then((s: any) => {
        if (!live || !s) return;
        const c: any = getLocalizedContent(s, "en");
        if (Array.isArray(c?.galleryImages)) setImgs(c.galleryImages);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [m.id]);
  if (imgs.length) return imgs;
  return m.cardImageUrl ? [{ id: "card", url: m.cardImageUrl, filename: "", type: "image" }] : [];
}

function ModelRow({ m, index, ui, compact }: { m: ModelEntry; index: number; ui: typeof UI; compact: boolean }) {
  const { language, locale } = useLanguage();
  const { openQuote } = useQuote();
  const name = getModelName(m, language);
  const architecture = useArchitectureCopy();
  const images = useModelImages(m);
  const tp = useRo(profileFor(m.slug, getModelDescription(m, "en")) as any) as ReturnType<typeof profileFor>;
  const image = m.cardImageUrl?.trim() || images[0]?.url;
  const price = PRICES[m.id];
  const path = "/model/" + m.slug;
  return (
    <article data-model-slug={m.slug} className={compact ? "min-w-0 flex flex-col gap-5 border-b border-black/15 pb-6" : "min-w-0 grid lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] items-center gap-5 lg:gap-20 border-b border-black/10 pb-8 lg:pb-16"}>
      <a href={path+"?lang="+locale} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();goTo(path);}} className="group block overflow-hidden bg-[#f5f5f5] focus-visible:outline-2 focus-visible:outline-offset-2" aria-label={ui.explore+" "+name}>
        {image ? <img src={image} alt={name} loading={index===0?"eager":"lazy"} decoding="async" className="w-full aspect-[16/10] object-contain"/> : <div className="aspect-[16/10] flex items-center justify-center text-[#666666]">{ui.photoSoon}</div>}
      </a>
      <div className="flex flex-col min-w-0 flex-1">
        <h2 className={`${display} ${compact ? "text-[28px] sm:text-[32px]" : "text-[36px] sm:text-[56px] lg:text-[68px]"} font-medium tracking-[-0.045em] leading-tight text-[#171717]`}>{name}</h2>
        <p className="mt-2 text-[17px] font-medium">{formatArea(m.size)} · {m.dimensions}</p>
        <p className="mt-4 text-[16px] leading-relaxed text-[#555555] max-w-md">{tp.tagline}</p>
        {!compact && <p className="mt-4 text-[14px] text-[#666666]">{tp.layout}</p>}
        {m.slug === "nova" && <p className="mt-3 text-sm text-[#555]">{architecture.concept}</p>}
        {price?.approved && price.amount && <div className={compact ? "mt-auto pt-5" : "mt-8 pt-6 border-t border-black/15"}><p className="text-[13px] text-[#666666]">{visualCopy[locale].price}</p><p className="mt-1 text-[30px] font-medium tracking-tight tabular-nums">{price.amount}</p></div>}
        <div className="mt-5 flex flex-wrap items-center gap-4 lg:gap-6">
          <Btn href={path}>{ui.explore} {name}</Btn>
        </div>
      </div>
    </article>
  );
}

export function ModelsPage() {
  const { enabledModels } = useModels();
  const { language, locale } = useLanguage();
  const buyer = buyerCopy[locale];
  const [view,setView] = useState<"cards"|"list">("cards");
  const layoutLabels = {en:["Card view","List view"],ro:["Vizualizare carduri","Vizualizare listă"],sk:["Karty","Zoznam"],cs:["Karty","Seznam"],pl:["Karty","Lista"]}[locale];
  const architecture = useArchitectureCopy();
  const { openQuote } = useQuote();
  const T = useRo({
    page: MODELS_PAGE,
    ui: UI,
    best: Object.fromEntries(enabledModels.map((m) => [m.id, profileFor(m.slug, getModelDescription(m, "en")).bestFor])),
  });
  const { page, ui } = T;
  const profiles = Object.fromEntries(enabledModels.map((m) => [m.id, profileFor(m.slug, getModelDescription(m, "en"))]));
  const localizedProfiles = useRo(Object.fromEntries(enabledModels.map(m=>[m.id,{layout:profiles[m.id].layout,capacity:profiles[m.id].capacity || ""}])));
  const hasCapacity = enabledModels.some((m) => profiles[m.id].capacity);
  const rows: [string, (m: ModelEntry) => string | undefined][] = [
    [ui.floorArea, (m) => formatArea(m.size)],
    [ui.dimensions, (m) => m.dimensions],
    [ui.layout, (m) => localizedProfiles[m.id].layout],
    [ui.bestFor, (m) => T.best[m.id]],
    [visualCopy[locale].price, (m) => PRICES[m.id]?.approved ? PRICES[m.id].amount : undefined],
    ...(hasCapacity ? [[ui.capacity, (m: ModelEntry) => localizedProfiles[m.id].capacity] as [string, (m: ModelEntry) => string | undefined]] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Header currentPage="models" />
      <main>
        <section className="bg-white pt-24 sm:pt-32 pb-8 sm:pb-20">
          <div className="site-grid">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: ui.models }]} />
            <h1 className={`${display} text-[#171717] font-medium tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{page.title}</h1>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6"><P className="max-w-2xl">{page.intro}</P><a className="underline underline-offset-4 font-medium shrink-0" href="#compare-models">{ui.compareRange} ↓</a></div>
          </div>
        </section>

        <section className="bg-white pb-10 sm:pb-20 lg:pb-36" aria-label={ui.models}>
          <div className="site-grid flex justify-end pb-5">
            <div className="inline-flex border border-black/20 rounded-sm p-1 gap-1">
              {(["cards","list"] as const).map((v,i)=>{const Icon=i===0?LayoutGrid:Rows3;return <button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)} className={`inline-flex items-center gap-2 min-h-11 px-3 text-sm font-medium rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${view===v?"bg-[#171717] text-white":"text-[#171717] hover:bg-[#f5f5f5]"}`}><Icon className="w-4 h-4" aria-hidden="true"/>{layoutLabels[i]}</button>})}
            </div>
          </div>
          <div className={`site-grid grid ${view==="cards"?"grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-10":"grid-cols-1 gap-y-10 lg:gap-y-16"}`}>
            {enabledModels.map((m, i) => <ModelRow key={m.id} m={m} index={i} ui={ui} compact={view==="cards"} />)}
          </div>
        </section>

        <Section tone="light" id="compare-models" label={ui.compareRange}>
          <Reveal><H2>{ui.compareRange}</H2></Reveal>
          <p className={`${body} mt-4 text-[14px] text-[#666666]`}>{ui.footprintNote}</p>
          <div className="mt-10 max-w-3xl bg-white p-6 sm:p-10"><h3 className="font-medium text-xl mb-6">{architecture.compare}</h3><div className="grid gap-6">{enabledModels.map(m=><Footprint key={m.id} slug={m.slug} name={getModelName(m,language)} dimensions={m.dimensions} compact/>)}</div><p className="text-sm mt-4 text-[#555]">{architecture.note}</p></div>
          <p className={`${body} mt-1 text-[13px] text-[#666666] md:hidden`}>{ui.mobileScroll} →</p>
          <div className="mt-12 overflow-x-auto" tabIndex={0} role="region" aria-label={ui.compareRange}>
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[#171717]/20">
                  <th className="py-6 pr-4" scope="col"><span className="sr-only">{ui.feature}</span></th>
                  {enabledModels.map((m) => <th key={m.id} scope="col" className={`${display} py-6 px-4 text-[20px] font-semibold text-[#171717]`}>{getModelName(m, language)}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-[#171717]/10">
                    <th scope="row" className={`${body} py-6 pr-4 text-[13px] uppercase tracking-[0.12em] text-[#666666] font-medium`}>{label}</th>
                    {enabledModels.map((m) => <td key={m.id} className={`${body} py-6 px-4 text-[15px] text-[#171717]`}>{get(m) || "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <p className={`${body} text-[16px] text-[#171717]`}>{page.tableCta}</p>
            <Btn onClick={() => openQuote()}>{ui.requestQuote}</Btn>
          </div>
        </Section>

        <Section tone="white" label={buyer.headline}>
          <H2>{buyer.headline}</H2>
          <P className="mt-4 max-w-2xl">{buyer.intro}</P>
          <div className="mt-8 grid md:grid-cols-3 gap-8">{buyer.cards.map(([title,text])=><article key={title} className="border-t border-black/15 pt-5"><h3 className="text-xl font-medium">{title}</h3><P className="mt-2">{text}</P></article>)}</div>
        </Section>
        <Section tone="dark" label="Advice">
          <Reveal className="max-w-3xl">
            <H2 light>{page.helpTitle}</H2>
            <P light className="mt-5">{page.helpBody}</P>
            <div className="mt-8"><Btn variant="light" onClick={() => openQuote()}>{ui.help}</Btn></div>
          </Reveal>
        </Section>
      </main>
      <Footer />
    </div>
  );
}



