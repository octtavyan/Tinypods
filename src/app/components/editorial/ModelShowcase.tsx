import { useState } from "react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import { FullscreenGallery } from "../FullscreenGallery";
import { useLanguage } from "../../contexts/LanguageContext";
import { useRo } from "../../utils/autoTranslate";
import { UI } from "../../content/copy";
import visualCopy from "../../content/visual-copy.json";
import type { MosaicImage } from "./ModelMosaic";

/** Large, manually controlled architectural gallery. Only the current model's media is used. */
export function ModelShowcase({ images, alt, wideCover = false }: { images: MosaicImage[]; alt: string; wideCover?: boolean }) {
  const { locale } = useLanguage();
  const t = visualCopy[locale];
  const ui = useRo(UI);
  const [selected, setSelected] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  if (!images.length) return null;
  const active = selected % images.length;
  const start = Math.max(0, Math.min(active - 2, images.length - 5));
  const controls = "inline-flex shrink-0 items-center justify-center w-11 h-11 rounded-full border border-black/15 bg-white hover:bg-[#f5f5f5] focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <div className="w-full" aria-label={alt}>
      <div className="relative model-cover-stage overflow-hidden" style={wideCover ? {aspectRatio:"16 / 9"} : undefined}>
        <button type="button" className="absolute inset-0 w-full h-full group focus-visible:outline-2 focus-visible:outline-offset-[-4px]" aria-label={ui.viewAll} onClick={() => setFullscreen(true)}>
          <img key={images[active].url} src={images[active].url} alt={alt + " – " + (active + 1)} className="w-full h-full object-contain" decoding="async" loading="eager" />
        </button>
        <button type="button" onClick={() => setFullscreen(true)} aria-label={ui.viewAll} className="absolute right-4 bottom-4 sm:right-6 sm:bottom-6 flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-medium shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2">
          <Expand className="w-4 h-4" aria-hidden/><span className="hidden sm:inline">{ui.viewAll}</span><span>{images.length}</span>
        </button>
      </div>
      {images.length > 1 && <div className="site-grid flex items-center justify-between gap-3 mt-4 sm:mt-6 max-[359px]:flex-col max-[359px]:items-start">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {images.slice(start, start + 5).map((photo, i) => <button key={photo.url} type="button" onClick={() => setSelected(start+i)} aria-label={ui.photoOf + " " + (start+i+1)} aria-pressed={active === start+i} className={"w-9 sm:w-20 lg:w-24 aspect-[4/3] overflow-hidden outline-offset-2 transition-opacity focus-visible:outline-2 " + (active===start+i ? "outline outline-2 outline-black" : "opacity-70 hover:opacity-100")}>
            <img src={photo.url} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
          </button>)}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:inline text-sm text-[#666666] tabular-nums" aria-live="polite">{active+1} / {images.length}</span>
          <button type="button" onClick={()=>setSelected((active+images.length-1)%images.length)} aria-label={t.previous} className={controls}><ArrowLeft className="w-5 h-5" aria-hidden/></button>
          <button type="button" onClick={()=>setSelected((active+1)%images.length)} aria-label={t.next} className={controls}><ArrowRight className="w-5 h-5" aria-hidden/></button>
        </div>
      </div>}
      <FullscreenGallery images={images} initialIndex={active} isOpen={fullscreen} onClose={()=>setFullscreen(false)}/>
    </div>
  );
}
