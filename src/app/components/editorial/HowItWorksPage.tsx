import { MessageCircle, House, SlidersHorizontal, FileCheck, MapPin, Hammer, Truck, KeyRound } from "lucide-react";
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
        <section className="bg-white pt-24 sm:pt-32 pb-6 sm:pb-16">
          <div className="site-grid">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: ui.howItWorks }]} />
            <h1 className={`${display} text-[#171717] font-medium tracking-[-0.025em] leading-[1.04] text-[34px] sm:text-[60px] lg:text-[80px] max-w-4xl`}>{h.headline}</h1>
            <P className="mt-4 sm:mt-8 max-w-2xl">{h.intro}</P>
          </div>
        </section>
        <div className="site-grid"><img src={MEDIA.about.story} alt="" className="w-full aspect-[16/7] md:aspect-[21/8] object-cover" loading="eager" decoding="async" /></div>
        <Section tone="light" label="Process">
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-black/10 border border-black/10">
            {h.steps.map((s, i) => {
              const Icon = [MessageCircle, House, SlidersHorizontal, FileCheck, MapPin, Hammer, Truck, KeyRound][i];
              return <li key={s.title} className="bg-white p-5 sm:p-7 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <Icon aria-hidden="true" strokeWidth={1.35} className="w-10 h-10 sm:w-12 sm:h-12 text-[#171717]"/>
                  <span className="font-sans text-sm font-medium text-[#686868]">{String(i+1).padStart(2,"0")}</span>
                </div>
                <h2 className={`${display} text-[21px] sm:text-[25px] font-medium tracking-tight text-[#171717]`}>{s.title}</h2>
                <P className="!text-[15px]">{s.text}</P>
              </li>;
            })}
          </ol>
        </Section>
        <Section tone="white" label={buyer.quoteTitle}>
          <div className="grid lg:grid-cols-2 gap-6 lg:gap-20">
            <Reveal>
              <H2 className="!text-[28px] sm:!text-[36px] lg:!text-[44px]">{buyer.quoteTitle}</H2>
              <P className="mt-4 !text-[15px]">{buyer.quoteBody}</P>
              <ul className="mt-6 space-y-3">{buyer.quoteItems.map((n) => <li key={n} className="font-sans text-[16px] text-[#171717] pl-4 border-l-2 border-[#555555]">{n}</li>)}</ul>
            </Reveal>
            <Reveal delay={100}>
              <H2 className="!text-[28px] sm:!text-[36px] lg:!text-[44px]">{h.notIncludedTitle}</H2>
              <P className="mt-6">{h.notIncludedBody}</P>
              <div className="mt-6 flex gap-5"><a href={`/faq?lang=${locale}`} className="font-sans text-[15px] font-medium underline underline-offset-4">FAQ</a><a href={`/contact?lang=${locale}`} className="font-sans text-[15px] font-medium underline underline-offset-4">{buyer.quoteCta}</a></div>
            </Reveal>
          </div>
        </Section>
        <Section tone="light" label={buyer.deliveryTitle}>
          <div className="grid md:grid-cols-2 gap-6"><div><Truck aria-hidden="true" strokeWidth={1.4} className="w-10 h-10 mb-4"/><H2 className="!text-[30px]">{buyer.deliveryTitle}</H2><P className="mt-4">{buyer.deliveryText}</P></div><div><MapPin aria-hidden="true" strokeWidth={1.4} className="w-10 h-10 mb-4"/><H2 className="!text-[30px]">{buyer.visitTitle}</H2><P className="mt-4">{buyer.visitText}</P><div className="mt-5"><Btn href="/contact">{buyer.visitCta}</Btn></div></div></div>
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


