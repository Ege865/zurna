"use client";

import Link from "next/link";
import { useState } from "react";
import { useLoad } from "@/lib/useLoad";
import { friendlyError, getBlockedUsers, unblockUser } from "@/lib/api";
import { routes } from "@/lib/routes";
import { Avatar } from "@/components/Avatar";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function BlockedPage() {
  const { data, error, reload, setData } = useLoad(() => getBlockedUsers(), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function unblock(id: string) {
    setBusy(id);
    setActionError(null);
    try {
      await unblockUser(id);
      setData((d) => d?.filter((u) => u.id !== id));
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <TopBar title="Engellenen hesaplar" back={routes.settings} />
      {actionError && (
        <p role="alert" className="px-4 pt-3 text-[13px] text-like">
          {actionError}
        </p>
      )}
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : data.length === 0 ? (
        <p className="px-8 py-16 text-center text-muted">
          Kimseyi engellemedin. Bir profilin sağ üstündeki ••• menüsünden engelleyebilirsin.
        </p>
      ) : (
        <ul className="px-4 py-2">
          {data.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2">
              <Link href={routes.profile(u.username)} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar src={u.avatar} username={u.username} size={44} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{u.username}</span>
                  <span className="block truncate text-muted">{u.name}</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => unblock(u.id)}
                disabled={busy === u.id}
                className="h-9 rounded-lg bg-elev px-4 text-sm font-semibold hover:bg-line disabled:opacity-60"
              >
                Engeli kaldır
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
