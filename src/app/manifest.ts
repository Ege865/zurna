import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Looply",
    short_name: "Looply",
    description: "Arkadaşlarınla anı paylaş: gönderi, hikâye, reels, şipşak ve mesajlar.",
    lang: "tr",
    id: `${base}/?uygulama=looply`,
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: `${base}/icons/icon-192.png?v=2`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icons/icon-512.png?v=2`, sizes: "512x512", type: "image/png" },
      { src: `${base}/icons/icon-maskable-512.png?v=2`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
