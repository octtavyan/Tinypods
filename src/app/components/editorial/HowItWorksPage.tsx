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
    <div className="min-h-screen bg-[#F5F4EF]">
      <Header currentPage="how-it-works" />
      <main>
        <section className="bg-[#202321] pt-36 pb-20 sm:pb-28">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
            <Breadcrumbs light items={[{ label: "Home", href: "/" }, { label: ui.howItWorks }]} />
            <h1 className={`${display} text-white font-semibold tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{h.headline}</h1>
            <P light className="mt-8 max-w-2xl">{h.intro}</P>
          </div>
        </section>
        <Section tone="light" label="Process">
          <ol className="divide-y divide-[#202321]/12 border-y border-[#202321]/12">
            {h.steps.map((s, i) => (
              <Reveal key={s.title}>
                <li className="grid md:grid-cols-12 gap-4 md:gap-10 py-8 sm:py-10">
                  <span className={`${display} md:col-span-1 text-[#B9784E] text-[15px] font-medium pt-2`}>{String(i + 1).padStart(2, "0")}</span>
                  <h2 className={`${display} md:col-span-4 text-[24px] sm:text-[30px] font-semibold tracking-[-0.01em] text-[#202321]`}>{s.title}</h2>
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
              <ul className="mt-6 space-y-3">{buyer.quoteItems.map((n) => <li key={n} className="font-['Inter',sans-serif] text-[16px] text-[#202321] pl-4 border-l-2 border-[#B9784E]">{n}</li>)}</ul>
            </Reveal>
            <Reveal delay={100}>
              <H2 className="!text-[28px] sm:!text-[36px] lg:!text-[44px]">{h.notIncludedTitle}</H2>
              <P className="mt-6">{h.notIncludedBody}</P>
              <div className="mt-6 flex gap-5"><a href="/faq" className="font-['Inter',sans-serif] text-[15px] font-medium underline underline-offset-4">FAQ</a><a href="/contact" className="font-['Inter',sans-serif] text-[15px] font-medium underline underline-offset-4">{buyer.quoteCta}</a></div>
            </Reveal>
          </div>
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
