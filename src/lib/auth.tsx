"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isConfigured } from "./supabase";
import { getViewerProfile } from "./api";
import type { Viewer } from "./types";

type AuthState = {
  status: "loading" | "signedOut" | "signedIn";
  session: Session | null;
  viewer: Viewer | null;
  refreshViewer: () => Promise<void>;
};

const Ctx = createContext<AuthState>({ status: "loading", session: null, viewer: null, refreshViewer: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [status, setStatus] = useState<AuthState["status"]>(isConfigured ? "loading" : "signedOut");

  const loadViewer = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) {
      setViewer(null);
      setStatus("signedOut");
      return;
    }
    try {
      setViewer(await getViewerProfile(s.user.id));
    } catch {
      setViewer(null);
    }
    setStatus("signedIn");
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => loadViewer(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") loadViewer(s);
      else setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, [loadViewer]);

  const refreshViewer = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await loadViewer(data.session);
  }, [loadViewer]);

  return <Ctx.Provider value={{ status, session, viewer, refreshViewer }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** The signed-in viewer; only call inside <RequireAuth>. */
export function useViewer(): Viewer {
  const { viewer } = useAuth();
  if (!viewer) throw new Error("useViewer outside RequireAuth");
  return viewer;
}
