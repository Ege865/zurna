"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { X } from "lucide-react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { createGroup, friendlyError, getFollowList } from "@/lib/api";
import { routes } from "@/lib/routes";
import { PeoplePicker } from "@/components/PeoplePicker";
import { ErrorState, Spinner } from "@/components/Gate";

export default function NewGroupPage() {
  const viewer = useViewer();
  const router = useRouter();
  const nameId = useId();
  const { data, error, reload } = useLoad(() => getFollowList(viewer.id, "following"), [viewer.id]);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const canCreate = name.trim().length > 0 && selected.size > 0 && !busy;

  async function create() {
    setBusy(true);
    setCreateError(null);
    try {
      const id = await createGroup(name.trim(), [...selected]);
      router.replace(routes.chat(id));
    } catch (e) {
      setCreateError(friendlyError(e));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-[470px]">
      <header className="safe-top sticky top-0 z-10 border-b border-line bg-bg">
        <div className="flex h-[52px] items-center px-1">
          <button type="button" onClick={() => router.back()} aria-label="Kapat" className="grid size-11 place-items-center">
            <X size={28} />
          </button>
          <h1 className="flex-1 text-center text-base font-bold">Yeni arkadaş grubu</h1>
          <button type="button" onClick={create} disabled={!canCreate} className="h-11 px-3 font-semibold text-accent-text disabled:opacity-40">
            Oluştur
          </button>
        </div>
      </header>

      <div className="border-b border-line px-4 py-3">
        <label htmlFor={nameId} className="mb-1.5 block font-semibold">
          Grup adı
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={50}
          placeholder="Örn. Kampüs ekibi"
          className="h-11 w-full rounded-lg border border-line bg-bg px-3 text-[15px] outline-none placeholder:text-muted focus:border-muted"
        />
        <p className="tabular mt-2 text-[13px] text-muted" aria-live="polite">
          {selected.size === 0 ? "Gruba eklemek için aşağıdan kişi seç." : `${selected.size} kişi seçildi`}
        </p>
        {createError && (
          <p role="alert" className="mt-2 text-[13px] text-like">
            {createError}
          </p>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Spinner />
      ) : (
        <PeoplePicker people={data} selected={selected} onToggle={toggle} />
      )}

      <div className="safe-bottom sticky bottom-0 border-t border-line bg-bg p-4">
        <button
          type="button"
          onClick={create}
          disabled={!canCreate}
          className="h-11 w-full rounded-lg bg-accent font-semibold text-white hover:bg-accent-press disabled:opacity-50"
        >
          {busy ? "Oluşturuluyor…" : "Grubu oluştur"}
        </button>
      </div>
    </div>
  );
}
