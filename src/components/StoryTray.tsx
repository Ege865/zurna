import Link from "next/link";
import { Plus } from "lucide-react";
import type { TrayItem } from "@/lib/types";
import type { Viewer } from "@/lib/types";
import { Avatar } from "./Avatar";
import { routes } from "@/lib/routes";

export function StoryTray({ items, viewer }: { items: TrayItem[]; viewer: Viewer }) {
  const mine = items.find((i) => i.isMe);
  const others = items.filter((i) => !i.isMe);

  return (
    <section aria-label="Hikâyeler" className="border-b border-line">
      <ul className="no-scrollbar flex gap-3.5 overflow-x-auto px-3 py-2.5">
        <li className="w-[68px] shrink-0">
          <Link
            href={mine ? routes.story(viewer.id) : routes.create("hikaye")}
            aria-label={mine ? "Hikâyeni gör" : "Hikâye ekle"}
            className="flex flex-col items-center gap-1"
          >
            <span className="relative">
              <Avatar src={viewer.avatar} username={viewer.username} size={68} ring={mine ? (mine.unseen ? "unseen" : "seen") : "none"} />
              {!mine && (
                <span
                  aria-hidden
                  className="absolute right-0 bottom-0 grid size-[22px] place-items-center rounded-full border-2 border-bg bg-accent text-white"
                >
                  <Plus size={14} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="w-full truncate text-center text-xs text-muted">Hikâyen</span>
          </Link>
        </li>
        <li className="w-[68px] shrink-0">
          <Link href="/sipsak" className="flex flex-col items-center gap-1" aria-label="Şipşak çek">
            <span
              aria-hidden
              className="grid size-[68px] place-items-center rounded-full border-2 border-dashed border-[var(--ring-b)] text-accent-text"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </span>
            <span className="w-full truncate text-center text-xs text-muted">Şipşak</span>
          </Link>
        </li>
        {others.map((s) => (
          <li key={s.userId} className="w-[68px] shrink-0">
            <Link
              href={routes.story(s.userId)}
              className="flex flex-col items-center gap-1"
              aria-label={`${s.username} hikâyesi${s.unseen ? ", yeni" : ""}${s.hasSipsak ? ", şipşak var" : ""}`}
            >
              <Avatar src={s.avatar} username={s.username} size={68} ring={s.unseen ? "unseen" : "seen"} sipsak={s.hasSipsak} />
              <span className={`w-full truncate text-center text-xs ${s.unseen ? "" : "text-muted"}`}>{s.username}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
