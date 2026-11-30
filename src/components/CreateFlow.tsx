"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, Camera, ImagePlus, X } from "lucide-react";
import { createPost, createStory, uploadMedia, videoDuration } from "@/lib/api";
import type { Uploaded } from "@/lib/types";
import { routes } from "@/lib/routes";

type Kind = "post" | "story" | "reel";
type Picked = { file: File; url: string; type: "image" | "video"; alt: string };

const KINDS: { id: Kind; label: string }[] = [
  { id: "post", label: "Gönderi" },
  { id: "story", label: "Hikâye" },
  { id: "reel", label: "Reels" },
];

const ACCEPT: Record<Kind, string> = {
  post: "image/*,video/mp4,video/quicktime,video/webm",
  story: "image/*,video/mp4,video/quicktime,video/webm",
  reel: "video/mp4,video/quicktime,video/webm",
};

const HINT: Record<Kind, string> = {
  post: "En fazla 10 fotoğraf ya da video seç.",
  story: "Bir fotoğraf ya da en fazla 60 saniyelik video seç. 24 saat görünür.",
  reel: "Dikey bir video seç (en fazla 50 MB).",
};

export function CreateFlow({ initialKind, username }: { initialKind: Kind; username: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const capId = useId();
  const locId = useId();

  useEffect(() => () => picked.forEach((p) => URL.revokeObjectURL(p.url)), [picked]);

  function onFiles(list: FileList | null) {
    setError(null);
    if (!list?.length) return;
    const max = kind === "post" ? 10 : 1;
    const files = Array.from(list).slice(0, max);
    if (kind === "reel" && !files[0].type.startsWith("video/")) {
      setError("Reels için bir video seçmelisin.");
      return;
    }
    setPicked(
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        type: file.type.startsWith("video/") ? "video" : "image",
        alt: "",
      })),
    );
  }

  function switchKind(k: Kind) {
    setKind(k);
    setPicked([]);
    setError(null);
  }

  async function share() {
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const uploaded: Uploaded[] = [];
      for (const [n, p] of picked.entries()) {
        const up = await uploadMedia(p.file, { onProgress: (f) => setProgress((n + f) / picked.length) });
        if (p.type === "video") up.durationMs = await videoDuration(p.file);
        uploaded.push({ ...up, alt: p.alt.trim() });
      }
      if (kind === "reel" && (uploaded.length !== 1 || uploaded[0].type !== "video"))
        throw new Error("Reels için tek bir video seç.");
      if (kind === "story") await createStory({ kind: "story", media: uploaded[0] });
      else await createPost({ kind, caption: caption.slice(0, 2200), location: location.slice(0, 80), media: uploaded });
      router.push(kind === "reel" ? "/reels" : kind === "story" ? "/" : routes.profile(username));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[470px] flex-col">
      <header className="safe-top sticky top-0 z-10 border-b border-line bg-bg">
        <div className="flex h-[52px] items-center px-1">
          {picked.length ? (
            <button type="button" onClick={() => setPicked([])} aria-label="Geri" className="grid size-11 place-items-center">
              <ArrowLeft size={26} />
            </button>
          ) : (
            <button type="button" onClick={() => router.back()} aria-label="Kapat" className="grid size-11 place-items-center">
              <X size={28} />
            </button>
          )}
          <h1 className="flex-1 text-center text-base font-bold">
            {picked.length ? (kind === "story" ? "Hikâyeye ekle" : "Yeni " + (kind === "reel" ? "reels" : "gönderi")) : "Oluştur"}
          </h1>
          {picked.length ? (
            <button
              type="button"
              onClick={share}
              disabled={busy}
              className="h-11 px-3 font-semibold text-accent-text disabled:opacity-50"
            >
              Paylaş
            </button>
          ) : (
            <span className="size-11" />
          )}
        </div>
        {busy && (
          <div
            role="progressbar"
            aria-label="Yükleniyor"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="h-0.5 bg-elev"
          >
            <div className="h-full bg-[var(--ring-b)] transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
      </header>

      {!picked.length ? (
        <>
          <div role="tablist" aria-label="Paylaşım türü" className="flex border-b border-line">
            {KINDS.map((k) => (
              <button
                key={k.id}
                role="tab"
                type="button"
                aria-selected={kind === k.id}
                onClick={() => switchKind(k.id)}
                className={`h-12 flex-1 text-[15px] font-semibold ${
                  kind === k.id ? "border-b-2 border-fg" : "text-muted"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 py-16 text-center">
            <ImagePlus size={72} strokeWidth={1} aria-hidden />
            <p className="text-xl">{kind === "reel" ? "Reels videonu seç" : "Fotoğraf ve videoları seç"}</p>
            <p className="max-w-[30ch] text-muted">{HINT[kind]}</p>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="mt-2 h-11 rounded-lg bg-accent px-5 font-semibold text-white hover:bg-accent-press"
            >
              Cihazdan seç
            </button>
            <input
              ref={input}
              type="file"
              accept={ACCEPT[kind]}
              multiple={kind === "post"}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => onFiles(e.target.files)}
            />
            <Link
              href="/sipsak"
              className="mt-6 flex items-center gap-2 rounded-lg border border-line px-4 py-3 text-left hover:bg-elev-2"
            >
              <Camera size={22} className="text-accent-text" />
              <span>
                <span className="block font-semibold">Şipşak çek</span>
                <span className="block text-[13px] text-muted">Sadece kamerayla, filtresiz, 24 saat</span>
              </span>
            </Link>
          </div>
        </>
      ) : (
        <div className="flex-1">
          <ul className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto p-3">
            {picked.map((p, i) => (
              <li
                key={p.url}
                className={`relative shrink-0 snap-center overflow-hidden rounded-md bg-elev ${
                  picked.length === 1 ? "w-full" : "w-[78%]"
                } ${kind === "post" ? "aspect-[4/5]" : "aspect-[9/16] max-h-[60dvh]"}`}
              >
                {p.type === "video" ? (
                  <video src={p.url} muted playsInline loop autoPlay className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.url} alt={`Seçilen görsel ${i + 1}`} className="h-full w-full object-cover" />
                )}
              </li>
            ))}
          </ul>

          {kind !== "story" && (
            <div className="space-y-0 border-t border-line">
              <label htmlFor={capId} className="sr-only">
                Açıklama
              </label>
              <textarea
                id={capId}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={2200}
                rows={3}
                placeholder="Bir açıklama yaz…"
                className="block w-full resize-none bg-transparent px-4 py-3 text-[15px] outline-none placeholder:text-muted"
              />
              <div className="border-t border-line">
                <label htmlFor={locId} className="sr-only">
                  Konum
                </label>
                <input
                  id={locId}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={80}
                  placeholder="Konum ekle"
                  className="h-12 w-full bg-transparent px-4 text-[15px] outline-none placeholder:text-muted"
                />
              </div>
            </div>
          )}

          {picked.some((p) => p.type === "image") && (
            <details className="border-t border-b border-line">
              <summary className="flex h-12 cursor-pointer items-center px-4 text-[15px]">Erişilebilirlik: alternatif metin</summary>
              <div className="space-y-3 px-4 pb-4">
                <p className="text-[13px] text-muted">Görme engelli arkadaşların için fotoğrafı kısaca anlat.</p>
                {picked.map((p, i) =>
                  p.type === "image" ? (
                    <input
                      key={p.url}
                      aria-label={`Görsel ${i + 1} için alternatif metin`}
                      value={p.alt}
                      onChange={(e) =>
                        setPicked((list) => list.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))
                      }
                      maxLength={300}
                      placeholder={`Görsel ${i + 1}: örn. Sahilde gün batımı, üç arkadaş`}
                      className="h-11 w-full rounded-md border border-line bg-elev-2 px-3 outline-none placeholder:text-muted focus:border-muted"
                    />
                  ) : null,
                )}
              </div>
            </details>
          )}

          <div className="p-4">
            <button
              type="button"
              onClick={share}
              disabled={busy}
              className="h-11 w-full rounded-lg bg-accent font-semibold text-white hover:bg-accent-press disabled:opacity-60"
            >
              {busy ? `Yükleniyor… %${Math.round(progress * 100)}` : kind === "story" ? "Hikâyende paylaş" : "Paylaş"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mx-4 mb-4 rounded-lg border border-like/40 px-4 py-3 text-center text-[13px] text-like">
          {error}
        </p>
      )}
    </div>
  );
}
