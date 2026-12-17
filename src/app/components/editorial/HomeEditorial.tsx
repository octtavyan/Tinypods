import buyerCopy from "../../content/buyer-copy.json";
import { MEDIA } from "../../content/media";
import { useLanguage } from "../../contexts/LanguageContext";
import { HOME } from "../../content/copy";
import { useRo } from "../../utils/autoTranslate";
import { useQuote } from "../../contexts/QuoteContext";
import { OptimizedImage } from "../OptimizedImage";
import { Btn, H2, P, TextLink } from "./ui";

/** An image-led homepage. Detailed buyer content remains on the linked pages. */
export function HomeEditorial() {
  const { openQuote } = useQuote();
  const h = useRo(HOME);
  const { locale } = useLanguage();
  const buyer = buyerCopy[locale];
  return <div className="w-full bg-white">
    <section className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-16 py-20 lg:py-32" aria-label={h.difference.eyebrow}>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-10 lg:gap-24 items-center">
        <OptimizedImage src={MEDIA.about.mission} alt="" className="w-full aspect-[5/4] object-cover" loading="lazy" blurColor="#eeeeee" />
        <div className="max-w-lg">
          <H2>{h.difference.headline}</H2>
          <P className="mt-5">{h.difference.intro}</P>
          <div className="mt-6"><TextLink href="/construction">{h.difference.cta}</TextLink></div>
        </div>
      </div>
    </section>
    <section className="bg-[#f5f5f5] py-20 lg:py-32" aria-label={h.how.eyebrow}>
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-12 lg:mb-16">
          <H2>{h.how.headline}</H2>
          <TextLink href="/how-it-works">{h.how.cta}</TextLink>
        </div>
        <div className="grid md:grid-cols-2 gap-9 lg:gap-16">
          <article>
            <OptimizedImage src={MEDIA.about.story} alt="" className="w-full aspect-[16/10] object-cover" loading="lazy" blurColor="#eeeeee"/>
            <h3 className="text-[26px] sm:text-[30px] font-medium tracking-tight mt-5">{buyer.deliveryTitle}</h3>
            <div className="mt-3"><TextLink href="/how-it-works">{buyer.deliveryCta}</TextLink></div>
          </article>
          <article>
            <OptimizedImage src={MEDIA.about.after} alt="" className="w-full aspect-[16/10] object-cover" loading="lazy" blurColor="#eeeeee"/>
            <h3 className="text-[26px] sm:text-[30px] font-medium tracking-tight mt-5">{buyer.visitTitle}</h3>
            <div className="mt-3"><TextLink href="/contact">{buyer.visitCta}</TextLink></div>
          </article>
        </div>
      </div>
    </section>
    <section className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-16 py-20 lg:py-36">
      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-24 items-center">
        <div className="max-w-lg">
          <H2>{h.final.headline}</H2>
          <P className="mt-4">{h.final.body}</P>
          <div className="mt-7"><Btn onClick={() => openQuote()}>{h.final.primary}</Btn></div>
        </div>
        <OptimizedImage src={MEDIA.discover} alt="" className="w-full aspect-[16/10] object-cover" loading="lazy" blurColor="#eeeeee"/>
      </div>
    </section>
  </div>;
}
