"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, SendHorizontal } from "lucide-react";
import type { MessageRow, Peer } from "@/lib/types";
import { getMessages, markRead, sendMessage, subscribeMessages } from "@/lib/api";
import { Avatar } from "./Avatar";
import { routes } from "@/lib/routes";

type Msg = MessageRow & { pending?: boolean; failed?: boolean };

/** Merge without duplicates, keep time order. */
function merge(cur: Msg[], incoming: MessageRow[]) {
  const ids = new Set(cur.map((m) => m.id));
  const add = incoming.filter((m) => !ids.has(m.id));
  if (!add.length) return cur;
  return [...cur, ...add].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function ChatThread({
  conversationId,
  viewerId,
  peer,
  initial,
}: {
  conversationId: string;
  viewerId: string;
  peer: Peer;
  initial: MessageRow[];
}) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Live: new messages arrive over Supabase Realtime. On reconnect / tab return, refetch to fill gaps.
    markRead(conversationId).catch(() => {});
    const unsubscribe = subscribeMessages(conversationId, (m) => {
      setMsgs((cur) => merge(cur, [m]));
      if (m.senderId !== viewerId && document.visibilityState === "visible") markRead(conversationId).catch(() => {});
    });
    const refill = () => {
      if (document.visibilityState !== "visible") return;
      getMessages(conversationId)
        .then((all) => setMsgs((cur) => merge(cur, all)))
        .catch(() => {});
      markRead(conversationId).catch(() => {});
    };
    document.addEventListener("visibilitychange", refill);
    window.addEventListener("online", refill);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", refill);
      window.removeEventListener("online", refill);
    };
  }, [conversationId, viewerId]);

  useLayoutEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [msgs.length]);

  async function send(body: string, retryId?: string) {
    const tempId = retryId ?? `tmp-${crypto.randomUUID()}`;
    const optimistic: Msg = { id: tempId, senderId: viewerId, body, createdAt: new Date().toISOString(), pending: true };
    setMsgs((cur) => (retryId ? cur.map((m) => (m.id === retryId ? optimistic : m)) : [...cur, optimistic]));
    try {
      const message = await sendMessage(conversationId, body);
      setMsgs((cur) => merge(cur.filter((m) => m.id !== tempId), [message]));
    } catch {
      setMsgs((cur) => cur.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    send(body);
  }

  return (
    <div className="mx-auto flex h-dvh max-w-[600px] flex-col">
      <header className="safe-top border-b border-line bg-bg">
        <div className="flex h-[60px] items-center gap-2 px-1">
          <Link href="/mesajlar" aria-label="Mesajlara dön" className="grid size-11 place-items-center">
            <ChevronLeft size={30} strokeWidth={1.8} />
          </Link>
          <Link href={routes.profile(peer.username)} className="flex min-w-0 items-center gap-2.5">
            <Avatar src={peer.avatar} username={peer.username} size={36} />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-semibold">{peer.name}</span>
              <span className="block truncate text-xs text-muted">{peer.username}</span>
            </span>
          </Link>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4" role="log" aria-live="polite" aria-label={`${peer.name} ile mesajlar`}>
        <div className="mb-6 flex flex-col items-center text-center">
          <Avatar src={peer.avatar} username={peer.username} size={88} />
          <p className="mt-2 text-lg font-bold">{peer.name}</p>
          <p className="text-muted">{peer.username} · Zurna</p>
          <Link href={routes.profile(peer.username)} className="mt-3 rounded-lg bg-elev px-4 py-2 text-[13px] font-semibold">
            Profili gör
          </Link>
        </div>
        <ul className="space-y-0.5">
          {msgs.map((m, k) => {
            const mine = m.senderId === viewerId;
            const nextSame = msgs[k + 1]?.senderId === m.senderId;
            const prevSame = msgs[k - 1]?.senderId === m.senderId;
            const gap = k > 0 && new Date(m.createdAt).getTime() - new Date(msgs[k - 1].createdAt).getTime() > 30 * 6e4;
            return (
              <li key={m.id}>
                {gap && (
                  <p className="py-3 text-center text-xs text-muted">
                    {new Date(m.createdAt).toLocaleString("tr-TR", { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                )}
                <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""} ${!prevSame && k > 0 ? "mt-2" : ""}`}>
                  {!mine && (
                    <span className="w-7 shrink-0">
                      {!nextSame && <Avatar src={peer.avatar} username={peer.username} size={28} />}
                    </span>
                  )}
                  <p
                    className={`max-w-[75%] px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap ${
                      mine ? "bg-accent text-white" : "bg-elev"
                    } ${m.pending ? "opacity-60" : ""} rounded-[20px] ${
                      mine ? (nextSame ? "rounded-br-md" : "") + (prevSame ? " rounded-tr-md" : "") : (nextSame ? "rounded-bl-md" : "") + (prevSame ? " rounded-tl-md" : "")
                    }`}
                  >
                    {m.body}
                  </p>
                </div>
                {m.failed && (
                  <p className="mt-1 text-right text-xs text-like">
                    Gönderilemedi.{" "}
                    <button type="button" className="font-semibold underline" onClick={() => send(m.body, m.id)}>
                      Tekrar dene
                    </button>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="safe-bottom border-t border-line bg-bg px-3 py-2">
        <div className="pill-field flex items-center gap-2 rounded-full border border-line pr-1 pl-4">
          <label htmlFor="mesaj" className="sr-only">
            Mesaj yaz
          </label>
          <input
            id="mesaj"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="Mesaj yaz…"
            autoComplete="off"
            enterKeyHint="send"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Gönder"
            className="grid size-9 place-items-center rounded-full bg-accent text-white disabled:opacity-30"
          >
            <SendHorizontal size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
