import { Header } from "../Header";
import { Footer } from "../Footer";
import { useModels, getModelName, getModelDescription } from "../../contexts/ModelsContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useQuote } from "../../contexts/QuoteContext";
import { MODELS_PAGE } from "../../content/copy";
import { profileFor } from "./ModelEditorial";
import { Btn, Eyebrow, H2, P, Reveal, Section, TextLink, formatArea, display, body } from "./ui";

export function ModelsPage() {
  const { enabledModels } = useModels();
  const { language } = useLanguage();
  const { openQuote } = useQuote();
  const rows = [
    ["Floor area", (m: any) => formatArea(m.size)],
    ["Dimensions", (m: any) => m.dimensions],
    ["Best for", (m: any) => profileFor(m.slug, m.descriptionEn).bestFor],
    ["Capacity", (m: any) => profileFor(m.slug).capacity ?? "Confirmed in quotation"],
  ] as const;

  return (
    <div className="min-h-screen bg-[#F5F4EF]">
      <Header currentPage="models" />
      <main>
        <section className="bg-[#202321] pt-36 pb-20 sm:pb-28">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
            <Eyebrow light>Models</Eyebrow>
            <h1 className={`${display} text-white font-semibold tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{MODELS_PAGE.title}</h1>
            <P light className="mt-8 max-w-2xl">{MODELS_PAGE.intro}</P>
          </div>
        </section>

        <Section tone="light" label="Models">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {enabledModels.map((m, i) => {
              const name = getModelName(m, language);
              const p = profileFor(m.slug, getModelDescription(m, "en"));
              return (
                <Reveal key={m.id} delay={i * 80}>
                  <article className="group h-full flex flex-col bg-white border border-[#202321]/10 overflow-hidden">
                    <a href={`/model/${m.slug}`} className="block aspect-[4/3] bg-[#D8D4CA] overflow-hidden" aria-label={name}
                      onClick={(e) => { e.preventDefault(); window.history.pushState({}, "", `/model/${m.slug}`); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0); }}>
                      {m.cardImageUrl && <img src={m.cardImageUrl} alt={`${name} modular space`} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />}
                    </a>
                    <div className="p-7 flex flex-col flex-1">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className={`${display} text-[28px] font-semibold text-[#202321]`}>{name}</h2>
                        <span className={`${display} text-[16px] text-[#B9784E] font-medium`}>{formatArea(m.size)}</span>
                      </div>
                      <p className={`${body} mt-2 text-[15px] text-[#4a4d48]`}>{p.tagline}</p>
                      {p.uses.length > 0 && <p className={`${body} mt-4 text-[13px] uppercase tracking-[0.12em] text-[#73766F]`}>{p.uses.join(" · ")}</p>}
                      <div className="mt-auto pt-6 flex items-center justify-between">
                        <TextLink href={`/model/${m.slug}`}>Explore {name}</TextLink>
                        <button type="button" onClick={() => openQuote(getModelName(m, "en"))} className={`${body} text-[14px] text-[#73766F] hover:text-[#202321] underline underline-offset-4`}>Quote</button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </Section>

        <Section tone="white" label="Compare models">
          <Reveal><H2>Compare the range</H2></Reveal>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[#202321]/20">
                  <th className="py-4 pr-4" scope="col"><span className="sr-only">Feature</span></th>
                  {enabledModels.map((m) => <th key={m.id} scope="col" className={`${display} py-4 px-4 text-[20px] font-semibold text-[#202321]`}>{getModelName(m, language)}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-[#202321]/10">
                    <th scope="row" className={`${body} py-4 pr-4 text-[13px] uppercase tracking-[0.12em] text-[#73766F] font-medium`}>{label}</th>
                    {enabledModels.map((m) => <td key={m.id} className={`${body} py-4 px-4 text-[15px] text-[#202321]`}>{get(m) || "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section tone="dark" label="Advice">
          <Reveal className="max-w-3xl">
            <H2 light>{MODELS_PAGE.helpTitle}</H2>
            <P light className="mt-5">{MODELS_PAGE.helpBody}</P>
            <div className="mt-8"><Btn variant="light" onClick={() => openQuote()}>{MODELS_PAGE.helpCta}</Btn></div>
          </Reveal>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
