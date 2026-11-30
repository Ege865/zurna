"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, useViewer } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { friendlyError, setPrivate } from "@/lib/api";
import { getTheme, setTheme, type Theme } from "@/lib/theme";
import { routes } from "@/lib/routes";
import { TopBar } from "@/components/TopBar";
import { EditProfileForm } from "@/components/EditProfileForm";
import { SwitchRow } from "@/components/Switch";

export default function SettingsPage() {
  const viewer = useViewer();
  const { refreshViewer } = useAuth();
  const router = useRouter();
  const [isPrivate, setIsPrivate] = useState(viewer.isPrivate);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<Theme>(getTheme);

  async function changePrivacy(next: boolean) {
    if (!next && !confirm("Hesabını herkese açık yaparsan bekleyen bütün takip istekleri onaylanır ve herkes gönderilerini görebilir.")) return;
    setIsPrivate(next);
    setSavingPrivacy(true);
    setPrivacyError(null);
    try {
      await setPrivate(next);
      await refreshViewer();
    } catch (e) {
      setIsPrivate(!next);
      setPrivacyError(friendlyError(e));
    } finally {
      setSavingPrivacy(false);
    }
  }

  function changeTheme(next: Theme) {
    setTheme(next);
    setThemeState(next);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace(routes.login);
  }

  return (
    <>
      <TopBar title="Ayarlar" back={routes.profile(viewer.username)} />

      <section aria-labelledby="gizlilik" className="border-b border-line py-2">
        <h2 id="gizlilik" className="px-4 pt-2 text-[13px] font-semibold text-muted">
          Hesap gizliliği
        </h2>
        <SwitchRow
          label="Gizli hesap"
          description={
            isPrivate
              ? "Seni sadece onayladığın kişiler takip edebilir. Gönderilerini, reels'lerini ve hikâyelerini sadece takipçilerin görür."
              : "Hesabın herkese açık. Herkes seni takip edebilir ve gönderilerini görebilir."
          }
          checked={isPrivate}
          disabled={savingPrivacy}
          onChange={changePrivacy}
        />
        {privacyError && (
          <p role="alert" className="px-4 pb-2 text-[13px] text-like">
            {privacyError}
          </p>
        )}
      </section>

      <section aria-labelledby="gorunum" className="border-b border-line py-2">
        <h2 id="gorunum" className="px-4 pt-2 text-[13px] font-semibold text-muted">
          Görünüm
        </h2>
        <div role="radiogroup" aria-labelledby="gorunum" className="mx-4 my-3 grid grid-cols-2 gap-1 rounded-xl bg-elev p-1">
          {(
            [
              { id: "light", label: "Gündüz" },
              { id: "dark", label: "Gece" },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={theme === o.id}
              onClick={() => changeTheme(o.id)}
              className={`h-10 rounded-lg text-[15px] font-semibold transition-colors ${
                theme === o.id ? "bg-bg shadow-[0_1px_3px_rgb(0_0_0/0.15)]" : "text-muted"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p className="px-4 pb-2 text-[13px] text-muted">Seçimin bu cihazda saklanır.</p>
      </section>

      <section aria-labelledby="profil-baslik">
        <h2 id="profil-baslik" className="px-4 pt-4 text-[13px] font-semibold text-muted">
          Profili düzenle
        </h2>
        <EditProfileForm viewer={viewer} />
      </section>

      <div className="border-t border-line px-4 py-6">
        <button
          type="button"
          onClick={logout}
          className="h-11 w-full rounded-lg border border-line font-semibold text-like hover:bg-elev-2"
        >
          Çıkış yap
        </button>
        <p className="mt-6 text-center text-xs text-muted">Looply · test sürümü</p>
      </div>
    </>
  );
}
