"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Clapperboard, Home, PlusSquare, Search, Heart, Send, Camera } from "lucide-react";
import { Avatar } from "./Avatar";
import { Wordmark } from "./Wordmark";
import { asset, routes } from "@/lib/routes";

type Props = { username: string; avatar: string | null; unread: number };

const items = (username: string, profileOf: string | null) => [
  { href: "/", label: "Ana sayfa", icon: Home, match: (p: string) => p === "/" },
  { href: "/kesfet", label: "Keşfet", icon: Search, match: (p: string) => p.startsWith("/kesfet") },
  { href: "/olustur", label: "Oluştur", icon: PlusSquare, match: (p: string) => p.startsWith("/olustur") },
  { href: "/reels", label: "Reels", icon: Clapperboard, match: (p: string) => p.startsWith("/reels") },
  {
    href: routes.profile(username),
    label: "Profil",
    icon: null,
    match: (p: string) => (p === "/u" || p === "/u/") && profileOf === username,
  },
];

/** Bottom tab bar on phones, left rail on wider screens. */
export function NavBar({ username, avatar, unread }: Props) {
  const raw = usePathname();
  const path = raw.length > 1 ? raw.replace(/\/$/, "") : raw;
  const profileOf = useSearchParams().get("ad");
  const list = items(username, profileOf);
  const dark = path.startsWith("/reels");

  return (
    <>
      <nav
        aria-label="Ana gezinme"
        className={`safe-bottom fixed inset-x-0 bottom-0 z-40 border-t md:hidden ${
          dark ? "border-white/15 bg-black text-white" : "border-line bg-bg"
        }`}
      >
        <ul className="mx-auto flex h-[50px] max-w-[470px] items-stretch justify-around">
          {list.map((it) => {
            const active = it.match(path);
            const Icon = it.icon;
            return (
              <li key={it.href} className="flex flex-1">
                <Link
                  href={it.href}
                  aria-label={it.label}
                  aria-current={active ? "page" : undefined}
                  className="flex flex-1 items-center justify-center"
                >
                  {Icon ? (
                    <Icon size={26} strokeWidth={active ? 2.6 : 1.8} />
                  ) : (
                    <span className={`rounded-full ${active ? "ring-2 ring-current ring-offset-1 ring-offset-bg" : ""}`}>
                      <Avatar src={avatar} username={username} size={26} />
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Ana gezinme"
        className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col border-r border-line bg-bg px-3 py-6 md:flex xl:w-[244px]"
      >
        <Link href="/" className="mb-8 hidden px-3 xl:block" aria-label="Looply ana sayfa">
          <Wordmark />
        </Link>
        <Link href="/" className="mb-8 grid place-items-center xl:hidden" aria-label="Looply ana sayfa">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/icons/logo-rounded.png")} alt="" width={28} height={28} />
        </Link>
        <ul className="flex flex-col gap-1">
          {[
            ...list.slice(0, 2),
            { href: "/sipsak", label: "Şipşak", icon: Camera, match: (p: string) => p.startsWith("/sipsak") },
            ...list.slice(2, 4),
            { href: "/mesajlar", label: "Mesajlar", icon: Send, match: (p: string) => p.startsWith("/mesajlar") },
            { href: "/bildirimler", label: "Bildirimler", icon: Heart, match: (p: string) => p.startsWith("/bildirimler") },
            list[4],
          ].map((it) => {
            const active = it.match(path);
            const Icon = it.icon;
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-12 items-center gap-4 rounded-lg px-3 hover:bg-elev-2 ${active ? "font-bold" : ""}`}
                >
                  <span className="relative grid w-6 place-items-center">
                    {Icon ? <Icon size={24} strokeWidth={active ? 2.6 : 1.8} /> : <Avatar src={avatar} username={username} size={24} />}
                    {it.href === "/mesajlar" && unread > 0 && <Badge n={unread} />}
                  </span>
                  <span className="hidden text-[15px] xl:inline">{it.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export function Badge({ n }: { n: number }) {
  return (
    <span className="tabular absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-like px-1 text-[11px] font-bold leading-none text-white">
      {n > 9 ? "9+" : n}
      <span className="sr-only"> okunmamış sohbet</span>
    </span>
  );
}
