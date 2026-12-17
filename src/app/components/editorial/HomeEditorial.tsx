import buyerCopy from "../../content/buyer-copy.json";
import { useLanguage } from "../../contexts/LanguageContext";
import { HOME } from "../../content/copy";
import { useRo } from "../../utils/autoTranslate";
import { useQuote } from "../../contexts/QuoteContext";
import { Btn, Eyebrow, H2, P, Reveal, Section, TextLink, display, body } from "./ui";

/** Homepage story sections (exact approved copy lives in content/copy.ts). Order: intro, configuration, construction, process, final CTA. */
export function HomeEditorial() {
  const { openQuote } = useQuote();
  const h = useRo(HOME);
  const { locale } = useLanguage();
  const buyer = buyerCopy[locale];
  return (
    <div className="w-full">
      <Section tone="light" label="Introduction">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <Eyebrow>{h.intro.eyebrow}</Eyebrow>
            <H2>{h.intro.headline[0]} {h.intro.headline[1]}</H2>
          </Reveal>
          <Reveal className="lg:col-span-6 space-y-5" delay={100}>
            {h.intro.body.map((t, i) => <P key={i}>{t}</P>)}
          </Reveal>
        </div>
      </Section>

      <Section tone="white" label="Configuration">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Eyebrow>{buyer.eyebrow}</Eyebrow>
            <H2 className="!text-[30px] sm:!text-[38px] lg:!text-[46px]">{buyer.headline}</H2>
            <P className="mt-5">{buyer.intro}</P>
            <div className="mt-6"><TextLink href="/models">{buyer.compare}</TextLink></div>
          </Reveal>
          <div className="lg:col-span-7 grid gap-4">
            {buyer.cards.map(([title,text], i) => (
              <Reveal key={title} delay={i * 80} className="border border-[#202321]/10 rounded-2xl p-6 bg-[#F5F4EF]">
                <h3 className={`${display} text-[19px] font-semibold text-[#202321]`}>{title}</h3>
                <p className={`${body} mt-2 text-[15px] leading-[1.65] text-[#4a4d48]`}>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </Section>

      <Section tone="dark" label="Construction">
        <Reveal className="max-w-3xl">
          <Eyebrow light>{h.difference.eyebrow}</Eyebrow>
          <H2 light>{h.difference.headline}</H2>
          <P light className="mt-6">{h.difference.intro}</P>
        </Reveal>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/15 border border-white/15">
          {h.difference.features.map((f, i) => (
            <Reveal key={f.title} delay={i * 80} className="bg-[#202321] p-7 lg:p-8">
              <h3 className={`${display} text-[20px] font-semibold text-white`}>{f.title}</h3>
              <p className={`${body} mt-3 text-[15px] leading-[1.65] text-white/65`}>{f.text}</p>
            </Reveal>
          ))}
        </div>
        <div className="mt-10"><TextLink light href="/construction">{h.difference.cta}</TextLink></div>
      </Section>

      <Section tone="light" label="Process">
        <Reveal className="max-w-3xl">
          <Eyebrow>{h.how.eyebrow}</Eyebrow>
          <H2>{h.how.headline}</H2>
        </Reveal>
        <ol className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12">
          {h.how.steps.map((s, i) => (
            <Reveal key={s.title} delay={(i % 3) * 80}>
              <li>
                <span className={`${display} text-[#B9784E] text-[14px] font-medium`}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className={`${display} mt-2 text-[22px] font-semibold text-[#202321]`}>{s.title}</h3>
                <P className="mt-2 !text-[15px]">{s.text}</P>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="mt-12"><TextLink href="/how-it-works">{h.how.cta}</TextLink></div>
        <div className="mt-12 grid md:grid-cols-2 gap-4">
          <Reveal className="rounded-2xl border border-[#202321]/10 bg-white p-6 sm:p-8">
            <h3 className={`${display} text-[22px] font-semibold text-[#202321]`}>{buyer.deliveryTitle}</h3>
            <P className="mt-3 !text-[15px]">{buyer.deliveryText}</P>
            <div className="mt-5"><TextLink href="/how-it-works">{buyer.deliveryCta}</TextLink></div>
          </Reveal>
          <Reveal className="rounded-2xl border border-[#202321]/10 bg-white p-6 sm:p-8" delay={80}>
            <h3 className={`${display} text-[22px] font-semibold text-[#202321]`}>{buyer.visitTitle}</h3>
            <P className="mt-3 !text-[15px]">{buyer.visitText}</P>
            <div className="mt-5"><TextLink href="/contact">{buyer.visitCta}</TextLink></div>
          </Reveal>
        </div>
      </Section>

      <Section tone="dark" label="Request a quote">
        <Reveal className="max-w-3xl">
          <H2 light>{h.final.headline}</H2>
          <P light className="mt-5">{h.final.body}</P>
          <div className="mt-8">
            <Btn variant="light" onClick={() => openQuote()}>{h.final.primary}</Btn>
          </div>
        </Reveal>
      </Section>
    </div>
  );
}
