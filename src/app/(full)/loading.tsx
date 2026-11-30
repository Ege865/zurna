export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Yükleniyor" className="grid min-h-dvh place-items-center">
      <span className="size-7 animate-spin rounded-full border-2 border-line border-t-[var(--ring-b)]" />
    </div>
  );
}
