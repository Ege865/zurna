"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useLoad } from "@/lib/useLoad";
import { getExploreGrid, searchUsers } from "@/lib/api";
import { routes } from "@/lib/routes";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { PostGrid } from "@/components/PostGrid";
import { ErrorState, Spinner } from "@/components/Gate";

export default function ExplorePage() {
  const router = useRouter();
  const term = (useSearchParams().get("q") ?? "").trim().slice(0, 40);
  const users = useLoad(() => (term ? searchUsers(term) : Promise.resolve([])), [term]);
  const grid = useLoad(() => (term ? Promise.resolve([]) : getExploreGrid()), [term]);
  const active = term ? users : grid;

  return (
    <>
      <h1 className="sr-only">Keşfet</h1>
      <div className="safe-top sticky top-0 z-30 bg-bg px-4 py-2">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const v = String(new FormData(e.currentTarget).get("q") ?? "").trim();
            router.push(routes.explore(v || undefined));
          }}
        >
          <label className="pill-field flex h-10 items-center gap-2 rounded-lg bg-elev px-3">
            <Search size={18} className="text-muted" aria-hidden />
            <span className="sr-only">Kişi ara</span>
            <input
              key={term}
              name="q"
              type="search"
              defaultValue={term}
              placeholder="Ara"
              autoComplete="off"
              autoCapitalize="none"
              enterKeyHint="search"
              className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
            />
          </label>
        </form>
      </div>

      {active.error ? (
        <ErrorState message={active.error} onRetry={active.reload} />
      ) : active.loading && !active.data ? (
        <Spinner />
      ) : term ? (
        users.data?.length ? (
          <ul className="px-4 py-1">
            {users.data.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-2">
                <Link href={routes.profile(u.username)} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar src={u.avatar} username={u.username} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{u.username}</span>
                    <span className="block truncate text-muted">{u.name}</span>
                  </span>
                </Link>
                <FollowButton userId={u.id} username={u.username} initial={u.isFollowing} isPrivate={u.isPrivate} requested={u.requested} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-8 py-16 text-center text-muted">
            “{term}” için kimse bulunamadı. Kullanıcı adını kontrol edip tekrar dene.
          </p>
        )
      ) : grid.data?.length ? (
        <PostGrid posts={grid.data} />
      ) : (
        <p className="px-8 py-16 text-center text-muted">Keşfedecek gönderi yok. Biraz sonra tekrar bak.</p>
      )}
    </>
  );
}
