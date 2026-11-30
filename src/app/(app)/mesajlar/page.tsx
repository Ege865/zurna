"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { friendlyError, getConversations, getFollowList, openConversation } from "@/lib/api";
import { routes } from "@/lib/routes";
import { timeAgo } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function InboxPage() {
  const viewer = useViewer();
  const router = useRouter();
  const [openError, setOpenError] = useState<string | null>(null);
  const { data, error, reload } = useLoad(
    () => Promise.all([getConversations(), getFollowList(viewer.id, "following")]),
    [viewer.id],
  );

  async function start(userId: string) {
    setOpenError(null);
    try {
      router.push(routes.chat(await openConversation(userId)));
    } catch (e) {
      setOpenError(friendlyError(e));
    }
  }

  const convos = data?.[0] ?? [];
  const withChat = new Set(convos.map((c) => c.otherId));
  const starters = (data?.[1] ?? []).filter((u) => !withChat.has(u.id));

  return (
    <>
      <TopBar title={viewer.username} back={routes.home} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          {openError && (
            <p role="alert" className="px-4 pt-3 text-[13px] text-like">
              {openError}
            </p>
          )}
          {starters.length > 0 && (
            <section aria-labelledby="yeni-sohbet" className="pt-3">
              <h2 id="yeni-sohbet" className="px-4 text-[15px] font-semibold">
                Sohbet başlat
              </h2>
              <ul className="no-scrollbar flex gap-4 overflow-x-auto px-4 py-3">
                {starters.map((u) => (
                  <li key={u.id} className="w-[72px] shrink-0">
                    <button
                      type="button"
                      onClick={() => start(u.id)}
                      className="flex w-full flex-col items-center gap-1"
                      aria-label={`${u.username} ile sohbet başlat`}
                    >
                      <Avatar src={u.avatar} username={u.username} size={64} />
                      <span className="w-full truncate text-center text-xs">{u.username}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="mesaj-baslik">
            <h2 id="mesaj-baslik" className="px-4 pt-3 pb-1 text-[15px] font-semibold">
              Mesajlar
            </h2>
            {convos.length === 0 ? (
              <p className="px-8 py-12 text-center text-muted">
                Henüz mesajın yok. Takip ettiğin birine dokunup ilk mesajı gönder.
              </p>
            ) : (
              <ul>
                {convos.map((c) => (
                  <li key={c.id}>
                    <Link href={routes.chat(c.id)} className="flex items-center gap-3 px-4 py-2 hover:bg-elev-2">
                      <Avatar src={c.avatar} username={c.username} size={56} />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate ${c.unread ? "font-bold" : ""}`}>{c.name}</span>
                        <span className={`block truncate text-[13px] ${c.unread ? "font-semibold text-fg" : "text-muted"}`}>
                          {c.lastBody ? `${c.lastFromMe ? "Sen: " : ""}${c.lastBody}` : "Sohbeti başlat"}
                          {c.lastAt && ` · ${timeAgo(c.lastAt)}`}
                        </span>
                      </span>
                      {c.unread && (
                        <span className="size-2 shrink-0 rounded-full bg-[var(--ring-b)]">
                          <span className="sr-only">Okunmamış</span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
