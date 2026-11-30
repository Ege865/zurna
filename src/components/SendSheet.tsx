"use client";

import { useMemo, useState } from "react";
import { Check, Link2, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { friendlyError, getShareTargets, sharePost } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";
import { asset, routes } from "@/lib/routes";
import type { ShareTarget } from "@/lib/types";
import { Avatar } from "./Avatar";
import { GroupAvatar } from "./GroupAvatar";
import { Sheet } from "./Sheet";

/** "Gönder": share a post or reel to friends and groups inside the app. */
export function SendSheet({ postId, open, onClose }: { postId: string; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Gönder">
      {open && <SendBody postId={postId} onClose={onClose} />}
    </Sheet>
  );
}

function SendBody({ postId, onClose }: { postId: string; onClose: () => void }) {
  const { viewer } = useAuth();
  const { data, error, reload } = useLoad(() => getShareTargets(viewer!.id), [viewer?.id]);
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<Map<string, ShareTarget>>(new Map());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const list = useMemo(() => {
    const t = term.trim().toLocaleLowerCase("tr");
    return (data ?? []).filter(
      (x) => !t || x.title.toLocaleLowerCase("tr").includes(t) || x.username.toLocaleLowerCase("tr").includes(t),
    );
  }, [data, term]);

  function toggle(t: ShareTarget) {
    setPicked((m) => {
      const n = new Map(m);
      if (n.has(t.key)) n.delete(t.key);
      else n.set(t.key, t);
      return n;
    });
  }

  async function send() {
    setBusy(true);
    setStatus(null);
    try {
      await sharePost(postId, [...picked.values()], note);
      setStatus({ kind: "ok", text: picked.size === 1 ? "Gönderildi" : `${picked.size} sohbete gönderildi` });
      setTimeout(onClose, 900);
    } catch (e) {
      setStatus({ kind: "err", text: friendlyError(e) });
      setBusy(false);
    }
  }

  async function copyLink() {
    const url = `${location.origin}${asset(routes.post(postId))}`;
    if (navigator.share) navigator.share({ url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      setStatus({ kind: "ok", text: "Bağlantı kopyalandı" });
    }
  }

  return (
    <>
      <div className="px-4 pt-3">
        <label className="pill-field flex h-10 items-center gap-2 rounded-lg bg-elev px-3">
          <Search size={18} className="text-muted" aria-hidden />
          <span className="sr-only">Kişi ya da grup ara</span>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Ara"
            autoCapitalize="none"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </label>
      </div>

      <div className="min-h-[180px] flex-1 overflow-y-auto py-2">
        {error ? (
          <p className="px-6 py-8 text-center text-muted">
            {error}{" "}
            <button type="button" onClick={reload} className="font-semibold text-accent-text">
              Tekrar dene
            </button>
          </p>
        ) : !data ? (
          <p role="status" className="px-6 py-8 text-center text-muted">
            Yükleniyor…
          </p>
        ) : list.length === 0 ? (
          <p className="px-6 py-8 text-center text-muted">
            {data.length === 0 ? "Gönderebilmek için birini takip et ya da onunla mesajlaş." : "Bu aramayla eşleşen kimse yok."}
          </p>
        ) : (
          <ul>
            {list.map((t) => {
              const on = picked.has(t.key);
              return (
                <li key={t.key}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(t)}
                    className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-elev-2"
                  >
                    {t.isGroup ? (
                      <GroupAvatar members={[]} size={44} />
                    ) : (
                      <Avatar src={t.avatar} username={t.username} size={44} />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{t.title}</span>
                      <span className="block truncate text-[13px] text-muted">{t.subtitle}</span>
                    </span>
                    <span
                      aria-hidden
                      className={`grid size-6 place-items-center rounded-full border-2 ${on ? "border-accent bg-accent text-white" : "border-line"}`}
                    >
                      {on && <Check size={14} strokeWidth={3} />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-line px-4 pt-3 pb-3">
        {status && (
          <p role={status.kind === "err" ? "alert" : "status"} className={`pb-2 text-center text-[13px] ${status.kind === "err" ? "text-like" : "text-muted"}`}>
            {status.text}
          </p>
        )}
        {picked.size > 0 ? (
          <>
            <label className="sr-only" htmlFor="gonder-not">
              Mesaj ekle
            </label>
            <input
              id="gonder-not"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              placeholder="Bir mesaj yaz…"
              className="mb-2 h-11 w-full rounded-lg bg-elev px-3 text-[15px] outline-none placeholder:text-muted"
            />
            <button
              type="button"
              onClick={send}
              disabled={busy}
              className="h-11 w-full rounded-lg bg-accent font-semibold text-white hover:bg-accent-press disabled:opacity-60"
            >
              {busy ? "Gönderiliyor…" : picked.size === 1 ? "Gönder" : `${picked.size} sohbete gönder`}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={copyLink}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-elev font-semibold hover:bg-line"
          >
            <Link2 size={18} /> Bağlantıyı paylaş
          </button>
        )}
      </div>
    </>
  );
}
