"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ChevronLeft, LogOut, UserPlus } from "lucide-react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { addGroupMembers, friendlyError, getConversationInfo, getFollowList, leaveGroup, renameGroup } from "@/lib/api";
import { routes } from "@/lib/routes";
import { Avatar } from "@/components/Avatar";
import { GroupAvatar } from "@/components/GroupAvatar";
import { PeoplePicker } from "@/components/PeoplePicker";
import { ErrorState, Spinner } from "@/components/Gate";

export default function GroupInfoPage() {
  const viewer = useViewer();
  const router = useRouter();
  const id = useSearchParams().get("id") ?? "";
  const nameId = useId();
  const info = useLoad(() => getConversationInfo(id), [id]);
  const following = useLoad(() => getFollowList(viewer.id, "following"), [viewer.id]);
  const [name, setName] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const g = info.data;
  useEffect(() => {
    if (g && !g.isGroup) router.replace(routes.chat(id));
  }, [g, id, router]);

  if (info.error) return <ErrorState message={info.error} onRetry={info.reload} />;
  if (!g) return info.loading ? <Spinner /> : <ErrorState title="Grup bulunamadı" message="Bu gruptan çıkmış olabilirsin." />;
  if (!g.isGroup) return <Spinner />;
  const group = g;
  const currentName = name ?? group.name ?? "";

  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ kind: "ok", text: ok });
      info.reload();
    } catch (e) {
      setMsg({ kind: "err", text: friendlyError(e) });
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    if (!confirm(`"${group.name}" grubundan çıkmak istiyor musun? Mesajları artık göremezsin.`)) return;
    setBusy(true);
    try {
      await leaveGroup(id);
      router.replace(routes.inbox);
    } catch (e) {
      setMsg({ kind: "err", text: friendlyError(e) });
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-[470px] pb-10">
      <header className="safe-top sticky top-0 z-10 border-b border-line bg-bg">
        <div className="flex h-[52px] items-center gap-1 px-1">
          <Link href={routes.chat(id)} aria-label="Sohbete dön" className="grid size-11 place-items-center">
            <ChevronLeft size={30} strokeWidth={1.8} />
          </Link>
          <h1 className="flex-1 truncate text-base font-bold">Grup bilgisi</h1>
          <span className="size-11" />
        </div>
      </header>

      <div className="flex flex-col items-center px-4 pt-6 pb-4 text-center">
        <GroupAvatar members={group.members} size={88} />
        <p className="mt-3 text-xl font-bold">{group.name}</p>
        <p className="tabular text-muted">{group.members.length + 1} kişi</p>
      </div>

      {msg && (
        <p role={msg.kind === "err" ? "alert" : "status"} className={`px-4 pb-2 text-center text-[13px] ${msg.kind === "err" ? "text-like" : "text-muted"}`}>
          {msg.text}
        </p>
      )}

      <form
        className="border-t border-line px-4 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => renameGroup(id, currentName.trim()), "Grup adı güncellendi.");
        }}
      >
        <label htmlFor={nameId} className="mb-1.5 block font-semibold">
          Grup adı
        </label>
        <div className="flex gap-2">
          <input
            id={nameId}
            value={currentName}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-[15px] outline-none focus:border-muted"
          />
          <button
            type="submit"
            disabled={busy || !currentName.trim() || currentName.trim() === group.name}
            className="h-11 rounded-lg bg-elev px-4 font-semibold hover:bg-line disabled:opacity-40"
          >
            Kaydet
          </button>
        </div>
      </form>

      <section aria-labelledby="uyeler" className="border-t border-line">
        <div className="flex items-center justify-between px-4 pt-4 pb-1">
          <h2 id="uyeler" className="font-semibold">
            Üyeler
          </h2>
          <button
            type="button"
            onClick={() => setAdding((a) => !a)}
            aria-expanded={adding}
            className="flex h-11 items-center gap-1.5 font-semibold text-accent-text"
          >
            <UserPlus size={18} /> Kişi ekle
          </button>
        </div>

        {adding && (
          <div className="border-y border-line bg-elev-2 pb-3">
            {following.data ? (
              <PeoplePicker
                people={following.data}
                exclude={group.members.map((m) => m.id)}
                selected={selected}
                onToggle={(pid) =>
                  setSelected((s) => {
                    const n = new Set(s);
                    if (n.has(pid)) n.delete(pid);
                    else n.add(pid);
                    return n;
                  })
                }
              />
            ) : (
              <Spinner />
            )}
            <div className="px-4">
              <button
                type="button"
                disabled={busy || selected.size === 0}
                onClick={() =>
                  run(async () => {
                    await addGroupMembers(id, [...selected]);
                    setSelected(new Set());
                    setAdding(false);
                  }, "Kişiler gruba eklendi.")
                }
                className="h-11 w-full rounded-lg bg-accent font-semibold text-white hover:bg-accent-press disabled:opacity-50"
              >
                {selected.size ? `${selected.size} kişiyi ekle` : "Eklemek için kişi seç"}
              </button>
            </div>
          </div>
        )}

        <ul className="py-1">
          <li className="flex items-center gap-3 px-4 py-2">
            <Avatar src={viewer.avatar} username={viewer.username} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{viewer.username}</span>
              <span className="block truncate text-muted">Sen{group.createdBy === viewer.id ? " · Grubu kuran" : ""}</span>
            </span>
          </li>
          {group.members.map((m) => (
            <li key={m.id}>
              <Link href={routes.profile(m.username)} className="flex items-center gap-3 px-4 py-2 hover:bg-elev-2">
                <Avatar src={m.avatar} username={m.username} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.username}</span>
                  <span className="block truncate text-muted">
                    {m.name}
                    {group.createdBy === m.id ? " · Grubu kuran" : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-line px-4 pt-4">
        <button
          type="button"
          onClick={leave}
          disabled={busy}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line font-semibold text-like hover:bg-elev-2 disabled:opacity-50"
        >
          <LogOut size={18} /> Gruptan çık
        </button>
      </div>
    </div>
  );
}
