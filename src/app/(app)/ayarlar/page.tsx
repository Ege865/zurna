"use client";

import { useRouter } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { routes } from "@/lib/routes";
import { TopBar } from "@/components/TopBar";
import { EditProfileForm } from "@/components/EditProfileForm";

export default function SettingsPage() {
  const viewer = useViewer();
  const router = useRouter();

  async function logout() {
    await supabase.auth.signOut();
    router.replace(routes.login);
  }

  return (
    <>
      <TopBar title="Profili düzenle" back={routes.profile(viewer.username)} />
      <EditProfileForm viewer={viewer} />
      <div className="border-t border-line px-4 py-6">
        <button
          type="button"
          onClick={logout}
          className="h-11 w-full rounded-lg border border-line font-semibold text-like hover:bg-elev-2"
        >
          Çıkış yap
        </button>
        <p className="mt-6 text-center text-xs text-muted">Zurna · test sürümü</p>
      </div>
    </>
  );
}
