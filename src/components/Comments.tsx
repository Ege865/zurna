"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import type { CommentRow } from "@/lib/types";
import { addComment } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { Avatar } from "./Avatar";
import { routes } from "@/lib/routes";

export function Comments({
  postId,
  initial,
  viewer,
}: {
  postId: string;
  initial: CommentRow[];
  viewer: { username: string; avatar: string | null };
}) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputId = useId();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError(null);
    start(async () => {
      try {
        const res = await addComment(postId, body.slice(0, 1000));
        setList((l) => [...l, { ...res, body, username: viewer.username, avatar: viewer.avatar }]);
        setText("");
      } catch (err) {
        setError((err as Error).message || "Yorum gönderilemedi.");
      }
    });
  }

  return (
    <section aria-labelledby={`${inputId}-h`} className="pb-4">
      <h2 id={`${inputId}-h`} className="px-4 pt-4 pb-2 font-semibold">
        Yorumlar
      </h2>
      {list.length === 0 ? (
        <p className="px-4 py-6 text-center text-muted">Henüz yorum yok. Sohbeti sen başlat.</p>
      ) : (
        <ul className="space-y-4 px-4 py-2">
          {list.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Link href={routes.profile(c.username)} className="shrink-0">
                <Avatar src={c.avatar} username={c.username} size={32} />
              </Link>
              <div className="min-w-0">
                <p className="break-words">
                  <Link href={routes.profile(c.username)} className="mr-1.5 font-semibold">
                    {c.username}
                  </Link>
                  {c.body}
                </p>
                <time dateTime={c.createdAt} className="text-xs text-muted">
                  {timeAgo(c.createdAt)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="pill-field mt-3 flex items-center gap-3 border-t border-line px-4 py-2">
        <Avatar src={viewer.avatar} username={viewer.username} size={32} />
        <label htmlFor={inputId} className="sr-only">
          Yorum ekle
        </label>
        <input
          id={inputId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder={`${viewer.username} olarak yorum yap…`}
          className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={!text.trim() || pending}
          className="h-11 font-semibold text-accent-text disabled:opacity-40"
        >
          Paylaş
        </button>
      </form>
      {error && (
        <p role="alert" className="px-4 text-[13px] text-like">
          {error}
        </p>
      )}
    </section>
  );
}
