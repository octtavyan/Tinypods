import { ConstructionDrawing } from "./ConstructionDrawing";
import { MEDIA } from "../../content/media";
import { useLanguage } from "../../contexts/LanguageContext";
import { useRo } from "../../utils/autoTranslate";
import { UI } from "../../content/copy";
import { Header } from "../Header";
import { Footer } from "../Footer";
import { CONSTRUCTION } from "../../content/copy";
import { useQuote } from "../../contexts/QuoteContext";
import { Breadcrumbs } from "./Breadcrumbs";
import { Btn, Eyebrow, H2, P, Reveal, Section, display, body } from "./ui";

export function ConstructionPage() {
  const { openQuote } = useQuote();
  const { locale } = useLanguage();
  const drawingNote = ({en:"Conceptual illustrations, not engineering drawings.",ro:"Ilustrații conceptuale, nu desene tehnice de execuție.",sk:"Koncepčné ilustrácie, nie realizačné výkresy.",cs:"Koncepční ilustrace, nikoli prováděcí výkresy.",pl:"Ilustracje poglądowe, nie rysunki wykonawcze."})[locale];
  const T = useRo({ c: CONSTRUCTION, ui: UI });
  const c = T.c;
  const ui = T.ui;
  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Header currentPage="construction" />
      <main>
        <section className="bg-white pt-24 sm:pt-32 pb-6 sm:pb-16">
          <div className="site-grid">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: ui.constructionLink }]} />
            <h1 className={`${display} text-[#171717] font-medium tracking-[-0.025em] leading-[1.04] text-[34px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{c.headline}</h1>
            <div className="mt-4 sm:mt-8 max-w-2xl space-y-3">{c.intro.map((t, i) => <P key={i}>{t}</P>)}</div>
            <nav aria-label={ui.sectionsNav} className="mt-5 sm:mt-12 flex flex-wrap gap-2">
              {c.sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className={`${body} px-4 py-2 rounded-full border border-black/25 text-[#171717]/80 text-[14px] hover:bg-black/5 hover:text-[#171717] transition-colors`}>{s.label}</a>
              ))}
            </nav>
          </div>
        </section>
        <div className="site-grid"><img src={MEDIA.about.before} alt="" className="w-full aspect-[16/7] md:aspect-[21/8] object-cover" loading="eager" decoding="async" /></div>


        {c.sections.map((s, i) => (
          <Section key={s.id} id={s.id} tone={i % 2 ? "white" : "light"} label={s.label}>
            <div className="grid lg:grid-cols-12 gap-5 lg:gap-16">
              <Reveal className="lg:col-span-5">
                <Eyebrow>{s.label}</Eyebrow>
                <H2>{s.headline}</H2>
                <ConstructionDrawing kind={s.id}/>
              </Reveal>
              <Reveal className="lg:col-span-7 space-y-3 sm:space-y-5" delay={100}>
                {s.body.map((t, k) => <P key={k}>{t}</P>)}
                {s.specs.length > 0 && (
                  <dl className="border-t border-[#171717]/15 mt-8">
                    {s.specs.map(([k, v]) => (
                      <div key={k} className="grid sm:grid-cols-2 gap-1 sm:gap-6 py-4 border-b border-[#171717]/10">
                        <dt className={`${body} text-[13px] uppercase tracking-[0.12em] text-[#666666]`}>{k}</dt>
                        <dd className={`${display} text-[17px] font-medium text-[#171717]`}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {s.note && <p className={`${body} text-[14px] text-[#666666]`}>{s.note}</p>}
              </Reveal>
            </div>
          </Section>
        ))}

        <p className="site-grid pb-6 text-[13px] text-[#666]">{drawingNote}</p>
        <Section tone="dark" label="Transparency">
          <Reveal className="max-w-3xl">
            <H2 light>{c.transparency.headline}</H2>
            <P light className="mt-5">{c.transparency.body}</P>
            <div className="mt-8"><Btn variant="light" onClick={() => openQuote()}>{c.transparency.cta}</Btn></div>
          </Reveal>
        </Section>
      </main>
      <Footer />
    </div>
  );
}


