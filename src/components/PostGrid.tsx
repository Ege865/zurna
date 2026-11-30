import Link from "next/link";
import { Clapperboard, Copy, Heart, MessageCircle } from "lucide-react";
import type { GridPost } from "@/lib/types";
import { count } from "@/lib/format";
import { routes } from "@/lib/routes";

export function PostGrid({ posts, tall = false }: { posts: GridPost[]; tall?: boolean }) {
  return (
    <ul className="grid grid-cols-3 gap-[2px]">
      {posts.map((p) => (
        <li key={p.id}>
          <Link
            href={routes.post(p.id)}
            aria-label={`Gönderiyi aç, ${p.likeCount} beğenme, ${p.commentCount} yorum`}
            className={`group relative block overflow-hidden bg-elev ${tall ? "aspect-[9/16]" : "aspect-[3/4]"}`}
          >
            {p.cover?.type === "video" ? (
              <video src={`${p.cover.url}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
            ) : p.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.cover.url} alt={p.cover.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            ) : null}
            {(p.multi || p.kind === "reel") && (
              <span aria-hidden className="absolute top-1.5 right-1.5 text-white drop-shadow">
                {p.kind === "reel" ? <Clapperboard size={18} /> : <Copy size={18} />}
              </span>
            )}
            <span
              aria-hidden
              className="tabular absolute inset-0 hidden items-center justify-center gap-5 bg-black/35 font-bold text-white group-hover:flex"
            >
              <span className="flex items-center gap-1.5">
                <Heart size={18} fill="currentColor" /> {count(p.likeCount)}
              </span>
              <span className="flex items-center gap-1.5">
                <MessageCircle size={18} fill="currentColor" className="-scale-x-100" /> {count(p.commentCount)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
