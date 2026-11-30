"use client";

import { useState, useTransition } from "react";
import { toggleFollow } from "@/lib/api";

export function FollowButton({
  userId,
  username,
  initial,
  followsMe = false,
  variant = "button",
  className = "",
}: {
  userId: string;
  username: string;
  initial: boolean;
  followsMe?: boolean;
  variant?: "button" | "link";
  className?: string;
}) {
  const [following, setFollowing] = useState(initial);
  const [pending, start] = useTransition();

  function toggle() {
    const next = !following;
    setFollowing(next);
    start(async () => {
      try {
        await toggleFollow(userId, next);
      } catch {
        setFollowing(!next);
      }
    });
  }

  const label = following ? "Takip ediliyor" : followsMe ? "Sen de takip et" : "Takip et";

  if (variant === "link") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={following}
        aria-label={`${username}: ${label}`}
        className={`min-h-11 px-1 text-[13px] font-semibold ${following ? "text-fg" : "text-accent-text"} ${className}`}
      >
        {following ? "Takip ediliyor" : "Takip et"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={following}
      aria-busy={pending}
      className={`h-9 rounded-lg px-4 text-sm font-semibold transition-colors ${
        following ? "bg-elev text-fg hover:bg-line" : "bg-accent text-white hover:bg-accent-press"
      } ${className}`}
    >
      {label}
    </button>
  );
}
