"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth, useViewer } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { friendlyError, setPrivate } from "@/lib/api";
import { getTheme, setTheme, type Theme } from "@/lib/theme";
import { disablePush, enablePush, getPushState, type PushState } from "@/lib/push";
import { routes } from "@/lib/routes";
import { TopBar } from "@/components/TopBar";
import { EditProfileForm } from "@/components/EditProfileForm";
import { SwitchRow } from "@/components/Switch";
import { DeleteAccount } from "@/components/DeleteAccount";

export default function SettingsPage() {
  const viewer = useViewer();
  const { refreshViewer } = useAuth();
  const router = useRouter();
  const [isPrivate, setIsPrivate] = useState(viewer.isPrivate);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [push, setPush] = useState<PushState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    getPushState().then(setPush).catch(() => setPush("unsupported"));
  }, []);

  async function changePush(next: boolean) {
    setPushBusy(true);
    setPushError(null);
    try {
      setPush(next ? await enablePush() : await disablePush());
    } catch (e) {
      setPushError((e as Error).message || "Bildirim ayarı değiştirilemedi.");
    } finally {
      setPushBusy(false);
    }
  }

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

      <section aria-labelledby="bildirim" className="border-b border-line py-2">
        <h2 id="bildirim" className="px-4 pt-2 text-[13px] font-semibold text-muted">
          Bildirimler
        </h2>
        {push === "needs-install" ? (
          <p className="px-4 py-3 text-[14px] text-muted">
            iPhone&apos;da bildirim almak için Looply&apos;yi ana ekrana ekleyip oradan açman gerekir.
          </p>
        ) : push === "unsupported" ? (
          <p className="px-4 py-3 text-[14px] text-muted">Bu cihaz ya da tarayıcı bildirimleri desteklemiyor.</p>
        ) : (
          <SwitchRow
            label="Mesaj bildirimleri"
            description={
              push === "denied"
                ? "Bildirimlere izin verilmemiş. Telefonunun Ayarlar → Bildirimler bölümünden Looply'ye izin ver."
                : "Biri sana ya da grubuna mesaj attığında bu cihaza bildirim gelir."
            }
            checked={push === "on"}
            disabled={pushBusy || push === null || push === "denied"}
            onChange={changePush}
          />
        )}
        {pushError && (
          <p role="alert" className="px-4 pb-2 text-[13px] text-like">
            {pushError}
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

      <section aria-labelledby="hesap" className="border-t border-line py-2">
        <h2 id="hesap" className="px-4 pt-2 pb-1 text-[13px] font-semibold text-muted">
          Hesap ve gizlilik
        </h2>
        <Link href={routes.blocked} className="flex h-12 items-center justify-between px-4 text-[15px] hover:bg-elev-2">
          Engellenen hesaplar <ChevronRight size={18} className="text-muted" aria-hidden />
        </Link>
        <Link href={routes.kvkk} className="flex h-12 items-center justify-between px-4 text-[15px] hover:bg-elev-2">
          KVKK aydınlatma metni <ChevronRight size={18} className="text-muted" aria-hidden />
        </Link>
      </section>

      <div className="space-y-2 border-t border-line px-4 py-6">
        <button
          type="button"
          onClick={logout}
          className="h-11 w-full rounded-lg border border-line font-semibold hover:bg-elev-2"
        >
          Çıkış yap
        </button>
        <DeleteAccount username={viewer.username} />
        <p className="pt-4 text-center text-xs text-muted">Looply · test sürümü</p>
      </div>
    </>
  );
}
