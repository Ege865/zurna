"use client";

import Link from "next/link";
import { useState } from "react";
import { useLoad } from "@/lib/useLoad";
import { answerRequest, friendlyError, getActivity, getIncomingRequests } from "@/lib/api";
import { routes } from "@/lib/routes";
import { timeAgo } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function ActivityPage() {
  const { data, error, reload, setData } = useLoad(() => Promise.all([getIncomingRequests(), getActivity()]), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function answer(id: string, accept: boolean) {
    setBusy(id);
    setActionError(null);
    try {
      await answerRequest(id, accept);
      if (accept) reload();
      else setData((d) => (d ? [d[0].filter((r) => r.id !== id), d[1]] : d));
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  const requests = data?.[0] ?? [];
  const items = data?.[1] ?? [];

  return (
    <>
      <TopBar title="Bildirimler" back={routes.home} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          {requests.length > 0 && (
            <section aria-labelledby="istekler" className="border-b border-line pb-2">
              <h2 id="istekler" className="px-4 pt-4 pb-1 text-[15px] font-semibold">
                Takip istekleri <span className="tabular text-muted">({requests.length})</span>
              </h2>
              {actionError && (
                <p role="alert" className="px-4 text-[13px] text-like">
                  {actionError}
                </p>
              )}
              <ul>
                {requests.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2">
                    <Link href={routes.profile(r.username)} className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar src={r.avatar} username={r.username} size={44} />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{r.username}</span>
                        <span className="block truncate text-muted">{r.name}</span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => answer(r.id, true)}
                      disabled={busy === r.id}
                      className="h-9 rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-press disabled:opacity-60"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => answer(r.id, false)}
                      disabled={busy === r.id}
                      aria-label={`${r.username} isteğini sil`}
                      className="h-9 rounded-lg bg-elev px-4 text-sm font-semibold hover:bg-line disabled:opacity-60"
                    >
                      Sil
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {items.length === 0 && requests.length === 0 ? (
            <p className="px-8 py-16 text-center text-muted">
              Biri gönderini beğendiğinde, yorum yaptığında ya da seni takip ettiğinde burada görürsün.
            </p>
          ) : (
            <ul className="py-2">
              {items.map((a, k) => (
                <li key={k} className="flex items-center gap-3 px-4 py-2">
                  <Link href={routes.profile(a.username)} className="shrink-0">
                    <Avatar src={a.avatar} username={a.username} size={44} />
                  </Link>
                  <p className="min-w-0 flex-1">
                    <Link href={routes.profile(a.username)} className="font-semibold">
                      {a.username}
                    </Link>{" "}
                    {a.kind === "like" && "gönderini beğendi."}
                    {a.kind === "comment" && <>yorum yaptı: {a.body}</>}
                    {a.kind === "follow" && "seni takip etmeye başladı."}{" "}
                    <time dateTime={a.at} className="text-muted">
                      {timeAgo(a.at)}
                    </time>
                  </p>
                  {a.postId && a.cover && (
                    <Link href={routes.post(a.postId)} aria-label="Gönderiyi aç" className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.cover} alt="" className="size-11 rounded object-cover" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
