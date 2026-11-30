"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCcw, RotateCcw, X, Zap } from "lucide-react";
import { createStory, uploadMedia } from "@/lib/api";

type Phase = "starting" | "live" | "review" | "sending" | "denied" | "unsupported";

/**
 * Şipşak: in-app camera only. No gallery, no filters. The shot goes to followers for 24 hours.
 */
export function SipsakCamera() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [phase, setPhase] = useState<Phase>("starting");
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [flash, setFlash] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  const start = useCallback(async (mode: "user" | "environment") => {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase("unsupported");
      return;
    }
    setPhase("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1440 }, height: { ideal: 1920 } },
        audio: false,
      });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
      }
      setPhase("live");
    } catch (e) {
      setPhase((e as DOMException)?.name === "NotAllowedError" ? "denied" : "unsupported");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    start(facing);
    return stop;
  }, [facing, start]);

  function capture() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    // Portrait 3:4 crop from the live frame.
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const targetRatio = 3 / 4;
    let sw = vw;
    let sh = vh;
    if (vw / vh > targetRatio) sw = vh * targetRatio;
    else sh = vw / targetRatio;
    c.width = Math.round(sw);
    c.height = Math.round(sh);
    const ctx = c.getContext("2d")!;
    if (facing === "user") {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    setFlash((f) => f + 1);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        setShot({ blob, url: URL.createObjectURL(blob) });
        setPhase("review");
        stop();
      },
      "image/jpeg",
      0.9,
    );
  }

  function retake() {
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
    setError(null);
    start(facing);
  }

  async function send() {
    if (!shot) return;
    setPhase("sending");
    setError(null);
    try {
      const up = await uploadMedia(shot.blob);
      await createStory({ kind: "sipsak", media: { ...up, alt: "Şipşak fotoğrafı" } });
      router.push("/");
    } catch (e) {
      setError((e as Error).message);
      setPhase("review");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <header className="safe-top flex items-center justify-between px-2 pt-1">
        <button type="button" onClick={() => router.back()} aria-label="Kapat" className="grid size-11 place-items-center">
          <X size={28} />
        </button>
        <h1 className="flex items-center gap-1.5 text-base font-semibold">
          <Zap size={16} className="text-[var(--ring-a)]" fill="currentColor" /> Şipşak
        </h1>
        <span className="size-11" />
      </header>

      <div className="relative mx-auto mt-2 w-full max-w-[480px] flex-1 overflow-hidden rounded-2xl bg-neutral-900">
        <video
          ref={video}
          playsInline
          muted
          aria-label="Kamera görüntüsü"
          className={`absolute inset-0 h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""} ${
            phase === "review" || phase === "sending" ? "invisible" : ""
          }`}
        />
        {shot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="Çektiğin şipşak" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {flash > 0 && <span key={flash} aria-hidden className="shutter-flash absolute inset-0 bg-white" />}

        {(phase === "denied" || phase === "unsupported") && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center">
            <div>
              <p className="text-lg font-semibold">
                {phase === "denied" ? "Kamera izni gerekiyor" : "Kamera açılamadı"}
              </p>
              <p className="mt-2 text-sm text-white/75">
                {phase === "denied"
                  ? "Şipşak sadece kamerayla çekilir. Tarayıcı ayarlarından bu siteye kamera izni ver."
                  : "Kamera için güvenli bağlantı (https) ve kamera destekleyen bir tarayıcı gerekiyor."}
              </p>
              <button
                type="button"
                onClick={() => start(facing)}
                className="mt-5 h-11 rounded-lg bg-white px-5 font-semibold text-black"
              >
                Tekrar dene
              </button>
            </div>
          </div>
        )}
        {phase === "starting" && (
          <div aria-live="polite" className="absolute inset-0 grid place-items-center text-sm text-white/75">
            Kamera açılıyor…
          </div>
        )}
      </div>

      <p className="px-6 pt-3 text-center text-[13px] text-white/75">
        Galeri yok, filtre yok. Takipçilerin 24 saat boyunca görür.
      </p>

      <div className="safe-bottom flex h-32 items-center justify-center gap-10 px-6">
        {phase === "review" || phase === "sending" ? (
          <>
            <button
              type="button"
              onClick={retake}
              disabled={phase === "sending"}
              className="flex h-12 items-center gap-2 rounded-full bg-white/15 px-5 font-semibold disabled:opacity-50"
            >
              <RotateCcw size={18} /> Tekrar çek
            </button>
            <button
              type="button"
              onClick={send}
              disabled={phase === "sending"}
              className="h-12 rounded-full bg-accent px-6 font-semibold disabled:opacity-70"
            >
              {phase === "sending" ? "Paylaşılıyor…" : "Paylaş"}
            </button>
          </>
        ) : (
          <>
            <span className="size-12" />
            <button
              type="button"
              onClick={capture}
              disabled={phase !== "live"}
              aria-label="Fotoğraf çek"
              className="grid size-[76px] place-items-center rounded-full border-4 border-white disabled:opacity-40"
            >
              <span className="size-[60px] rounded-full bg-white transition-transform active:scale-90" />
            </button>
            <button
              type="button"
              onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
              aria-label={facing === "user" ? "Arka kameraya geç" : "Ön kameraya geç"}
              className="grid size-12 place-items-center rounded-full bg-white/15"
            >
              <RefreshCcw size={22} />
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="absolute inset-x-4 bottom-36 rounded-lg bg-like px-4 py-3 text-center text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
