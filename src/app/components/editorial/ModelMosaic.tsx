import { useState } from "react";
import { Images } from "lucide-react";
import { FullscreenGallery } from "../FullscreenGallery";
import { useRo } from "../../utils/autoTranslate";
import { UI } from "../../content/copy";

export interface MosaicImage { id: string; url: string; filename: string; type: string }

/**
 * Modern gallery: one large lead image with two stacked supporting images,
 * rounded corners and a photo-count badge. Any tile opens the fullscreen viewer
 * at that image. Adapts to 1 or 2 images and collapses to a single image on mobile.
 */
export function ModelMosaic({ images, alt, className = "", tall = true, priority = true }: { images: MosaicImage[]; alt: string; className?: string; tall?: boolean; priority?: boolean }) {
  const ui = useRo(UI);
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(0);
  const show = (i: number) => { setStart(i); setOpen(true); };

  const height = tall ? "h-[320px] sm:h-[460px] lg:h-[600px]" : "h-[260px] sm:h-[360px] lg:h-[440px]";
  // No approved photos yet: render nothing (never a placeholder or another model's image).
  if (images.length === 0) return null;
  const [a, b, c] = images;
  const tile = "relative overflow-hidden bg-[#2a2d2b] group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B9784E]";
  const img = "absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none";

  return (
    <div className={`${className}`}>
      <div className={`grid gap-1.5 sm:gap-2 rounded-[20px] sm:rounded-[28px] overflow-hidden ${height} ${b ? "grid-cols-1 md:grid-cols-[1.55fr_1fr]" : "grid-cols-1"}`}>
        <button type="button" className={`${tile} min-h-0`} onClick={() => show(0)} aria-label={`${ui.viewAll} (${images.length})`}>
          <img src={a.url} alt={alt} className={img} loading={priority ? "eager" : "lazy"} decoding="async" {...({ fetchpriority: priority ? "high" : "auto" } as Record<string, string>)} />
        </button>
        {b && (
          <div className={`hidden md:grid gap-1.5 sm:gap-2 min-h-0 ${c ? "grid-rows-2" : "grid-rows-1"}`}>
            <button type="button" className={`${tile} min-h-0`} onClick={() => show(1)} aria-label={`${ui.photoOf} 2`}>
              <img src={b.url} alt={`${alt} 2`} className={img} loading="lazy" decoding="async" />
            </button>
            {c && (
              <button type="button" className={`${tile} min-h-0`} onClick={() => show(2)} aria-label={`${ui.photoOf} 3`}>
                <img src={c.url} alt={`${alt} 3`} className={img} loading="lazy" decoding="async" />
              </button>
            )}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="relative">
          <button
            type="button"
            onClick={() => show(0)}
            className="absolute -top-14 right-4 sm:right-6 flex items-center gap-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur px-4 py-2 text-[13px] text-white font-['Inter',sans-serif] transition-colors"
          >
            <Images className="w-4 h-4" aria-hidden />{images.length} {ui.photos}
          </button>
        </div>
      )}
      <FullscreenGallery images={images} initialIndex={start} isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
