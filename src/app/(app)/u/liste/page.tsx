"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getFollowList, getProfile } from "@/lib/api";
import { routes } from "@/lib/routes";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function FollowListPage() {
  const viewer = useViewer();
  const params = useSearchParams();
  const username = (params.get("ad") ?? viewer.username).toLowerCase();
  const followers = params.get("tur") !== "takip";

  const { data, error, loading, reload } = useLoad(async () => {
    const p = await getProfile(username);
    if (!p) return null;
    return getFollowList(p.id, followers ? "followers" : "following");
  }, [username, followers]);

  return (
    <>
      <TopBar title={followers ? "Takipçiler" : "Takip edilenler"} back={routes.profile(username)} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data === null ? (
        <ErrorState title="Kullanıcı bulunamadı" message={`@${username} diye bir hesap yok.`} />
      ) : !data?.length ? (
        <p className="px-8 py-16 text-center text-muted">{followers ? "Henüz takipçi yok." : "Henüz kimseyi takip etmiyor."}</p>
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
              {u.id !== viewer.id && <FollowButton userId={u.id} username={u.username} initial={u.isFollowing} isPrivate={u.isPrivate} requested={u.requested} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
