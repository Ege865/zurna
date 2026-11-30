"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Download, PlusSquare, Share } from "lucide-react";
import { asset } from "@/lib/routes";
import { Wordmark } from "./Wordmark";

/**
 * Looply is an app, not a website: in a normal browser tab the only thing shown is
 * "download the app". The full app runs once it is opened from the home screen
 * (display-mode: standalone). Local development skips the gate; add ?indir=1 to preview it.
 */

type Mode = "unknown" | "app" | "browser";

function readMode(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "app";
  // The KVKK notice must be readable by anyone, installed or not.
  if (/\/kvkk\/?$/.test(location.pathname)) return "app";
  const dev = process.env.NODE_ENV !== "production";
  if (dev && !location.search.includes("indir=1")) return "app";
  return "browser";
}

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function InstallGate({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore<Mode>(subscribe, readMode, () => "unknown");
  if (mode === "app") return <>{children}</>;
  if (mode === "unknown") return <Splash />;
  return <InstallScreen />;
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/icons/logo-rounded.png")} alt="" width={72} height={72} />
    </div>
  );
}

type Platform = "ios" | "android" | "desktop";
type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/Android/.test(ua)) return "android";
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return "ios";
  return "desktop";
}

function InstallScreen() {
  const [platform] = useState<Platform>(detectPlatform);
  const [prompt, setPrompt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIPEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setPrompt(null);
  }

  return (
    <main className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[420px] flex-col px-6">
      <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset("/icons/logo-rounded.png")}
          alt="Looply uygulama simgesi"
          width={96}
          height={96}
          className="rounded-[22px] shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
        />
        <h1 className="mt-5">
          <Wordmark className="!text-[2.75rem]" />
        </h1>
        <p className="mt-2 max-w-[28ch] text-[15px] text-muted">
          Arkadaşlarınla fotoğraf, hikâye, reels ve şipşak paylaş; mesajlaş.
        </p>

        {installed ? (
          <div role="status" className="mt-8 w-full rounded-2xl bg-elev-2 px-5 py-5">
            <p className="flex items-center justify-center gap-2 font-semibold">
              <Check size={20} className="text-accent-text" /> Looply yüklendi
            </p>
            <p className="mt-1 text-[14px] text-muted">Ana ekranındaki Looply simgesine dokunup uygulamayı aç.</p>
          </div>
        ) : prompt ? (
          <button
            type="button"
            onClick={install}
            className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[16px] font-semibold text-white hover:bg-accent-press"
          >
            <Download size={20} /> Uygulamayı indir
          </button>
        ) : (
          <Steps platform={platform} />
        )}
      </div>

      <p className="pb-6 text-center text-xs text-muted">
        Looply sadece uygulama olarak çalışır. Kayıt ve giriş uygulamanın içinde yapılır.
      </p>
    </main>
  );
}

function Steps({ platform }: { platform: Platform }) {
  if (platform === "ios") {
    return (
      <section aria-labelledby="ios-adim" className="mt-8 w-full text-left">
        <h2 id="ios-adim" className="text-center text-[17px] font-bold">
          Uygulamayı indir
        </h2>
        <ol className="mt-4 space-y-3">
          <Step n={1}>
            Alttaki <ShareIcon /> <b>Paylaş</b> düğmesine dokun. (Chrome kullanıyorsan adres çubuğundaki <ShareIcon /> simgesi.)
          </Step>
          <Step n={2}>
            Listeyi kaydırıp <PlusSquare size={17} className="inline -translate-y-px" aria-hidden /> <b>Ana Ekrana Ekle</b>&apos;ye dokun.
          </Step>
          <Step n={3}>
            Sağ üstteki <b>Ekle</b>&apos;ye dokun, sonra ana ekranındaki <b>Looply</b> simgesinden aç.
          </Step>
        </ol>
      </section>
    );
  }

  if (platform === "android") {
    return (
      <section aria-labelledby="and-adim" className="mt-8 w-full text-left">
        <h2 id="and-adim" className="text-center text-[17px] font-bold">
          Uygulamayı indir
        </h2>
        <ol className="mt-4 space-y-3">
          <Step n={1}>
            Chrome&apos;da sağ üstteki <b>⋮</b> menüsüne dokun.
          </Step>
          <Step n={2}>
            <b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>&apos;yi seç.
          </Step>
          <Step n={3}>
            <b>Yükle</b>&apos;ye dokun, sonra ana ekranındaki <b>Looply</b> simgesinden aç.
          </Step>
        </ol>
        <p className="mt-4 text-center text-[13px] text-muted">
          Düğme görünmüyorsa sayfayı Chrome ile açtığından emin ol.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="pc-adim" className="mt-8 w-full text-center">
      <h2 id="pc-adim" className="text-[17px] font-bold">
        Telefonundan aç
      </h2>
      <p className="mt-2 text-[14px] text-muted">
        Looply bir telefon uygulamasıdır. Bu adresi telefonunda Safari (iPhone) ya da Chrome (Android) ile açıp ana ekrana
        ekle.
      </p>
      <p className="mt-4 rounded-xl bg-elev-2 px-4 py-3 font-semibold break-all select-all">
        {typeof location !== "undefined" ? `${location.origin}${asset("/")}` : ""}
      </p>
      <p className="mt-3 text-[13px] text-muted">
        Bilgisayarda Chrome ya da Edge kullanıyorsan adres çubuğunun sağındaki yükleme simgesiyle de kurabilirsin.
      </p>
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-xl bg-elev-2 px-4 py-3 text-[15px] leading-snug">
      <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-white">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

function ShareIcon() {
  return <Share size={17} className="inline -translate-y-0.5 text-[#0a84ff]" aria-label="Paylaş simgesi" />;
}
