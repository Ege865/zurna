import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Bu sayfa bulunamadı</h1>
        <p className="mx-auto mt-2 max-w-[34ch] text-muted">
          Bağlantı bozuk olabilir ya da içerik kaldırılmış olabilir.
        </p>
        <Link href="/" className="mt-5 inline-block font-semibold text-accent-text">
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
