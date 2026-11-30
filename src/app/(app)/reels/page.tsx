"use client";

import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { useLoad } from "@/lib/useLoad";
import { getReels } from "@/lib/api";
import { routes } from "@/lib/routes";
import { ReelsFeed } from "@/components/ReelsFeed";

export default function ReelsPage() {
  const { data, error, reload } = useLoad(() => getReels(), []);

  if (!data || data.length === 0) {
    return (
      <div className="fixed inset-0 z-30 grid place-items-center bg-black px-8 text-center text-white md:left-[72px] xl:left-[244px]">
        <div>
          <h1 className="sr-only">Reels</h1>
          {error ? (
            <>
              <p className="text-xl font-semibold">Reels yüklenemedi</p>
              <p className="mt-2 text-white/75">{error}</p>
              <button type="button" onClick={reload} className="mt-6 h-11 rounded-lg bg-white/15 px-5 font-semibold">
                Tekrar dene
              </button>
            </>
          ) : !data ? (
            <span role="status" aria-label="Yükleniyor" className="block size-7 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          ) : (
            <>
              <Clapperboard size={56} strokeWidth={1.2} className="mx-auto" aria-hidden />
              <p className="mt-4 text-xl font-semibold">Henüz reels yok</p>
              <p className="mt-2 text-white/75">Arkadaşların arasında ilk kısa videoyu sen paylaş.</p>
              <Link href={routes.create("reels")} className="mt-6 inline-flex h-11 items-center rounded-lg bg-accent px-5 font-semibold">
                Reels paylaş
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Reels</h1>
      <ReelsFeed reels={data} />
    </>
  );
}
