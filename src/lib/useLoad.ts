"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { friendlyError } from "./api";

/** Runs an async loader on mount and whenever `deps` change; `reload` reruns it on demand. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loader = useRef(load);
  const run = useRef(0);

  useLayoutEffect(() => {
    loader.current = load;
  });

  const fetchNow = useCallback(() => {
    const n = ++run.current;
    loader
      .current()
      .then((v) => {
        if (n !== run.current) return;
        setData(v);
        setError(null);
      })
      .catch((e) => {
        if (n === run.current) setError(friendlyError(e));
      })
      .finally(() => {
        if (n === run.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchNow();
  }, [fetchNow]);

  return { data, error, loading, reload, setData };
}
