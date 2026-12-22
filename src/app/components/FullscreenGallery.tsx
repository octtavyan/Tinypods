import { useLanguage } from "../contexts/LanguageContext";
import { localize } from "../utils/siteLocale";
import { useState, useEffect, useCallback, useRef } from "react";
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface FullscreenGalleryProps {
  images: MediaItem[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export function FullscreenGallery({ images, initialIndex, isOpen, onClose }: FullscreenGalleryProps) {
  const { locale } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // Touch gesture refs
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number } | null>(null);
  const isSwiping = useRef(false);
  const pinchStartDistance = useRef<number | null>(null);
  const pinchStartZoom = useRef(1);
  const [swipeOffset, setSwipeOffset] = useState(0);

  // Sync initialIndex when gallery opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setSwipeOffset(0);
    }
  }, [isOpen, initialIndex]);

  // Reset zoom/pan when changing images
  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSwipeOffset(0);
  }, []);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    resetView();
  }, [images.length, resetView]);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    resetView();
  }, [images.length, resetView]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + 0.5, 5));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const newZoom = Math.max(prev - 0.5, 1);
      if (newZoom === 1) setPan({ x: 0, y: 0 });
      return newZoom;
    });
  }, []);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
          onClose();
          break;
        case "ArrowLeft":
          goToPrevious();
          break;
        case "ArrowRight":
          goToNext();
          break;
        case "+":
        case "=":
          handleZoomIn();
          break;
        case "-":
          handleZoomOut();
          break;
        case "0":
          resetView();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, goToPrevious, goToNext, handleZoomIn, handleZoomOut, resetView]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Mouse drag for panning when zoomed
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { ...pan };
  }, [zoom, pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || zoom <= 1) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPan({
      x: panStart.current.x + dx,
      y: panStart.current.y + dy,
    });
  }, [isDragging, zoom]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom((prev) => Math.min(prev + 0.25, 5));
    } else {
      setZoom((prev) => {
        const newZoom = Math.max(prev - 0.25, 1);
        if (newZoom === 1) setPan({ x: 0, y: 0 });
        return newZoom;
      });
    }
  }, []);

  // --- Touch gesture handlers ---
  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      pinchStartDistance.current = getTouchDistance(e.touches);
      pinchStartZoom.current = zoom;
      isSwiping.current = false;
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
      touchMoveRef.current = null;
      isSwiping.current = zoom <= 1; // Only swipe when not zoomed

      if (zoom > 1) {
        // Pan mode when zoomed
        setIsDragging(true);
        dragStart.current = { x: touch.clientX, y: touch.clientY };
        panStart.current = { ...pan };
      }
    }
  }, [zoom, pan]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistance.current !== null) {
      // Pinch zoom
      e.preventDefault();
      const currentDistance = getTouchDistance(e.touches);
      const scale = currentDistance / pinchStartDistance.current;
      const newZoom = Math.min(Math.max(pinchStartZoom.current * scale, 1), 5);
      setZoom(newZoom);
      if (newZoom === 1) setPan({ x: 0, y: 0 });
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchMoveRef.current = { x: touch.clientX, y: touch.clientY };

      if (zoom > 1 && isDragging) {
        // Pan when zoomed
        const dx = touch.clientX - dragStart.current.x;
        const dy = touch.clientY - dragStart.current.y;
        setPan({
          x: panStart.current.x + dx,
          y: panStart.current.y + dy,
        });
      } else if (isSwiping.current && touchStartRef.current && images.length > 1) {
        // Swipe navigation preview
        const dx = touch.clientX - touchStartRef.current.x;
        setSwipeOffset(dx);
      }
    }
  }, [zoom, isDragging, images.length]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    // Reset pinch
    if (pinchStartDistance.current !== null && e.touches.length < 2) {
      pinchStartDistance.current = null;
    }

    setIsDragging(false);

    if (!touchStartRef.current || !isSwiping.current) {
      touchStartRef.current = null;
      touchMoveRef.current = null;
      setSwipeOffset(0);
      return;
    }

    const start = touchStartRef.current;
    const end = touchMoveRef.current;
    const elapsed = Date.now() - start.time;

    if (end && images.length > 1) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      // Horizontal swipe: enough distance and more horizontal than vertical
      const SWIPE_THRESHOLD = 50;
      const isQuickSwipe = elapsed < 300 && absDx > 30;
      
      if ((absDx > SWIPE_THRESHOLD || isQuickSwipe) && absDx > absDy * 1.2) {
        if (dx < 0) {
          goToNext();
        } else {
          goToPrevious();
        }
      }
    }

    // Double-tap to zoom
    if (!end || (end && Math.abs(end.x - start.x) < 10 && Math.abs(end.y - start.y) < 10)) {
      // This was a tap, not a swipe — check for double-tap
      // We'll handle double-tap via a separate mechanism below
    }

    touchStartRef.current = null;
    touchMoveRef.current = null;
    isSwiping.current = false;
    setSwipeOffset(0);
  }, [images.length, goToNext, goToPrevious]);

  // Double-tap to zoom
  const lastTapRef = useRef(0);
  const handleDoubleTap = useCallback((e: React.TouchEvent) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      // Double tap detected
      e.preventDefault();
      if (zoom > 1) {
        resetView();
      } else {
        setZoom(2.5);
      }
    }
    lastTapRef.current = now;
  }, [zoom, resetView]);

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex];

  return (
    <div className="fixed inset-0 z-[9999] bg-black/95 flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-black/60 backdrop-blur-sm border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-white/80 font-['Inter',sans-serif] font-normal text-[14px]">
            {currentIndex + 1} / {images.length}
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={localize(locale,"Zoom out","Micșorează")}
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-white/60 text-[13px] font-['Inter',sans-serif] font-normal min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            disabled={zoom >= 5}
            className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={localize(locale,"Zoom in","Mărește")}
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            onClick={resetView}
            className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-1"
            aria-label={localize(locale,"Reset zoom","Resetează mărirea")}
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          aria-label={localize(locale,"Close gallery","Închide galeria")}
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Main Image Area */}
      <div
        ref={imageContainerRef}
        className="flex-1 relative flex items-center justify-center overflow-hidden select-none touch-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={(e) => { handleTouchStart(e); handleDoubleTap(e); }}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: zoom > 1 ? (isDragging ? "grabbing" : "grab") : "default" }}
      >
        <img
          src={currentImage.url}
          alt={localize(locale,"Image","Imagine")+" "+(currentIndex+1)}
          className="max-w-full max-h-full object-contain"
          style={{
            transform: `translateX(${swipeOffset}px) scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
            transition: "none",
            pointerEvents: "none",
          }}
          draggable={false}
        />

        {/* Swipe direction hint overlays */}
        {swipeOffset !== 0 && (
          <>
            {swipeOffset > 40 && (
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center transition-opacity">
                <ChevronLeft className="w-6 h-6 text-white" />
              </div>
            )}
            {swipeOffset < -40 && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center transition-opacity">
                <ChevronRight className="w-6 h-6 text-white" />
              </div>
            )}
          </>
        )}

        {/* Left/Right Navigation (desktop) */}
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); goToPrevious(); }}
              className="hidden sm:flex absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm items-center justify-center transition-all hover:scale-110"
              aria-label={localize(locale,"Previous image","Imaginea anterioară")}
            >
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); goToNext(); }}
              className="hidden sm:flex absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm items-center justify-center transition-all hover:scale-110"
              aria-label={localize(locale,"Next image","Imaginea următoare")}
            >
              <ChevronRight className="w-6 h-6 text-white" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {images.length > 1 && (
        <div className="shrink-0 bg-black/60 backdrop-blur-sm border-t border-white/10 py-3 px-4">
          <div className="flex gap-2 overflow-x-auto justify-center" style={{ scrollbarWidth: "thin", scrollbarColor: "#444 transparent" }}>
            {images.map((image, index) => (
              <button
                key={image.id || index}
                onClick={() => { setCurrentIndex(index); resetView(); }}
                className={`flex-shrink-0 h-[56px] w-[80px] rounded overflow-hidden transition-all ${
                  currentIndex === index
                    ? "ring-2 ring-white scale-105 opacity-100"
                    : "opacity-40 hover:opacity-80"
                }`}
              >
                <img
                  src={image.url}
                  alt={localize(locale,"Thumbnail","Miniatură")+" "+(index+1)}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
