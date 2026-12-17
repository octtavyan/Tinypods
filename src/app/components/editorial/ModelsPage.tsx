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
import { ModelMosaic, type MosaicImage } from "./ModelMosaic";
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

function ModelRow({ m, index, ui }: { m: ModelEntry; index: number; ui: typeof UI }) {
  const { language } = useLanguage();
  const { openQuote } = useQuote();
  const name = getModelName(m, language);
  const images = useModelImages(m);
  const tp = useRo(profileFor(m.slug, getModelDescription(m, "en")) as any) as ReturnType<typeof profileFor>;
  const tagline = tp.tagline;
  const flip = index % 2 === 1;
  const specs = [[ui.floorArea, formatArea(m.size)], [ui.dimensions, m.dimensions], [ui.layout, tp.layout], [ui.capacity, tp.capacity]].filter(([, v]) => v);

  return (
    <Reveal>
      <article className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
        <div className={`lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
          {images.length > 0 ? (
            <ModelMosaic images={images} alt={`Tinypods ${name} modular tiny home${m.dimensions ? `, ${m.dimensions} footprint` : ""}`} tall={false} priority={index === 0} />
          ) : (
            <div className="h-[260px] sm:h-[360px] lg:h-[440px] rounded-[20px] sm:rounded-[28px] bg-[#e5e5e5] flex items-center justify-center text-[#666666] font-sans text-[15px]">{ui.photoSoon}</div>
          )}
        </div>
        <div className={`lg:col-span-5 ${flip ? "lg:order-1" : ""}`}>

          <h2 className={`${display} text-[36px] sm:text-[48px] font-semibold tracking-[-0.02em] leading-[1.05] text-[#171717]`}>{name}</h2>
          <p className={`${display} mt-3 text-[19px] text-[#171717]/70`}>{tagline}</p>
          {tp.uses.length > 0 && <p className={`${body} mt-5 text-[12px] uppercase tracking-[0.14em] text-[#666666]`}>{tp.uses.join("  ·  ")}</p>}
          <dl className="mt-7 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-[#171717]/12 pt-6">
            {specs.map(([k, v]) => (
              <div key={k as string}>
                <dt className={`${body} text-[11px] uppercase tracking-[0.12em] text-[#666666]`}>{k}</dt>
                <dd className={`${display} mt-1 text-[16px] font-medium text-[#171717]`}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Btn href={`/model/${m.slug}`}>{ui.explore} {name}</Btn>
            <TextLink onClick={() => openQuote(getModelName(m, "en"))}>{ui.requestQuote}</TextLink>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function ModelsPage() {
  const { enabledModels } = useModels();
  const { language, locale } = useLanguage();
  const buyer = buyerCopy[locale];
  const { openQuote } = useQuote();
  const T = useRo({
    page: MODELS_PAGE,
    ui: UI,
    best: Object.fromEntries(enabledModels.map((m) => [m.id, profileFor(m.slug, getModelDescription(m, "en")).bestFor])),
  });
  const { page, ui } = T;
  const profiles = Object.fromEntries(enabledModels.map((m) => [m.id, profileFor(m.slug, getModelDescription(m, "en"))]));
  const hasCapacity = enabledModels.some((m) => profiles[m.id].capacity);
  const rows: [string, (m: ModelEntry) => string | undefined][] = [
    [ui.floorArea, (m) => formatArea(m.size)],
    [ui.dimensions, (m) => m.dimensions],
    [ui.layout, (m) => profiles[m.id].layout],
    [ui.bestFor, (m) => T.best[m.id]],
    ...(hasCapacity ? [[ui.capacity, (m: ModelEntry) => profiles[m.id].capacity] as [string, (m: ModelEntry) => string | undefined]] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Header currentPage="models" />
      <main>
        <section className="bg-white pt-32 pb-12 sm:pb-16">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: ui.models }]} />
            <h1 className={`${display} text-[#171717] font-medium tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{page.title}</h1>
            <P className="mt-8 max-w-2xl">{page.intro}</P>
          </div>
        </section>

        <Section tone="light" label={ui.models}>
          <div className="space-y-20 sm:space-y-28">
            {enabledModels.map((m, i) => <ModelRow key={m.id} m={m} index={i} ui={ui} />)}
          </div>
        </Section>

        <Section tone="white" label={ui.compareRange}>
          <Reveal><H2>{ui.compareRange}</H2></Reveal>
          <p className={`${body} mt-4 text-[14px] text-[#666666]`}>{ui.footprintNote}</p>
          <p className={`${body} mt-1 text-[13px] text-[#666666] md:hidden`}>{ui.mobileScroll} →</p>
          <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label={ui.compareRange}>
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[#171717]/20">
                  <th className="py-4 pr-4" scope="col"><span className="sr-only">{ui.feature}</span></th>
                  {enabledModels.map((m) => <th key={m.id} scope="col" className={`${display} py-4 px-4 text-[20px] font-semibold text-[#171717]`}>{getModelName(m, language)}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-[#171717]/10">
                    <th scope="row" className={`${body} py-4 pr-4 text-[13px] uppercase tracking-[0.12em] text-[#666666] font-medium`}>{label}</th>
                    {enabledModels.map((m) => <td key={m.id} className={`${body} py-4 px-4 text-[15px] text-[#171717]`}>{get(m) || "—"}</td>)}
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

        <Section tone="light" label={buyer.headline}>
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

