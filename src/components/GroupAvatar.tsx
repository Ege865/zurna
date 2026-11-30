import { Users } from "lucide-react";
import type { Peer } from "@/lib/types";
import { Avatar } from "./Avatar";

/** Two overlapping member photos (or a group icon when there are none). */
export function GroupAvatar({ members, size = 56 }: { members: Pick<Peer, "username" | "avatar">[]; size?: number }) {
  const [a, b] = members;
  if (!a)
    return (
      <span className="grid shrink-0 place-items-center rounded-full bg-elev text-muted" style={{ width: size, height: size }}>
        <Users size={size * 0.45} strokeWidth={1.8} aria-hidden />
      </span>
    );
  if (!b) return <Avatar src={a.avatar} username={a.username} size={size} />;
  const small = Math.round(size * 0.72);
  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }} aria-hidden>
      <span className="absolute top-0 right-0">
        <Avatar src={a.avatar} username={a.username} size={small} />
      </span>
      <span className="absolute bottom-0 left-0 rounded-full ring-2 ring-bg">
        <Avatar src={b.avatar} username={b.username} size={small} />
      </span>
    </span>
  );
}
