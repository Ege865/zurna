"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { isConfigured } from "@/lib/supabase";
import { routes } from "@/lib/routes";

/** Renders children only for a signed-in user with a profile; otherwise sends them to sign-in. */
export function RequireAuth({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { status, viewer } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isConfigured && status === "signedOut") router.replace(routes.login);
  }, [status, router]);

  if (!isConfigured) return <SetupNotice />;
  if (status !== "signedIn") return <>{fallback ?? <Spinner />}</>;
  if (!viewer)
    return (
      <ErrorState
        title="Profilin yüklenemedi"
        message="Hesabın açık ama profil bilgisi gelmedi. Sayfayı yenile; düzelmezse çıkış yapıp tekrar gir."
        onRetry={() => location.reload()}
      />
    );
  return <>{children}</>;
}

export function Spinner({ label = "Yükleniyor" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid min-h-[50dvh] place-items-center">
      <span className="size-7 animate-spin rounded-full border-2 border-line border-t-[var(--ring-b)]" />
    </div>
  );
}

export function ErrorState({ title = "Yüklenemedi", message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="px-8 py-16 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-[34ch] text-muted">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-5 h-11 rounded-lg bg-elev px-5 font-semibold hover:bg-line">
          Tekrar dene
        </button>
      )}
    </div>
  );
}

function SetupNotice() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-[40ch] text-center">
        <h1 className="text-xl font-bold">Supabase bağlantısı eksik</h1>
        <p className="mt-2 text-muted">
          <code>.env.local</code> dosyasına <code>NEXT_PUBLIC_SUPABASE_URL</code> ve <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          değerlerini ekle, sonra uygulamayı yeniden başlat. Ayrıntılar README dosyasında.
        </p>
      </div>
    </main>
  );
}
