import { useRo } from "../../utils/autoTranslate";
import { HOME } from "../../content/copy";
import { useQuote } from "../../contexts/QuoteContext";
import { Btn, Eyebrow, H2, P, Reveal, Section, TextLink, display, body } from "./ui";

/** Editorial story sections for the homepage, rendered between the models and the existing CMS sections. */
export function HomeEditorial() {
  const { openQuote } = useQuote();
  const h = useRo(HOME);
  return (
    <div className="w-full">
      <Section tone="light" label="Introduction">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <Eyebrow>{h.intro.eyebrow}</Eyebrow>
            <H2>{h.intro.headline[0]}<br />{h.intro.headline[1]}</H2>
          </Reveal>
          <Reveal className="lg:col-span-6 space-y-5" delay={100}>
            {h.intro.body.map((t, i) => <P key={i}>{t}</P>)}
            <TextLink href="/construction">{h.intro.cta}</TextLink>
          </Reveal>
        </div>
      </Section>

      <Section tone="white" label="What is included">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Eyebrow>{h.included.eyebrow}</Eyebrow>
            <H2 className="!text-[30px] sm:!text-[38px] lg:!text-[46px]">{h.included.headline}</H2>
            <P className="mt-5">{h.included.body}</P>
            <div className="mt-6"><TextLink href="/models">{h.included.cta}</TextLink></div>
          </Reveal>
          <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
            {h.included.items.map((it, i) => (
              <Reveal key={it.title} delay={i * 80} className="border border-[#202321]/10 rounded-2xl p-6 bg-[#F5F4EF]">
                <h3 className={`${display} text-[19px] font-semibold text-[#202321]`}>{it.title}</h3>
                <p className={`${body} mt-2 text-[15px] leading-[1.65] text-[#4a4d48]`}>{it.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </Section>

      <Section tone="dark" label="Performance">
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

      <Section tone="white" label="Comfort">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Eyebrow>{h.comfort.eyebrow}</Eyebrow>
            <H2>{h.comfort.headline}</H2>
            <div className="mt-6 space-y-4">{h.comfort.body.map((t, i) => <P key={i}>{t}</P>)}</div>
          </Reveal>
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-x-10 gap-y-8">
            {h.comfort.blocks.map((b, i) => (
              <Reveal key={b.title} delay={i * 80} className="border-t border-[#202321]/15 pt-5">
                <h3 className={`${display} text-[20px] font-semibold text-[#202321]`}>{b.title}</h3>
                <P className="mt-2 !text-[15px]">{b.text}</P>
              </Reveal>
            ))}
          </div>
        </div>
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
      </Section>

      <Section tone="stone" label="Placement and customisation">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
          <Reveal>
            <Eyebrow>{h.placement.eyebrow}</Eyebrow>
            <H2 className="!text-[30px] sm:!text-[38px] lg:!text-[44px]">{h.placement.headline}</H2>
            <P className="mt-5">{h.placement.body}</P>
            <ul className="mt-5 space-y-2">{h.placement.topics.map((t) => <li key={t} className={`${body} text-[15px] text-[#202321] pl-4 border-l-2 border-[#B9784E]`}>{t}</li>)}</ul>
            <div className="mt-6"><TextLink onClick={() => openQuote()}>{h.placement.cta}</TextLink></div>
          </Reveal>
          <Reveal delay={100}>
            <Eyebrow>{h.custom.eyebrow}</Eyebrow>
            <H2 className="!text-[30px] sm:!text-[38px] lg:!text-[44px]">{h.custom.headline}</H2>
            <div className="mt-5 space-y-4">{h.custom.body.map((t, i) => <P key={i}>{t}</P>)}</div>
            <div className="mt-6"><TextLink onClick={() => openQuote()}>{h.custom.cta}</TextLink></div>
          </Reveal>
        </div>
      </Section>

      <Section tone="dark" label="Request a quote">
        <Reveal className="max-w-3xl">
          <H2 light>{h.final.headline}</H2>
          <P light className="mt-5">{h.final.body}</P>
          <div className="mt-8 flex flex-wrap gap-3">
            <Btn variant="light" onClick={() => openQuote()}>{h.final.primary}</Btn>
            <Btn variant="ghost-light" href="/contact">{h.final.secondary}</Btn>
          </div>
        </Reveal>
      </Section>
    </div>
  );
}
