"use client";

import { Suspense } from "react";
import { RequireAuth, Spinner } from "@/components/Gate";

/** Full-screen surfaces (story viewer, camera, chat, create) — no tab bar. */
export default function FullLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <main className="min-h-dvh">
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </main>
    </RequireAuth>
  );
}
