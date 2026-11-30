"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { routes } from "@/lib/routes";

export function BackLink() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Geri"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(routes.home))}
      className="grid size-11 shrink-0 place-items-center"
    >
      <ChevronLeft size={30} strokeWidth={1.8} />
    </button>
  );
}
