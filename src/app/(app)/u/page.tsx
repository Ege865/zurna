"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Ban, Bookmark, Camera, Clapperboard, Grid3x3, Lock, Menu, MoreHorizontal } from "lucide-react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { blockUser, getProfile, getSavedGrid, getUserGrid, openConversation, friendlyError, unblockUser } from "@/lib/api";
import { routes } from "@/lib/routes";
import { count } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { PostGrid } from "@/components/PostGrid";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";
import { Sheet } from "@/components/Sheet";

export default function ProfilePage() {
  const viewer = useViewer();
  const router = useRouter();
  const params = useSearchParams();
  const username = (params.get("ad") ?? viewer.username).toLowerCase();
  const sekme = params.get("sekme");
  const [chatError, setChatError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);

  const profile = useLoad(() => getProfile(username), [username]);
  const p = profile.data;
  const isMe = p?.id === viewer.id;
  const blocked = !!p && p.blockedByMe;
  const locked = !!p && !isMe && (blocked || (p.isPrivate && !p.isFollowing));
  const tab = sekme === "reels" ? "reels" : sekme === "kaydedilen" && isMe ? "saved" : "posts";
  const grid = useLoad(
    () =>
      !p || locked
        ? Promise.resolve([])
        : tab === "saved"
          ? getSavedGrid()
          : getUserGrid(p.id, tab === "reels" ? "reel" : "post"),
    [p?.id, tab, locked],
  );

  if (profile.error) return <ErrorState message={profile.error} onRetry={profile.reload} />;
  if (!p) return profile.loading ? <Spinner /> : <ErrorState title="Kullanıcı bulunamadı" message={`@${username} diye bir hesap yok.`} />;

  async function message() {
    setOpening(true);
    setChatError(null);
    try {
      router.push(routes.chat(await openConversation(p!.id)));
    } catch (e) {
      setChatError(friendlyError(e));
      setOpening(false);
    }
  }

  async function setBlocked(next: boolean) {
    if (next && !confirm(`${p!.username} engellensin mi? Profilini, gönderilerini ve hikâyelerini göremez, sana mesaj atamaz. Takipleriniz kaldırılır. Engellendiği ona bildirilmez.`))
      return;
    setBlockBusy(true);
    setChatError(null);
    try {
      if (next) await blockUser(p!.id);
      else await unblockUser(p!.id);
      setMenuOpen(false);
      profile.reload();
    } catch (e) {
      setChatError(friendlyError(e));
    } finally {
      setBlockBusy(false);
    }
  }

  const tabs = [
    { id: "posts", href: routes.profile(p.username), label: "Gönderiler", icon: Grid3x3 },
    { id: "reels", href: routes.profile(p.username, "reels"), label: "Reels", icon: Clapperboard },
    ...(isMe ? [{ id: "saved", href: routes.profile(p.username, "kaydedilen"), label: "Kaydedilenler", icon: Bookmark }] : []),
  ];

  return (
    <>
      <TopBar
        title={
          <span className="inline-flex items-center gap-1.5">
            {p.isPrivate && <Lock size={17} strokeWidth={2.2} aria-label="Gizli hesap" />}
            {p.username}
          </span>
        }
        titleClassName="text-xl"
      >
        {isMe ? (
          <Link href={routes.settings} aria-label="Ayarlar ve hesap" className="grid size-11 place-items-center">
            <Menu size={26} strokeWidth={1.8} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Diğer seçenekler"
            aria-haspopup="dialog"
            className="grid size-11 place-items-center"
          >
            <MoreHorizontal size={26} strokeWidth={1.8} />
          </button>
        )}
      </TopBar>
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={p.username}>
        <div className="p-2">
          <button
            type="button"
            onClick={() => setBlocked(!blocked)}
            disabled={blockBusy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg font-semibold text-like hover:bg-elev-2 disabled:opacity-50"
          >
            <Ban size={18} /> {blocked ? "Engeli kaldır" : "Engelle"}
          </button>
          <button type="button" onClick={() => setMenuOpen(false)} className="h-12 w-full rounded-lg font-semibold hover:bg-elev-2">
            Vazgeç
          </button>
        </div>
      </Sheet>

      <section className="px-4 pt-4">
        <div className="flex items-center gap-6">
          {p.hasStory ? (
            <Link href={routes.story(p.id)} aria-label={`${p.username} hikâyesini gör`}>
              <Avatar src={p.avatar} username={p.username} size={86} ring="unseen" />
            </Link>
          ) : (
            <Avatar src={p.avatar} username={p.username} size={86} />
          )}
          <dl className="tabular grid flex-1 grid-cols-3 text-center">
            <div className="flex flex-col-reverse">
              <dt className="text-[13px]">gönderi</dt>
              <dd className="text-[17px] font-bold">{count(p.postCount)}</dd>
            </div>
            {locked ? (
              <>
                <div className="flex flex-col-reverse">
                  <dt className="text-[13px]">takipçi</dt>
                  <dd className="text-[17px] font-bold">{count(p.followerCount)}</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt className="text-[13px]">takip</dt>
                  <dd className="text-[17px] font-bold">{count(p.followingCount)}</dd>
                </div>
              </>
            ) : (
              <>
                <Link href={routes.followList(p.username, "takipciler")} className="flex flex-col-reverse">
                  <dt className="text-[13px]">takipçi</dt>
                  <dd className="text-[17px] font-bold">{count(p.followerCount)}</dd>
                </Link>
                <Link href={routes.followList(p.username, "takip")} className="flex flex-col-reverse">
                  <dt className="text-[13px]">takip</dt>
                  <dd className="text-[17px] font-bold">{count(p.followingCount)}</dd>
                </Link>
              </>
            )}
          </dl>
        </div>

        <div className="mt-3">
          <p className="font-semibold">{p.name}</p>
          {p.bio && <p className="whitespace-pre-line">{p.bio}</p>}
          {!isMe && p.followsMe && <p className="mt-1 text-[13px] text-muted">Seni takip ediyor</p>}
        </div>

        <div className="mt-4 flex gap-2">
          {isMe ? (
            <>
              <Link href={routes.settings} className="grid h-9 flex-1 place-items-center rounded-lg bg-elev font-semibold hover:bg-line">
                Profili düzenle
              </Link>
              <Link
                href={routes.sipsak}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-elev font-semibold hover:bg-line"
              >
                <Camera size={16} /> Şipşak çek
              </Link>
            </>
          ) : blocked ? (
            <button
              type="button"
              onClick={() => setBlocked(false)}
              disabled={blockBusy}
              className="h-9 flex-1 rounded-lg bg-elev font-semibold hover:bg-line disabled:opacity-60"
            >
              Engeli kaldır
            </button>
          ) : (
            <>
              <FollowButton
                key={`${p.id}-${p.isFollowing}-${p.requested}`}
                userId={p.id}
                username={p.username}
                initial={p.isFollowing}
                isPrivate={p.isPrivate}
                requested={p.requested}
                followsMe={p.followsMe}
                className="flex-1"
                onChange={() => profile.reload()}
              />
              <button
                type="button"
                onClick={message}
                disabled={opening}
                className="h-9 flex-1 rounded-lg bg-elev font-semibold hover:bg-line disabled:opacity-60"
              >
                Mesaj gönder
              </button>
            </>
          )}
        </div>
        {chatError && (
          <p role="alert" className="mt-2 text-[13px] text-like">
            {chatError}
          </p>
        )}
      </section>

      {locked ? (
        <section className="mt-5 flex flex-col items-center border-t border-line px-8 py-12 text-center">
          <span className="grid size-16 place-items-center rounded-full border-2 border-fg" aria-hidden>
            {blocked ? <Ban size={28} strokeWidth={1.8} /> : <Lock size={28} strokeWidth={1.8} />}
          </span>
          <h2 className="mt-4 text-[17px] font-bold">{blocked ? "Bu hesabı engelledin" : "Bu hesap gizli"}</h2>
          <p className="mt-1 max-w-[30ch] text-muted">
            {blocked
              ? "Engeli kaldırana kadar birbirinizin gönderilerini göremez ve mesajlaşamazsınız."
              : p.requested
              ? "Takip isteğin gönderildi. Onaylandığında fotoğraflarını, videolarını ve hikâyelerini görebilirsin."
              : "Fotoğraflarını, videolarını ve hikâyelerini görmek için takip et."}
          </p>
        </section>
      ) : (
      <>
      <nav aria-label="Profil bölümleri" className="mt-5 flex border-t border-line">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <Link
              key={t.id}
              href={t.href}
              aria-current={active ? "page" : undefined}
              aria-label={t.label}
              className={`grid h-12 flex-1 place-items-center ${active ? "border-t border-fg" : "text-muted"}`}
              style={active ? { marginTop: -1 } : undefined}
            >
              <t.icon size={24} strokeWidth={active ? 2.2 : 1.8} />
            </Link>
          );
        })}
      </nav>

      {grid.loading && !grid.data ? (
        <Spinner />
      ) : grid.data?.length ? (
        <PostGrid posts={grid.data} tall={tab === "reels"} />
      ) : (
        <div className="px-8 py-16 text-center">
          <p className="text-2xl font-bold">
            {tab === "saved" ? "Kaydedilen yok" : tab === "reels" ? "Henüz reels yok" : "Henüz gönderi yok"}
          </p>
          <p className="mx-auto mt-2 max-w-[30ch] text-muted">
            {tab === "saved"
              ? "Bir gönderideki kaydet simgesine dokun; sadece sen görürsün."
              : isMe
                ? "İlk anını paylaş, profilinde burada görünsün."
                : `${p.username} henüz bir şey paylaşmadı.`}
          </p>
          {isMe && tab !== "saved" && (
            <Link href={tab === "reels" ? routes.create("reels") : routes.create()} className="mt-5 inline-block font-semibold text-accent-text">
              {tab === "reels" ? "İlk reels'ini paylaş" : "İlk gönderini paylaş"}
            </Link>
          )}
        </div>
      )}
      </>
      )}
    </>
  );
}
