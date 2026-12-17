import buyerCopy from "../../content/buyer-copy.json";
import { Check } from "lucide-react";
import { MODEL_PROFILES, SHARED_TECHNICAL, UI, genericProfile, fill } from "../../content/copy";
import { useQuote } from "../../contexts/QuoteContext";
import { useModels, getModelName } from "../../contexts/ModelsContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useRo, deepMap } from "../../utils/autoTranslate";
import { Accordion, Btn, Eyebrow, H2, P, Reveal, Section, TextLink, formatArea, display, body } from "./ui";

interface Props {
  /** "intro": overview, ways to use, space planning. "outro": construction, model FAQ, related models, final CTA. */
  part: "intro" | "outro";
  slug: string; name: string; size?: string; dimensions?: string; description?: string; photos?: {url:string; id:string}[];
}

export function profileFor(slug: string, description = "") {
  return MODEL_PROFILES[slug] ?? genericProfile(description);
}

/** Editorial sections shared by every model page. All copy lives in content/copy.ts; model facts come from the Models registry. */
export function ModelEditorial({ part, slug, name, size, dimensions, description, photos = [] }: Props) {
  const { openQuote } = useQuote();
  const { enabledModels } = useModels();
  const { language, locale } = useLanguage();
  const buyer=buyerCopy[locale];
  const area = formatArea(size);
  // Translate the tokenised profile first, then fill {name}/{area}/{dims}.
  const T = useRo({ p: profileFor(slug, description), shared: SHARED_TECHNICAL, ui: UI });
  const p = deepMap(T.p, (t) => fill(t, { name, area, dims: dimensions }));
  const ui = T.ui;
  const related = enabledModels.filter((m) => m.slug !== slug);

  if (part === "intro") {
    return (
      <div className="w-full">
        <Section tone="white" label={ui.about}>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-24">
            <Reveal className="lg:col-span-5">
              
              <H2>{p.overviewHeadline}</H2>
            </Reveal>
            <Reveal className="lg:col-span-7 space-y-5" delay={100}>
              {p.overview.map((t, i) => <P key={i}>{t}</P>)}
            </Reveal>
          </div>
        </Section>

        {photos.length > 0 && <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-16 pb-8 lg:pb-16 grid sm:grid-cols-2 gap-5 sm:gap-8">
          {photos.map((photo,i)=><img key={photo.url} src={photo.url} alt={name+" – "+ui.photoOf+" "+(i+4)} loading="lazy" decoding="async" className="w-full aspect-[4/3] object-cover" />)}
        </div>}
        {p.bestUses.length > 0 && (
          <Section tone="white" label={ui.waysToUse}>
            <Reveal><H2 className="mb-12">{ui.waysToUse}</H2></Reveal>
            <div className="grid md:grid-cols-3 gap-10 lg:gap-16">
              {p.bestUses.map((u, i) => (
                <Reveal key={u.title} delay={i * 80} className="bg-white border-t border-black/15 pt-5">

                  <h3 className={`${display} mt-4 text-[24px] font-semibold text-[#171717]`}>{u.title}</h3>
                  <P className="mt-3">{u.text}</P>
                </Reveal>
              ))}
            </div>
          </Section>
        )}

        {p.spacePlanning.length > 0 && (
          <Section tone="light" label={ui.spacePlanning}>
            <div className="grid lg:grid-cols-2 gap-10 lg:gap-20">
              <Reveal>
                <Eyebrow>{ui.spacePlanning}</Eyebrow>
                <H2>{p.spaceHeadline}</H2>
              </Reveal>
              <Reveal delay={100} className="space-y-5">
                {p.spacePlanning.map((t, i) => <P key={i}>{t}</P>)}
                <P className="!text-[14px] !text-[#666666]">{ui.footprintNote}</P>
              </Reveal>
            </div>
          </Section>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <Section tone="dark" label={ui.constructionComfort}>
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-24">
          <Reveal className="lg:col-span-5">
            <Eyebrow light>{ui.constructionComfort}</Eyebrow>
            <H2 light>{p.constructionHeadline}</H2>
            {p.construction.map((t, i) => <P key={i} light className="mt-6">{t}</P>)}
          </Reveal>
          <Reveal className="lg:col-span-7" delay={100}>
            <ul className="divide-y divide-white/15 border-y border-white/15">
              {T.shared.map((t) => (
                <li key={t} className={`${body} flex gap-4 py-4 text-[15px] text-white/80`}>
                  <Check className="w-5 h-5 shrink-0 text-[#737373] mt-0.5" aria-hidden />{t}
                </li>
              ))}
            </ul>
            <p className={`${body} mt-4 text-[13px] text-white/60`}>{ui.insulationNote}</p>
            <div className="mt-6"><Btn variant="ghost-light" href="/construction">{ui.constructionLink}</Btn></div>
          </Reveal>
        </div>
      </Section>

      <Section tone="light" label={`${name} FAQ`}>
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-24">
          <Reveal className="lg:col-span-4"><Eyebrow>{ui.questions}</Eyebrow><H2>{ui.about} {name}</H2></Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <Accordion items={p.faqs} />
          </Reveal>
        </div>
      </Section>

      {related.length > 0 && (
        <Section tone="white" label={ui.relatedModels}>
          <Reveal><Eyebrow>{ui.relatedModels}</Eyebrow></Reveal>
          <div className="grid sm:grid-cols-2 gap-8 lg:gap-12">
            {related.map((m) => (
              <Reveal key={m.id} className="border-b border-black/15 pb-6">
                {m.cardImageUrl && <img src={m.cardImageUrl} alt={getModelName(m, language)} loading="lazy" decoding="async" className="w-full aspect-[16/10] object-cover mb-5"/>}
                <h3 className={`${display} text-[24px] font-semibold text-[#171717]`}>{getModelName(m, language)}</h3>
                <p className={`${body} mt-1 text-[14px] text-[#666666]`}>{formatArea(m.size)} · {m.dimensions}</p>
                <div className="mt-4"><TextLink href={`/model/${m.slug}`}>{ui.explore} {getModelName(m, language)}</TextLink></div>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      <Section tone="stone" label={ui.requestQuote}>
        <Reveal className="max-w-3xl">
          <H2>{buyer.modelTitle}</H2>
          <P className="mt-5">{buyer.modelBody}</P>
          <div className="mt-8 flex flex-wrap gap-3">
            <Btn onClick={() => openQuote(name)}>{buyer.modelCta}</Btn>
            <Btn variant="secondary" href="/models">{ui.compareAll}</Btn>
          </div>
        </Reveal>
      </Section>
    </div>
  );
}

