/** "3 dk", "5 sa", "2 g", "4 hf" — feed-style short relative time. */
export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 6e4);
  if (m < 1) return "şimdi";
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} sa`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} g`;
  const w = Math.floor(d / 7);
  if (w < 52) return `${w} hf`;
  return `${Math.floor(d / 365)} y`;
}

/** Long form for screen readers: "3 dakika önce". */
export function timeAgoLong(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 6e4);
  if (m < 1) return "az önce";
  if (m < 60) return `${m} dakika önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} saat önce`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

const nf = new Intl.NumberFormat("tr-TR");
/** 1234 → "1.234", 12500 → "12,5 B", 2_300_000 → "2,3 Mn" */
export function count(n: number): string {
  if (n < 10_000) return nf.format(n);
  if (n < 1_000_000) return `${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} B`;
  return `${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} Mn`;
}
