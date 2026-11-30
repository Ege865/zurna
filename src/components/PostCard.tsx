"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Bookmark, Heart, MessageCircle, Send } from "lucide-react";
import type { FeedPost } from "@/lib/types";
import { toggleLike, toggleSave } from "@/lib/api";
import { count, timeAgo, timeAgoLong } from "@/lib/format";
import { Avatar } from "./Avatar";
import { MediaCarousel } from "./MediaCarousel";
import { asset, routes } from "@/lib/routes";

export function PostCard({ post, priority = false }: { post: FeedPost; priority?: boolean }) {
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likeCount);
  const [saved, setSaved] = useState(post.saved);
  const [bounce, setBounce] = useState(0);
  const [burst, setBurst] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();
  const lastTap = useRef(0);

  function setLike(next: boolean) {
    if (next === liked) return;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    if (next) setBounce((b) => b + 1);
    start(async () => {
      try {
        await toggleLike(post.id, next);
      } catch {
        setLiked(!next);
        setLikes((n) => n + (next ? -1 : 1));
      }
    });
  }

  function onMediaTap() {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      setBurst((b) => b + 1);
      setLike(true);
    }
    lastTap.current = now;
  }

  function setSave(next: boolean) {
    setSaved(next);
    start(async () => {
      try {
        await toggleSave(post.id, next);
      } catch {
        setSaved(!next);
      }
    });
  }

  async function share() {
    const url = `${location.origin}${asset(routes.post(post.id))}`;
    if (navigator.share) {
      navigator.share({ title: `${post.username} · Looply`, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const long = post.caption.length > 120;

  return (
    <article aria-label={`${post.username} gönderisi`} className="border-b border-line pb-4 md:mb-4 md:border-b">
      <header className="flex h-[54px] items-center gap-2.5 px-3">
        <Link href={routes.profile(post.username)} className="flex min-w-0 items-center gap-2.5">
          <Avatar src={post.avatar} username={post.username} size={32} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-semibold">{post.username}</span>
            {post.location && <span className="block truncate text-xs">{post.location}</span>}
          </span>
        </Link>
        <span aria-hidden className="text-muted">•</span>
        <time dateTime={post.createdAt} title={timeAgoLong(post.createdAt)} className="text-muted">
          {timeAgo(post.createdAt)}
        </time>
      </header>

      <div className="relative" onClick={onMediaTap}>
        <MediaCarousel media={post.media} priority={priority} />
        {burst > 0 && (
          <span key={burst} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            <Heart size={96} fill="#fff" strokeWidth={0} className="heart-pop drop-shadow-[0_4px_16px_rgb(0_0_0/0.35)]" />
          </span>
        )}
      </div>

      <div className="flex items-center px-1.5 pt-1">
        <button
          type="button"
          onClick={() => setLike(!liked)}
          aria-pressed={liked}
          aria-label={liked ? "Beğenmekten vazgeç" : "Beğen"}
          className="grid size-11 place-items-center"
        >
          <Heart
            key={bounce}
            size={26}
            strokeWidth={1.9}
            className={liked ? "like-bounce text-like" : ""}
            fill={liked ? "currentColor" : "none"}
          />
        </button>
        <Link href={routes.post(post.id)} aria-label="Yorum yap" className="grid size-11 place-items-center">
          <MessageCircle size={26} strokeWidth={1.9} className="-scale-x-100" />
        </Link>
        <button type="button" onClick={share} aria-label="Paylaş" className="grid size-11 place-items-center">
          <Send size={24} strokeWidth={1.9} />
        </button>
        {copied && (
          <span role="status" className="text-xs text-muted">
            Bağlantı kopyalandı
          </span>
        )}
        <button
          type="button"
          onClick={() => setSave(!saved)}
          aria-pressed={saved}
          aria-label={saved ? "Kaydedilenlerden çıkar" : "Kaydet"}
          className="ml-auto grid size-11 place-items-center"
        >
          <Bookmark size={25} strokeWidth={1.9} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="space-y-1 px-3">
        <p className="tabular font-semibold" aria-live="polite">
          {likes > 0 ? `${count(likes)} beğenme` : "İlk beğenen sen ol"}
        </p>
        {post.caption && (
          <p className={long && !expanded ? "line-clamp-2" : ""}>
            <Link href={routes.profile(post.username)} className="mr-1.5 font-semibold">
              {post.username}
            </Link>
            {post.caption}
          </p>
        )}
        {long && !expanded && (
          <button type="button" onClick={() => setExpanded(true)} className="text-muted">
            devamı
          </button>
        )}
        {post.commentCount > 0 && (
          <Link href={routes.post(post.id)} className="block text-muted">
            {post.commentCount === 1 ? "1 yorumu gör" : `${count(post.commentCount)} yorumun tümünü gör`}
          </Link>
        )}
      </div>
    </article>
  );
}
