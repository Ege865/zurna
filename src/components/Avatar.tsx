import { Camera } from "lucide-react";

type Ring = "none" | "unseen" | "seen";

/**
 * Round avatar. `ring` draws the story ring (ember gradient when unseen, grey when seen).
 * `sipsak` adds the small camera badge used for şipşak moments.
 */
export function Avatar({
  src,
  username,
  size = 32,
  ring = "none",
  sipsak = false,
}: {
  src: string | null;
  username: string;
  size?: number;
  ring?: Ring;
  sipsak?: boolean;
}) {
  const pad = ring === "none" ? 0 : size >= 56 ? 3 : 2;
  const gap = ring === "none" ? 0 : size >= 56 ? 3 : 2;
  const inner = size - (pad + gap) * 2;
  const initial = username.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/g, "").charAt(0).toUpperCase() || "?";

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center rounded-full ${
        ring === "unseen" ? "story-ring" : ""
      }`}
      style={{
        width: size,
        height: size,
        padding: pad,
        background: ring === "seen" ? "var(--seen)" : undefined,
      }}
    >
      <span
        className="grid place-items-center overflow-hidden rounded-full bg-bg"
        style={{ width: size - pad * 2, height: size - pad * 2 }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            width={inner}
            height={inner}
            className="rounded-full object-cover"
            style={{ width: inner, height: inner }}
          />
        ) : (
          <span
            aria-hidden
            className="grid place-items-center rounded-full bg-elev font-semibold text-muted"
            style={{ width: inner, height: inner, fontSize: Math.max(11, inner * 0.4) }}
          >
            {initial}
          </span>
        )}
      </span>
      {sipsak && (
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 grid place-items-center rounded-full border-2 border-bg bg-accent text-white"
          style={{ width: Math.max(18, size * 0.32), height: Math.max(18, size * 0.32) }}
        >
          <Camera size={Math.max(10, size * 0.17)} strokeWidth={2.5} />
        </span>
      )}
    </span>
  );
}
