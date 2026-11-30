"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/** Bottom sheet (phone) / centered panel (wide screens). Esc or backdrop tap closes. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Kapat" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="safe-bottom relative flex max-h-[82dvh] w-full max-w-[470px] flex-col rounded-t-2xl bg-bg text-fg shadow-[0_-8px_30px_rgb(0_0_0/0.2)] outline-none md:rounded-2xl"
      >
        <span aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-line md:hidden" />
        <h2 className="border-b border-line py-3 text-center text-[15px] font-bold">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
