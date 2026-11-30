"use client";

import Link from "next/link";
import { useLoad } from "@/lib/useLoad";
import { getActivity } from "@/lib/api";
import { routes } from "@/lib/routes";
import { timeAgo } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function ActivityPage() {
  const { data, error, reload } = useLoad(() => getActivity(), []);

  return (
    <>
      <TopBar title="Bildirimler" back={routes.home} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : data.length === 0 ? (
        <p className="px-8 py-16 text-center text-muted">
          Biri gönderini beğendiğinde, yorum yaptığında ya da seni takip ettiğinde burada görürsün.
        </p>
      ) : (
        <ul className="py-2">
          {data.map((a, k) => (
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
  );
}
