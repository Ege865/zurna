import Link from "next/link";
import type { UserRow } from "@/lib/types";
import { Avatar } from "./Avatar";
import { FollowButton } from "./FollowButton";
import { routes } from "@/lib/routes";

export function Suggestions({ users, layout }: { users: UserRow[]; layout: "row" | "list" }) {
  if (users.length === 0) return null;

  if (layout === "list") {
    return (
      <ul className="mt-6 divide-y divide-line text-left">
        {users.map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-2.5">
            <Link href={routes.profile(u.username)} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar src={u.avatar} username={u.username} size={44} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{u.username}</span>
                <span className="block truncate text-muted">{u.note ?? u.name}</span>
              </span>
            </Link>
            <FollowButton userId={u.id} username={u.username} initial={false} isPrivate={u.isPrivate} requested={u.requested} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="oneriler" className="border-b border-line py-4">
      <div className="flex items-baseline justify-between px-3">
        <h2 id="oneriler" className="font-semibold">
          Senin için öneriler
        </h2>
        <Link href="/kesfet" className="font-semibold text-accent-text">
          Tümünü gör
        </Link>
      </div>
      <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-3">
        {users.map((u) => (
          <li
            key={u.id}
            className="flex w-[160px] shrink-0 flex-col items-center rounded-lg border border-line px-3 pt-4 pb-3 text-center"
          >
            <Link href={routes.profile(u.username)} className="flex w-full flex-col items-center">
              <Avatar src={u.avatar} username={u.username} size={76} />
              <span className="mt-2 block w-full truncate font-semibold">{u.username}</span>
              <span className="block w-full truncate text-xs text-muted">{u.note ?? u.name}</span>
            </Link>
            <FollowButton userId={u.id} username={u.username} initial={false} isPrivate={u.isPrivate} requested={u.requested} className="mt-3 w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
