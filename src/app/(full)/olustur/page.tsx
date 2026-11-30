"use client";

import { useSearchParams } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { CreateFlow } from "@/components/CreateFlow";

export default function CreatePage() {
  const viewer = useViewer();
  const tur = useSearchParams().get("tur");
  const kind = tur === "hikaye" ? "story" : tur === "reels" ? "reel" : "post";
  return <CreateFlow key={kind} initialKind={kind} username={viewer.username} />;
}
