import { Check } from "lucide-react";
import { MODEL_PROFILES, SHARED_TECHNICAL, genericProfile, fill } from "../../content/copy";
import { useQuote } from "../../contexts/QuoteContext";
import { useRo, deepMap } from "../../utils/autoTranslate";
import { UI } from "../../content/copy";
import { Accordion, Btn, Eyebrow, H2, P, Reveal, Section, formatArea, display, body } from "./ui";

interface Props { slug: string; name: string; size?: string; dimensions?: string; description?: string }

export function profileFor(slug: string, description = "") {
  return MODEL_PROFILES[slug] ?? genericProfile(description);
}

/** Editorial content sections shown on every model page (copy lives in content/copy.ts). */
export function ModelEditorial({ slug, name, size, dimensions, description }: Props) {
  const { openQuote } = useQuote();
  const area = formatArea(size);
  // Translate the tokenised profile first, then fill {name}/{area}/{dims}.
  const T = useRo({ p: profileFor(slug, description), shared: SHARED_TECHNICAL, ui: UI });
  const p = deepMap(T.p, (t) => fill(t, { name, area, dims: dimensions }));
  const ui = T.ui;
  const f = (t: string) => t;

  return (
    <div className="w-full">
      <Section tone="light" label="Overview">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Eyebrow>{name}</Eyebrow>
            <H2>{f(p.overviewHeadline)}</H2>
            <p className={`${display} mt-6 text-[20px] text-[#202321]/70`}>{f(p.tagline)}</p>
          </Reveal>
          <Reveal className="lg:col-span-7 space-y-5" delay={100}>
            {p.heroDescription.map((t, i) => <P key={`h${i}`}>{f(t)}</P>)}
            {p.overview.map((t, i) => <P key={i}>{f(t)}</P>)}
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-[#202321]/12">
              {[[ui.floorArea, area], [ui.dimensions, dimensions], [ui.layout, p.layout], [ui.intendedUse, p.intendedUse], [ui.capacity, p.capacity]]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className={`${body} text-[12px] uppercase tracking-[0.14em] text-[#73766F]`}>{k}</dt>
                    <dd className={`${display} mt-1 text-[17px] font-medium text-[#202321]`}>{v}</dd>
                  </div>
                ))}
            </dl>
            <p className={`${body} text-[13px] text-[#73766F]`}>{ui.footprintNote}</p>
          </Reveal>
        </div>
      </Section>

      {p.bestUses.length > 0 && (
        <Section tone="white" label="Best uses">
          <Reveal><Eyebrow>{ui.waysToUse}</Eyebrow></Reveal>
          <div className="grid md:grid-cols-3 gap-px bg-[#202321]/10 border border-[#202321]/10">
            {p.bestUses.map((u, i) => (
              <Reveal key={u.title} delay={i * 80} className="bg-white p-8 lg:p-10">
                <span className={`${display} text-[13px] text-[#B9784E]`}>0{i + 1}</span>
                <h3 className={`${display} mt-4 text-[24px] font-semibold text-[#202321]`}>{u.title}</h3>
                <P className="mt-3">{f(u.text)}</P>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      <Section tone="light" label="Space planning">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-20">
          <Reveal>
            <Eyebrow>{ui.spacePlanning}</Eyebrow>
            <H2>{f(p.spaceHeadline)}</H2>
          </Reveal>
          <Reveal delay={100} className="space-y-5">
            {p.spacePlanning.map((t, i) => <P key={i}>{f(t)}</P>)}
            <P>{f(p.comfort)}</P>
          </Reveal>
        </div>
      </Section>

      <Section tone="dark" label="Construction">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Eyebrow light>{ui.constructionComfort}</Eyebrow>
            <H2 light>{f(p.constructionHeadline)}</H2>
            {p.construction.map((t, i) => <P key={i} light className="mt-6">{f(t)}</P>)}
          </Reveal>
          <Reveal className="lg:col-span-7" delay={100}>
            <ul className="divide-y divide-white/15 border-y border-white/15">
              {T.shared.map((t) => (
                <li key={t} className={`${body} flex gap-4 py-4 text-[15px] text-white/80`}>
                  <Check className="w-5 h-5 shrink-0 text-[#A8B2A0] mt-0.5" aria-hidden />{t}
                </li>
              ))}
            </ul>
            <p className={`${body} mt-4 text-[13px] text-white/50`}>{ui.insulationNote}</p>
            <div className="mt-6"><Btn variant="ghost-light" href="/construction">{ui.constructionLink}</Btn></div>
          </Reveal>
        </div>
      </Section>

      <Section tone="white" label="Configuration">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-20">
          <Reveal>
            <Eyebrow>{ui.configuration}</Eyebrow>
            <H2>{f(p.configHeadline)}</H2>
            <P className="mt-6">{f(p.configText)}</P>
          </Reveal>
          <Reveal delay={100}>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {p.configTopics.map((t) => (
                <li key={t} className={`${body} py-3 border-b border-[#202321]/10 text-[15px] text-[#202321]`}>{t}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section tone="light" label={`${name} FAQ`}>
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <Reveal className="lg:col-span-4"><Eyebrow>{ui.questions}</Eyebrow><H2>{ui.about} {name}</H2></Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <Accordion items={p.faqs.map((q) => ({ q: f(q.q), a: f(q.a) }))} />
          </Reveal>
        </div>
      </Section>

      <Section tone="stone" label="Request a quote">
        <Reveal className="max-w-3xl">
          <H2>{f(p.finalHeadline)}</H2>
          <P className="mt-5">{f(p.finalBody)}</P>
          <div className="mt-8 flex flex-wrap gap-3">
            <Btn onClick={() => openQuote(name)}>{f(p.quoteLabel)}</Btn>
            <Btn variant="secondary" href="/models">{ui.compareAll}</Btn>
          </div>
        </Reveal>
      </Section>
    </div>
  );
}
