"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { RequireAuth } from "@/components/Gate";
import { NavBar } from "@/components/NavBar";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getUnreadCount } from "@/lib/api";
import Loading from "./loading";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth fallback={<Loading />}>
      <div className="md:pl-[72px] xl:pl-[244px]">
        <main className="mx-auto min-h-dvh max-w-[470px] pb-[calc(50px+env(safe-area-inset-bottom))] md:pb-8">
          <Suspense fallback={<Loading />}>{children}</Suspense>
        </main>
        <Suspense fallback={null}>
          <Nav />
        </Suspense>
      </div>
    </RequireAuth>
  );
}

function Nav() {
  const viewer = useViewer();
  const path = usePathname();
  const { data: unread } = useLoad(() => getUnreadCount(), [path]);
  return <NavBar username={viewer.username} avatar={viewer.avatar} unread={unread ?? 0} />;
}
