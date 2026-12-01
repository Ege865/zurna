"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, Clapperboard, Heart, ImagePlus, Info, SendHorizontal, X } from "lucide-react";
import type { ConversationInfo, MessageRow, Peer, PostPreview } from "@/lib/types";
import {
  friendlyError,
  getMessages,
  getPostPreviews,
  markRead,
  sendMessage,
  signChatPhotos,
  subscribeMessages,
  toggleMessageLike,
  uploadChatPhoto,
} from "@/lib/api";
import { Avatar } from "./Avatar";
import { GroupAvatar } from "./GroupAvatar";
import { routes } from "@/lib/routes";

type Msg = MessageRow & { pending?: boolean; failed?: boolean; localUrl?: string; file?: File };

/** Merge without duplicates, keep time order. */
function merge(cur: Msg[], incoming: MessageRow[]) {
  const ids = new Set(cur.map((m) => m.id));
  const add = incoming.filter((m) => !ids.has(m.id));
  if (!add.length) return cur;
  return [...cur, ...add].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

const FORMER: Peer = { id: "", username: "eski.uye", name: "Eski üye", avatar: null };

/** A post or reel shared into the chat. */
function SharedPost({ preview, loading, postId }: { preview: PostPreview | null | undefined; loading: boolean; postId: string }) {
  if (loading) return <div className="skeleton mb-1 h-[260px] w-[200px] rounded-2xl" aria-label="Gönderi yükleniyor" />;
  if (!preview)
    return (
      <p className="mb-1 w-[200px] rounded-2xl border border-line px-3.5 py-3 text-[13px] text-muted">
        Bu gönderi artık görüntülenemiyor.
      </p>
    );
  const c = preview.cover;
  return (
    <Link
      href={routes.post(postId)}
      onClick={(e) => e.stopPropagation()}
      className="mb-1 block w-[200px] overflow-hidden rounded-2xl border border-line bg-bg"
      aria-label={`${preview.username} adlı kişinin ${preview.kind === "reel" ? "reels videosu" : "gönderisi"}`}
    >
      <span className="flex items-center gap-2 px-2.5 py-2">
        <Avatar src={preview.avatar} username={preview.username} size={24} />
        <span className="truncate text-[13px] font-semibold">{preview.username}</span>
      </span>
      <span className="relative block aspect-[4/5] bg-elev">
        {c?.type === "video" ? (
          <video src={`${c.url}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : c ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.url} alt={c.alt || "Paylaşılan gönderi"} loading="lazy" className="h-full w-full object-cover" />
        ) : null}
        {preview.kind === "reel" && (
          <Clapperboard size={18} className="absolute top-2 right-2 text-white drop-shadow" aria-hidden />
        )}
      </span>
      {preview.caption && (
        <span className="line-clamp-2 px-2.5 py-2 text-[13px]">
          <b className="mr-1">{preview.username}</b>
          {preview.caption}
        </span>
      )}
    </Link>
  );
}

export function ChatThread({ info, viewerId, initial }: { info: ConversationInfo; viewerId: string; initial: MessageRow[] }) {
  const conversationId = info.id;
  const isGroup = info.isGroup;
  const peer = info.members[0] ?? FORMER;
  const byId = new Map(info.members.map((m) => [m.id, m]));
  const title = isGroup ? info.name ?? "Grup" : peer.name;

  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [previews, setPreviews] = useState<Record<string, PostPreview | null>>({});
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [viewing, setViewing] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Private chat photos need short-lived signed links.
  useEffect(() => {
    const missing = [...new Set(msgs.map((m) => m.imagePath).filter((p): p is string => !!p && !(p in photos)))];
    if (!missing.length) return;
    signChatPhotos(missing)
      .then((links) => setPhotos((cur) => ({ ...cur, ...Object.fromEntries(missing.map((p) => [p, links[p] ?? ""])) })))
      .catch(() => {});
  }, [msgs, photos]);

  async function sendPhoto(file: File, retryId?: string) {
    setPhotoError(null);
    const tempId = retryId ?? `tmp-${crypto.randomUUID()}`;
    const localUrl = URL.createObjectURL(file);
    const optimistic: Msg = {
      id: tempId,
      senderId: viewerId,
      body: "",
      createdAt: new Date().toISOString(),
      postId: null,
      imagePath: null,
      likedBy: [],
      pending: true,
      localUrl,
      file,
    };
    setMsgs((cur) => (retryId ? cur.map((m) => (m.id === retryId ? optimistic : m)) : [...cur, optimistic]));
    try {
      const path = await uploadChatPhoto(conversationId, file);
      const message = await sendMessage(conversationId, "", { imagePath: path });
      setPhotos((cur) => ({ ...cur, [path]: localUrl }));
      setMsgs((cur) => merge(cur.filter((m) => m.id !== tempId), [message]));
    } catch (e) {
      setPhotoError(friendlyError(e));
      setMsgs((cur) => cur.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
    }
  }
  const bottom = useRef<HTMLDivElement>(null);
  const lastTap = useRef<{ id: string; at: number } | null>(null);

  // Load cards for shared posts we have not fetched yet.
  useEffect(() => {
    const missing = [...new Set(msgs.map((m) => m.postId).filter((id): id is string => !!id && !(id in previews)))];
    if (!missing.length) return;
    getPostPreviews(missing)
      .then((found) => setPreviews((p) => ({ ...p, ...Object.fromEntries(missing.map((id) => [id, found[id] ?? null])) })))
      .catch(() => {});
  }, [msgs, previews]);

  function setLiked(m: Msg, liked: boolean) {
    const next = liked ? [...new Set([...m.likedBy, viewerId])] : m.likedBy.filter((u) => u !== viewerId);
    setMsgs((cur) => cur.map((x) => (x.id === m.id ? { ...x, likedBy: next } : x)));
    toggleMessageLike(m.id, liked).catch(() =>
      setMsgs((cur) => cur.map((x) => (x.id === m.id ? { ...x, likedBy: m.likedBy } : x))),
    );
  }

  function onBubbleTap(m: Msg, now: number) {
    if (m.pending || m.failed) return;

    if (lastTap.current?.id === m.id && now - lastTap.current.at < 320) {
      setLiked(m, !m.likedBy.includes(viewerId));
      lastTap.current = null;
    } else lastTap.current = { id: m.id, at: now };
  }

  useEffect(() => {
    // Live: new messages arrive over Supabase Realtime. On reconnect / tab return, refetch to fill gaps.
    markRead(conversationId).catch(() => {});
    const unsubscribe = subscribeMessages(
      conversationId,
      (m) => {
        setMsgs((cur) => merge(cur, [m]));
        if (m.senderId !== viewerId && document.visibilityState === "visible") markRead(conversationId).catch(() => {});
      },
      (m) => setMsgs((cur) => cur.map((x) => (x.id === m.id ? { ...x, likedBy: m.likedBy } : x))),
    );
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
    const optimistic: Msg = {
      id: tempId,
      senderId: viewerId,
      body,
      createdAt: new Date().toISOString(),
      postId: null,
      imagePath: null,
      likedBy: [],
      pending: true,
    };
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

  const memberLine = isGroup
    ? info.members.length
      ? `${info.members
          .slice(0, 3)
          .map((m) => m.username)
          .join(", ")}${info.members.length > 3 ? ` ve ${info.members.length - 3} kişi daha` : ""}`
      : "Grupta sadece sen varsın"
    : peer.username;

  return (
    <div className="mx-auto flex h-dvh max-w-[600px] flex-col">
      <header className="safe-top border-b border-line bg-bg">
        <div className="flex h-[60px] items-center gap-2 px-1">
          <Link href={routes.inbox} aria-label="Mesajlara dön" className="grid size-11 shrink-0 place-items-center">
            <ChevronLeft size={30} strokeWidth={1.8} />
          </Link>
          <Link
            href={isGroup ? routes.groupInfo(conversationId) : routes.profile(peer.username)}
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            {isGroup ? <GroupAvatar members={info.members} size={36} /> : <Avatar src={peer.avatar} username={peer.username} size={36} />}
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-semibold">{title}</span>
              <span className="block truncate text-xs text-muted">{memberLine}</span>
            </span>
          </Link>
          {isGroup && (
            <Link href={routes.groupInfo(conversationId)} aria-label="Grup bilgisi" className="grid size-11 shrink-0 place-items-center">
              <Info size={24} strokeWidth={1.8} />
            </Link>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4" role="log" aria-live="polite" aria-label={`${title} mesajları`}>
        <div className="mb-6 flex flex-col items-center text-center">
          {isGroup ? <GroupAvatar members={info.members} size={88} /> : <Avatar src={peer.avatar} username={peer.username} size={88} />}
          <p className="mt-2 text-lg font-bold">{title}</p>
          <p className="text-muted">{isGroup ? `${info.members.length + 1} kişilik arkadaş grubu` : `${peer.username} · Looply`}</p>
          <Link
            href={isGroup ? routes.groupInfo(conversationId) : routes.profile(peer.username)}
            className="mt-3 rounded-lg bg-elev px-4 py-2 text-[13px] font-semibold"
          >
            {isGroup ? "Grup bilgisi" : "Profili gör"}
          </Link>
        </div>
        <ul className="space-y-0.5">
          {msgs.map((m, k) => {
            const mine = m.senderId === viewerId;
            const sender = mine ? null : byId.get(m.senderId) ?? (isGroup ? FORMER : peer);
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
                {isGroup && sender && (!prevSame || gap) && (
                  <p className="mt-2 pl-11 text-xs text-muted">{sender.username}</p>
                )}
                <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""} ${!prevSame && k > 0 && !(isGroup && sender) ? "mt-2" : ""}`}>
                  {!mine && sender && (
                    <span className="w-7 shrink-0">
                      {!nextSame && <Avatar src={sender.avatar} username={sender.username} size={28} />}
                    </span>
                  )}
                  <div className={`flex max-w-[75%] flex-col ${mine ? "items-end" : "items-start"}`} onClick={(e) => onBubbleTap(m, e.timeStamp)}>
                    {(m.imagePath || m.localUrl) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const src = m.localUrl ?? photos[m.imagePath!];
                          if (src && !m.pending) setViewing(src);
                        }}
                        onDoubleClick={(e) => e.stopPropagation()}
                        aria-label="Fotoğrafı büyüt"
                        className={`mb-1 block overflow-hidden rounded-[18px] bg-elev ${m.pending ? "opacity-60" : ""}`}
                      >
                        {m.localUrl ?? photos[m.imagePath!] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={m.localUrl ?? photos[m.imagePath!]}
                            alt="Sohbette gönderilen fotoğraf"
                            className="max-h-[320px] w-[220px] object-cover"
                          />
                        ) : (
                          <span className="skeleton block h-[280px] w-[220px]" aria-label="Fotoğraf yükleniyor" />
                        )}
                      </button>
                    )}
                    {m.postId && <SharedPost preview={previews[m.postId]} loading={!(m.postId in previews)} postId={m.postId} />}
                    {m.body && (
                      <p
                        className={`px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap select-text ${
                          mine ? "bg-accent text-white" : "bg-elev"
                        } ${m.pending ? "opacity-60" : ""} rounded-[20px] ${
                          mine
                            ? (nextSame ? "rounded-br-md" : "") + (prevSame ? " rounded-tr-md" : "")
                            : (nextSame ? "rounded-bl-md" : "") + (prevSame ? " rounded-tl-md" : "")
                        }`}
                      >
                        {m.body}
                      </p>
                    )}
                    {m.likedBy.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLiked(m, !m.likedBy.includes(viewerId));
                        }}
                        aria-pressed={m.likedBy.includes(viewerId)}
                        aria-label={`${m.likedBy.length} kişi beğendi. ${m.likedBy.includes(viewerId) ? "Beğenini geri al" : "Sen de beğen"}`}
                        className="tabular -mt-1.5 flex h-6 items-center gap-0.5 rounded-full border-2 border-bg bg-elev px-1.5 text-[12px] font-semibold"
                      >
                        <Heart size={13} className="text-like" fill="currentColor" aria-hidden />
                        {m.likedBy.length > 1 && m.likedBy.length}
                      </button>
                    )}
                  </div>
                </div>
                {m.failed && (
                  <p className="mt-1 text-right text-xs text-like">
                    Gönderilemedi.{" "}
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => (m.file ? sendPhoto(m.file, m.id) : send(m.body, m.id))}
                    >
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

      {viewing && (
        <div role="dialog" aria-modal="true" aria-label="Fotoğraf" className="fixed inset-0 z-[70] grid place-items-center bg-black/90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewing} alt="Sohbette gönderilen fotoğraf" className="max-h-full max-w-full object-contain" />
          <button
            type="button"
            onClick={() => setViewing(null)}
            aria-label="Kapat"
            className="safe-top absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white/15 text-white"
          >
            <X size={26} />
          </button>
        </div>
      )}

      <form onSubmit={submit} className="safe-bottom border-t border-line bg-bg px-3 py-2">
        {photoError && (
          <p role="alert" className="pb-2 text-center text-[13px] text-like">
            {photoError}
          </p>
        )}
        <div className="pill-field flex items-center gap-1 rounded-full border border-line pr-1 pl-1">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label="Fotoğraf gönder"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-white"
          >
            <ImagePlus size={18} />
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) sendPhoto(f);
            }}
          />
          <label htmlFor="mesaj" className="sr-only">
            Mesaj yaz
          </label>
          <input
            id="mesaj"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder={isGroup ? "Gruba mesaj yaz…" : "Mesaj yaz…"}
            autoComplete="off"
            enterKeyHint="send"
            className="ml-1 h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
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
