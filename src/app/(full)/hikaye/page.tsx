"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getStoryReels } from "@/lib/api";
import { routes } from "@/lib/routes";
import { StoryViewer } from "@/components/StoryViewer";
import { ErrorState, Spinner } from "@/components/Gate";

export default function StoryPage() {
  const viewer = useViewer();
  const router = useRouter();
  const userId = useSearchParams().get("k");
  const { data, error, reload } = useLoad(() => getStoryReels(), []);
  const start = data ? data.findIndex((r) => r.userId === userId) : -1;

  useEffect(() => {
    if (data && start < 0) router.replace(routes.home);
  }, [data, start, router]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data || start < 0) return <Spinner />;
  return <StoryViewer reels={data} startIndex={start} viewerId={viewer.id} />;
}
