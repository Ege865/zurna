"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import type { StoryReel } from "@/lib/types";
import { markStoriesSeen } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { Avatar } from "./Avatar";
import { routes } from "@/lib/routes";

/**
 * Tap right = next, tap left = previous, hold = pause, swipe down / Esc = close.
 * Progress segments are sized by each item's real duration.
 */
export function StoryViewer({ reels, startIndex, viewerId }: { reels: StoryReel[]; startIndex: number; viewerId: string }) {
  const router = useRouter();
  const [u, setU] = useState(startIndex);
  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seen = useRef(new Set<string>());
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const touchY = useRef<number | null>(null);

  const reel = reels[u];
  const item = reel?.items[i];

  const close = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }, [router]);

  const next = useCallback(() => {
    setProgress(0);
    if (i < reel.items.length - 1) setI(i + 1);
    else if (u < reels.length - 1) {
      setU(u + 1);
      setI(0);
    } else close();
  }, [i, u, reel, reels.length, close]);

  const prev = useCallback(() => {
    setProgress(0);
    if (i > 0) setI(i - 1);
    else if (u > 0) {
      setU(u - 1);
      setI(reels[u - 1].items.length - 1);
    }
  }, [i, u, reels]);

  // Mark seen (batched on change).
  useEffect(() => {
    if (!item || reel.userId === viewerId || seen.current.has(item.id)) return;
    seen.current.add(item.id);
    markStoriesSeen([item.id]).catch(() => {});
  }, [item, reel, viewerId]);

  // Timer for images; videos drive progress from currentTime.
  useEffect(() => {
    if (!item || paused) return;
    if (item.type === "video") {
      const v = videoRef.current;
      if (!v) return;
      v.play().catch(() => {});
      const tick = () => v.duration && setProgress(v.currentTime / v.duration);
      v.addEventListener("timeupdate", tick);
      v.addEventListener("ended", next);
      return () => {
        v.pause();
        v.removeEventListener("timeupdate", tick);
        v.removeEventListener("ended", next);
      };
    }
    let raf = 0;
    let last = performance.now();
    const step = (t: number) => {
      const dt = t - last;
      last = t;
      setProgress((p) => {
        const np = p + dt / item.durationMs;
        if (np >= 1) {
          queueMicrotask(next);
          return 1;
        }
        return np;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [item, paused, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") close();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, close]);

  if (!reel || !item) return null;

  const total = reel.items.reduce((a, it) => a + it.durationMs, 0);

  function pointerDown() {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 220);
  }
  function pointerUp(side: "left" | "right") {
    window.clearTimeout(holdTimer.current);
    if (held.current) {
      setPaused(false);
      return;
    }
    if (side === "left") prev();
    else next();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-black text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${reel.username} hikâyesi, ${i + 1} / ${reel.items.length}`}
      onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
      onTouchEnd={(e) => {
        if (touchY.current !== null && e.changedTouches[0].clientY - touchY.current > 90) close();
        touchY.current = null;
      }}
    >
      <div className="relative h-full w-full max-w-[480px] overflow-hidden md:my-4 md:h-[calc(100%-2rem)] md:rounded-xl">
        {item.type === "video" ? (
          <video
            key={item.id}
            ref={videoRef}
            src={item.url}
            playsInline
            muted={muted}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={item.id} src={item.url} alt={`${reel.username} hikâyesi`} className="absolute inset-0 h-full w-full object-cover" />
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />

        {/* Tap zones */}
        <button
          type="button"
          aria-label="Önceki"
          className="absolute inset-y-0 left-0 w-1/3"
          onPointerDown={pointerDown}
          onPointerUp={() => pointerUp("left")}
          onContextMenu={(e) => e.preventDefault()}
        />
        <button
          type="button"
          aria-label="Sonraki"
          className="absolute inset-y-0 right-0 w-2/3"
          onPointerDown={pointerDown}
          onPointerUp={() => pointerUp("right")}
          onContextMenu={(e) => e.preventDefault()}
        />

        <div className="safe-top absolute inset-x-0 top-0 px-2 pt-2">
          <div className="flex gap-1" aria-hidden>
            {reel.items.map((it, k) => (
              <span
                key={it.id}
                className="h-[2px] overflow-hidden rounded-full bg-white/35"
                style={{ flexGrow: it.durationMs / total, flexBasis: 0 }}
              >
                <span
                  className="block h-full bg-white"
                  style={{ width: `${k < i ? 100 : k === i ? progress * 100 : 0}%` }}
                />
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <Link href={routes.profile(reel.username)} className="flex min-w-0 items-center gap-2">
              <Avatar src={reel.avatar} username={reel.username} size={32} />
              <span className="truncate text-sm font-semibold">{reel.username}</span>
            </Link>
            <span className="text-sm text-white/80">{timeAgo(item.createdAt)}</span>
            {item.kind === "sipsak" && (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold">
                <Camera size={11} strokeWidth={2.6} /> Şipşak
              </span>
            )}
            <span className="ml-auto flex">
              {item.type === "video" && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Sesi aç" : "Sesi kapat"}
                  className="relative z-10 grid size-11 place-items-center"
                >
                  {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Devam et" : "Duraklat"}
                className="relative z-10 grid size-11 place-items-center"
              >
                {paused ? <Play size={22} /> : <Pause size={22} />}
              </button>
              <button type="button" onClick={close} aria-label="Kapat" className="relative z-10 grid size-11 place-items-center">
                <X size={26} />
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
