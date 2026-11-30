"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteMyAccount, friendlyError } from "@/lib/api";
import { routes } from "@/lib/routes";
import { Sheet } from "./Sheet";

/** Permanent account deletion, confirmed by typing the username. */
export function DeleteAccount({ username }: { username: string }) {
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = typed.trim().toLowerCase() === username;

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount();
      router.replace(routes.signup);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg font-semibold text-like hover:bg-elev-2"
      >
        <Trash2 size={18} /> Hesabımı sil
      </button>
      <Sheet open={open} onClose={() => !busy && setOpen(false)} title="Hesabını sil">
        <div className="space-y-3 px-4 py-4">
          <p>
            Hesabın <b>kalıcı olarak</b> silinir: profilin, gönderilerin, reels&apos;lerin, hikâyelerin, yorumların, beğenilerin,
            takiplerin ve mesajların. Bu işlem <b>geri alınamaz</b>.
          </p>
          <label htmlFor={inputId} className="block text-[14px] text-muted">
            Onaylamak için kullanıcı adını yaz: <b className="text-fg">{username}</b>
          </label>
          <input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 w-full rounded-lg border border-line bg-bg px-3 text-[15px] outline-none focus:border-muted"
          />
          {error && (
            <p role="alert" className="text-[13px] text-like">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={remove}
            disabled={!ok || busy}
            className="h-11 w-full rounded-lg bg-like font-semibold text-white disabled:opacity-40"
          >
            {busy ? "Siliniyor…" : "Hesabımı kalıcı olarak sil"}
          </button>
          <button type="button" onClick={() => setOpen(false)} disabled={busy} className="h-11 w-full rounded-lg font-semibold hover:bg-elev-2">
            Vazgeç
          </button>
        </div>
      </Sheet>
    </>
  );
}
