"use client";

import { useState, useTransition } from "react";
import { requestFollow, toggleFollow } from "@/lib/api";

type State = "none" | "requested" | "following";

/**
 * Public account: Takip et ⇄ Takip ediliyor.
 * Private account: Takip et → İstek gönderildi (tap again to withdraw); the owner approves.
 */
export function FollowButton({
  userId,
  username,
  initial,
  isPrivate = false,
  requested = false,
  followsMe = false,
  className = "",
  onChange,
}: {
  userId: string;
  username: string;
  initial: boolean;
  isPrivate?: boolean;
  requested?: boolean;
  followsMe?: boolean;
  className?: string;
  onChange?: (state: State) => void;
}) {
  const [state, setState] = useState<State>(initial ? "following" : requested ? "requested" : "none");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  function toggle() {
    const prev = state;
    const next: State = state === "none" ? (isPrivate ? "requested" : "following") : "none";
    if (prev === "following" && isPrivate && !confirm(`${username} gizli bir hesap. Takipten çıkarsan gönderilerini görmek için yeniden istek göndermen gerekir.`))
      return;
    setState(next);
    setError(false);
    start(async () => {
      try {
        if (prev === "requested" || next === "requested") await requestFollow(userId, next === "requested");
        else await toggleFollow(userId, next === "following");
        onChange?.(next);
      } catch {
        setState(prev);
        setError(true);
      }
    });
  }

  const label =
    state === "following" ? "Takip ediliyor" : state === "requested" ? "İstek gönderildi" : followsMe ? "Sen de takip et" : "Takip et";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state !== "none"}
      aria-busy={pending}
      aria-label={error ? `${label}. İşlem başarısız oldu, tekrar dene.` : undefined}
      className={`h-9 rounded-lg px-4 text-sm font-semibold transition-colors ${
        state === "none" ? "bg-accent text-white hover:bg-accent-press" : "bg-elev text-fg hover:bg-line"
      } ${error ? "ring-2 ring-like" : ""} ${className}`}
    >
      {label}
    </button>
  );
}
