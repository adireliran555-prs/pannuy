"use client";

import { useEffect, useRef, useState } from "react";
import { X, ChevronRight, ChevronLeft, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PhotoGalleryProps {
  photos: string[];
  supplierName: string;
  className?: string;
}

export default function PhotoGallery({
  photos,
  supplierName,
  className,
}: PhotoGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lastTileRef = useRef<HTMLButtonElement | null>(null);

  // Focus the lightbox when it opens so Escape / arrow keys work immediately,
  // and hand focus back to the tile that opened it on close.
  useEffect(() => {
    if (lightboxIndex !== null) {
      lightboxRef.current?.focus();
    } else {
      lastTileRef.current?.focus();
    }
  }, [lightboxIndex]);

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prev = () =>
    setLightboxIndex((i) => (i !== null ? (i - 1 + photos.length) % photos.length : null));
  const next = () =>
    setLightboxIndex((i) => (i !== null ? (i + 1) % photos.length : null));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") next(); // RTL: left = next
    if (e.key === "ArrowRight") prev(); // RTL: right = prev
  };

  if (photos.length === 0) {
    return (
      <div className={cn("flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border-strong bg-white px-6 py-12 text-center", className)}>
        <ImageIcon className="h-6 w-6 text-text-muted" aria-hidden />
        <p className="text-sm text-text-muted">אין תמונות עדיין</p>
      </div>
    );
  }

  return (
    <>
      {/* Masonry Grid */}
      <div
        className={cn("masonry-grid", className)}
      >
        {photos.map((photo, index) => (
          <button
            key={index}
            type="button"
            aria-label={`פתחו תמונה ${index + 1} מתוך ${photos.length}`}
            data-no-press
            className="masonry-item photo-zoom relative block w-full cursor-zoom-in rounded-2xl bg-primary-light text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong"
            onClick={(e) => {
              lastTileRef.current = e.currentTarget;
              openLightbox(index);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt={`${supplierName} - תמונה ${index + 1}`}
              loading={index < 3 ? undefined : "lazy"}
              decoding="async"
              className="block w-full object-cover"
            />
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${supplierName}, גלריית תמונות`}
          className="fixed inset-0 z-[100] flex animate-[fade_200ms_ease_both] items-center justify-center bg-ink/95 outline-none"
          onClick={closeLightbox}
          onKeyDown={handleKeyDown}
          tabIndex={-1}
        >
          {/* Close */}
          <button
            className="absolute end-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
            onClick={closeLightbox}
            aria-label="סגירה"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Counter */}
          <div className="tnum absolute left-1/2 top-5 -translate-x-1/2 text-sm font-medium text-white/70" dir="ltr">
            {lightboxIndex + 1} / {photos.length}
          </div>

          {/* Prev */}
          <button
            className="absolute end-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white sm:end-4"
            onClick={(e) => { e.stopPropagation(); prev(); }}
            aria-label="הקודם"
          >
            <ChevronRight className="h-7 w-7" />
          </button>

          {/* Image */}
          <div
            className="relative max-w-[90vw] max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[lightboxIndex]}
              alt={`${supplierName} - תמונה ${lightboxIndex + 1}`}
              key={lightboxIndex}
              className="max-h-[85vh] w-auto animate-[fade_180ms_ease_both] rounded-xl object-contain"
            />
          </div>

          {/* Next */}
          <button
            className="absolute start-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white sm:start-4"
            onClick={(e) => { e.stopPropagation(); next(); }}
            aria-label="הבא"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
        </div>
      )}
    </>
  );
}
