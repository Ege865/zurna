"use client";

import { useEffect } from "react";
import { asset } from "@/lib/routes";

/** Registers /sw.js so the app can be installed to the home screen and opens offline. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production" && !location.search.includes("sw=1")) return;
    navigator.serviceWorker.register(asset("/sw.js"), { scope: asset("/") || "/" }).catch(() => {});
  }, []);
  return null;
}
