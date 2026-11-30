"use client";

import Link from "next/link";
import { Camera, Heart, Send } from "lucide-react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getFeed, getStoryTray, getSuggestions, getUnreadCount } from "@/lib/api";
import { routes } from "@/lib/routes";
import { StoryTray } from "@/components/StoryTray";
import { PostCard } from "@/components/PostCard";
import { Wordmark } from "@/components/Wordmark";
import { Badge } from "@/components/NavBar";
import { Suggestions } from "@/components/Suggestions";
import { ErrorState } from "@/components/Gate";
import Loading from "./loading";

export default function Home() {
  const viewer = useViewer();
  const { data, error, reload } = useLoad(
    () => Promise.all([getStoryTray(), getFeed(), getSuggestions(), getUnreadCount()]),
    [],
  );

  return (
    <>
      <header className="safe-top sticky top-0 z-30 bg-bg/95 backdrop-blur-md md:hidden">
        <div className="flex h-[52px] items-center gap-1 pr-1.5 pl-4">
          <h1 className="mr-auto">
            <Wordmark />
          </h1>
          <Link href={routes.sipsak} aria-label="Şipşak çek" className="grid size-11 place-items-center">
            <Camera size={25} strokeWidth={1.8} />
          </Link>
          <Link href={routes.activity} aria-label="Bildirimler" className="grid size-11 place-items-center">
            <Heart size={25} strokeWidth={1.8} />
          </Link>
          <Link
            href={routes.inbox}
            aria-label={data?.[3] ? `Mesajlar, ${data[3]} okunmamış` : "Mesajlar"}
            className="relative grid size-11 place-items-center"
          >
            <Send size={24} strokeWidth={1.8} />
            {!!data?.[3] && <Badge n={data[3]} />}
          </Link>
        </div>
      </header>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <StoryTray items={data[0]} viewer={viewer} />
          {data[1].length === 0 ? (
            <section className="px-4 py-10 text-center">
              <h2 className="text-xl font-bold">Arkadaş grubunu oluştur</h2>
              <p className="mx-auto mt-2 max-w-[32ch] text-muted">
                Arkadaşlarını takip et; gönderileri ve hikâyeleri burada görünsün.
              </p>
              {data[2].length ? (
                <Suggestions users={data[2]} layout="list" />
              ) : (
                <p className="mt-6 text-muted">
                  Henüz başka kullanıcı yok. Arkadaşlarına uygulamanın bağlantısını gönder.
                </p>
              )}
            </section>
          ) : (
            <div className="md:pt-4">
              {data[1].map((p, i) => (
                <div key={p.id}>
                  <PostCard post={p} priority={i === 0} />
                  {i === 1 && data[2].length > 0 && <Suggestions users={data[2]} layout="row" />}
                </div>
              ))}
              <p className="px-4 py-10 text-center text-muted">Hepsini gördün. Arkadaşlarının yeni paylaşımları burada görünecek.</p>
            </div>
          )}
        </>
      )}
    </>
  );
}
