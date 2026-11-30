"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Media } from "@/lib/types";

/** Swipeable photo/video set with dot indicator; aspect follows the first item (clamped 4:5 … 1.91:1). */
export function MediaCarousel({ media, priority = false }: { media: Media[]; priority?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const first = media[0];
  const ratio = first?.width && first?.height ? Math.min(Math.max(first.width / first.height, 0.8), 1.91) : 0.8;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  function go(i: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div
      className="relative bg-elev"
      role={media.length > 1 ? "region" : undefined}
      aria-roledescription={media.length > 1 ? "kaydırmalı galeri" : undefined}
      aria-label={media.length > 1 ? `${media.length} öğe` : undefined}
    >
      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
        style={{ aspectRatio: String(ratio) }}
      >
        {media.map((m, i) => (
          <div
            key={m.url}
            className="relative h-full w-full shrink-0 snap-center snap-always"
            aria-hidden={i !== index ? true : undefined}
          >
            {m.type === "video" ? (
              <AutoVideo src={m.url} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={m.url}
                alt={m.alt || "Gönderi fotoğrafı"}
                loading={priority && i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover select-none"
              />
            )}
          </div>
        ))}
      </div>

      {media.length > 1 && (
        <>
          <span className="tabular absolute top-3 right-3 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
            {index + 1}/{media.length}
          </span>
          {index > 0 && (
            <button
              type="button"
              aria-label="Önceki"
              onClick={(e) => (e.stopPropagation(), go(index - 1))}
              className="absolute top-1/2 left-2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-black shadow md:grid"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          {index < media.length - 1 && (
            <button
              type="button"
              aria-label="Sonraki"
              onClick={(e) => (e.stopPropagation(), go(index + 1))}
              className="absolute top-1/2 right-2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-black shadow md:grid"
            >
              <ChevronRight size={18} />
            </button>
          )}
          <div aria-hidden className="absolute inset-x-0 -bottom-5 flex justify-center gap-1">
            {media.map((m, i) => (
              <span
                key={m.url}
                className={`size-1.5 rounded-full transition-colors ${i === index ? "bg-[var(--ring-b)]" : "bg-[var(--seen)]"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function AutoVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), {
      threshold: 0.6,
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={src} muted loop playsInline preload="metadata" className="h-full w-full object-cover" />;
}
