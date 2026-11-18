import { Header } from "./Header";
import { Footer } from "./Footer";
import { FAQ_MASTER, UI } from "../content/copy";
import { useRo } from "../utils/autoTranslate";
import { useQuote } from "../contexts/QuoteContext";
import { Accordion, Btn, Eyebrow, H2, P, Reveal, Section, display } from "./editorial/ui";
import { Breadcrumbs } from "./editorial/Breadcrumbs";

/** FAQ rendered from the reviewed master content (visible Q&A, accessible accordions). */
export function FAQPage() {
  const T = useRo({ groups: FAQ_MASTER, ui: UI, h: { title: "Modular tiny home FAQs", intro: "Answers about model dimensions, construction, equipment, pricing, delivery and site preparation.", ctaTitle: "Still have a question?", ctaBody: "Tell us about your project and we will help you find the right model and configuration.", home: "Home", faq: "FAQ", contact: "Contact us" } });
  const { openQuote } = useQuote();
  const { groups, h, ui } = T;
  return (
    <div className="min-h-screen bg-[#F5F4EF]">
      <Header currentPage="faq" />
      <main>
        <section className="bg-[#202321] pt-36 pb-20 sm:pb-28">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[80px]">
            <Breadcrumbs light items={[{ label: h.home, href: "/" }, { label: h.faq }]} />
            <h1 className={`${display} text-white font-semibold tracking-[-0.025em] leading-[1.04] text-[40px] sm:text-[60px] lg:text-[72px] max-w-4xl`}>{h.title}</h1>
            <P light className="mt-8 max-w-2xl">{h.intro}</P>
          </div>
        </section>
        {groups.map((g, i) => (
          <Section key={g.group} tone={i % 2 ? "white" : "light"} label={g.group}>
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-16">
              <Reveal className="lg:col-span-4"><Eyebrow>{String(i + 1).padStart(2, "0")}</Eyebrow><H2 className="!text-[28px] sm:!text-[36px] lg:!text-[40px]">{g.group}</H2></Reveal>
              <Reveal className="lg:col-span-8" delay={80}><Accordion items={g.items} /></Reveal>
            </div>
          </Section>
        ))}
        <Section tone="dark" label={h.ctaTitle}>
          <Reveal className="max-w-3xl">
            <H2 light>{h.ctaTitle}</H2>
            <P light className="mt-5">{h.ctaBody}</P>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn variant="light" onClick={() => openQuote()}>{ui.requestQuote}</Btn>
              <Btn variant="ghost-light" href="/contact">{h.contact}</Btn>
            </div>
          </Reveal>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
