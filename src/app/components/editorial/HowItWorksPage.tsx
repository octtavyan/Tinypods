import { MEDIA } from "../../content/media";
import buyerCopy from "../../content/buyer-copy.json";
import {useLanguage} from "../../contexts/LanguageContext";
import { useRo } from "../../utils/autoTranslate";
import { UI } from "../../content/copy";
import { Header } from "../Header";
import { Footer } from "../Footer";
import { HOW_IT_WORKS } from "../../content/copy";
import { useQuote } from "../../contexts/QuoteContext";
import { Breadcrumbs } from "./Breadcrumbs";
import { Btn, Eyebrow, H2, P, Reveal, Section, display } from "./ui";

export function HowItWorksPage() {
  const { openQuote } = useQuote();
  const { locale } = useLanguage();
  const buyer = buyerCopy[locale];
  const T = useRo({ h: HOW_IT_WORKS, ui: UI });
  const h = T.h;
  const ui = T.ui;
  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Header currentPage="how-it-works" />
      <main>
        <section className="bg-white pt-32 pb-12 sm:pb-16">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: ui.howItWorks }]} />
            <h1 className={`${display} text-[#171717] font-medium tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{h.headline}</h1>
            <P className="mt-8 max-w-2xl">{h.intro}</P>
          </div>
        </section>
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-16"><img src={MEDIA.about.story} alt="" className="w-full aspect-[16/7] md:aspect-[21/8] object-cover" loading="eager" decoding="async" /></div>
        <Section tone="light" label="Process">
          <ol className="divide-y divide-[#171717]/12 border-y border-[#171717]/12">
            {h.steps.map((s, i) => (
              <Reveal key={s.title}>
                <li className="grid md:grid-cols-12 gap-4 md:gap-10 py-8 sm:py-10">
                  <span className={`${display} md:col-span-1 text-[#555555] text-[15px] font-medium pt-2`}>{String(i + 1).padStart(2, "0")}</span>
                  <h2 className={`${display} md:col-span-4 text-[24px] sm:text-[30px] font-semibold tracking-[-0.01em] text-[#171717]`}>{s.title}</h2>
                  <P className="md:col-span-7">{s.text}</P>
                </li>
              </Reveal>
            ))}
          </ol>
        </Section>
        <Section tone="white" label={buyer.quoteTitle}>
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-20">
            <Reveal>
              <H2 className="!text-[28px] sm:!text-[36px] lg:!text-[44px]">{buyer.quoteTitle}</H2>
              <P className="mt-4 !text-[15px]">{buyer.quoteBody}</P>
              <ul className="mt-6 space-y-3">{buyer.quoteItems.map((n) => <li key={n} className="font-sans text-[16px] text-[#171717] pl-4 border-l-2 border-[#555555]">{n}</li>)}</ul>
            </Reveal>
            <Reveal delay={100}>
              <H2 className="!text-[28px] sm:!text-[36px] lg:!text-[44px]">{h.notIncludedTitle}</H2>
              <P className="mt-6">{h.notIncludedBody}</P>
              <div className="mt-6 flex gap-5"><a href="/faq" className="font-sans text-[15px] font-medium underline underline-offset-4">FAQ</a><a href="/contact" className="font-sans text-[15px] font-medium underline underline-offset-4">{buyer.quoteCta}</a></div>
            </Reveal>
          </div>
        </Section>
        <Section tone="light" label={buyer.deliveryTitle}>
          <div className="grid md:grid-cols-2 gap-10"><div><H2 className="!text-[30px]">{buyer.deliveryTitle}</H2><P className="mt-4">{buyer.deliveryText}</P></div><div><H2 className="!text-[30px]">{buyer.visitTitle}</H2><P className="mt-4">{buyer.visitText}</P><div className="mt-5"><Btn href="/contact">{buyer.visitCta}</Btn></div></div></div>
        </Section>
        <Section tone="dark" label="Start">
          <Reveal className="max-w-3xl">
            <H2 light>{h.cta}</H2>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn variant="light" onClick={() => openQuote()}>{ui.requestQuote}</Btn>
              <Btn variant="ghost-light" href="/models">{ui.exploreModels}</Btn>
            </div>
          </Reveal>
        </Section>
      </main>
      <Footer />
    </div>
  );
}

