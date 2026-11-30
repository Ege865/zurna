"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bookmark, Heart, MessageCircle, Play, Send, Volume2, VolumeX } from "lucide-react";
import type { FeedPost } from "@/lib/types";
import { toggleLike, toggleSave } from "@/lib/api";
import { count } from "@/lib/format";
import { Avatar } from "./Avatar";
import { routes } from "@/lib/routes";
import { SendSheet } from "./SendSheet";

/** Full-height vertical snap feed; the reel in view plays, the rest pause. */
export function ReelsFeed({ reels }: { reels: FeedPost[] }) {
  const [muted, setMuted] = useState(true);
  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(50px+env(safe-area-inset-bottom))] z-30 bg-black md:bottom-0 md:left-[72px] xl:left-[244px]">
      <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto">
        {reels.map((r) => (
          <Reel key={r.id} reel={r} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
        ))}
      </div>
    </div>
  );
}

function Reel({ reel, muted, onToggleMute }: { reel: FeedPost; muted: boolean; onToggleMute: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(reel.liked);
  const [likes, setLikes] = useState(reel.likeCount);
  const [saved, setSaved] = useState(reel.saved);
  const [sending, setSending] = useState(false);
  const [, start] = useTransition();
  const src = reel.media[0]?.url;

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        else {
          v.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.7 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  function togglePlay() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else {
      v.pause();
      setPlaying(false);
    }
  }

  function like() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    start(() => toggleLike(reel.id, next).catch(() => {}));
  }

  return (
    <section aria-label={`${reel.username} reels videosu`} className="relative flex h-full snap-start snap-always justify-center">
      <div className="relative h-full w-full max-w-[480px]">
        <video
          ref={ref}
          src={src}
          loop
          playsInline
          muted={muted}
          preload="metadata"
          onClick={togglePlay}
          className="h-full w-full object-cover"
        />
        {!playing && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Oynat"
            className="absolute inset-0 m-auto grid size-20 place-items-center rounded-full bg-black/40 text-white"
          >
            <Play size={36} fill="currentColor" />
          </button>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/70 to-transparent" />

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Sesi aç" : "Sesi kapat"}
          className="safe-top absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-black/40 text-white"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>

        <div className="absolute right-1 bottom-6 flex flex-col items-center gap-3 text-white">
          <button type="button" onClick={like} aria-pressed={liked} aria-label={liked ? "Beğenmekten vazgeç" : "Beğen"} className="flex flex-col items-center">
            <span className="grid size-11 place-items-center">
              <Heart size={28} className={liked ? "text-like" : ""} fill={liked ? "currentColor" : "none"} />
            </span>
            <span className="tabular text-xs font-semibold">{count(likes)}</span>
          </button>
          <Link href={routes.post(reel.id)} aria-label={`Yorumlar, ${reel.commentCount}`} className="flex flex-col items-center">
            <span className="grid size-11 place-items-center">
              <MessageCircle size={28} className="-scale-x-100" />
            </span>
            <span className="tabular text-xs font-semibold">{count(reel.commentCount)}</span>
          </Link>
          <button
            type="button"
            aria-label="Arkadaşlarına gönder"
            aria-haspopup="dialog"
            onClick={() => setSending(true)}
            className="grid size-11 place-items-center"
          >
            <Send size={26} />
          </button>
          <SendSheet postId={reel.id} open={sending} onClose={() => setSending(false)} />
          <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? "Kaydedilenlerden çıkar" : "Kaydet"}
            onClick={() => {
              setSaved(!saved);
              start(() => toggleSave(reel.id, !saved).catch(() => {}));
            }}
            className="grid size-11 place-items-center"
          >
            <Bookmark size={26} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="absolute right-16 bottom-6 left-3 text-white">
          <Link href={routes.profile(reel.username)} className="flex items-center gap-2">
            <Avatar src={reel.avatar} username={reel.username} size={32} />
            <span className="font-semibold">{reel.username}</span>
          </Link>
          {reel.caption && <p className="mt-2 line-clamp-2 text-sm">{reel.caption}</p>}
        </div>
      </div>
    </section>
  );
}
