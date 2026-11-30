import type { Metadata, Viewport } from "next";
import { Kaushan_Script } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import { AuthProvider } from "@/lib/auth";
import { InstallGate } from "@/components/InstallGate";
import { asset } from "@/lib/routes";
import "./globals.css";

const wordmark = Kaushan_Script({
  variable: "--font-wordmark",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Zurna", template: "%s · Zurna" },
  description: "Arkadaşlarınla anı paylaş: gönderi, hikâye, reels, şipşak ve mesajlar.",
  applicationName: "Zurna",
  appleWebApp: { capable: true, title: "Zurna", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  manifest: asset("/manifest.webmanifest"),
  icons: { icon: asset("/icons/icon-192.png"), apple: asset("/icons/apple-touch-icon.png") },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${wordmark.variable} h-full antialiased`}>
      <body className="min-h-full">
        <InstallGate>
          <AuthProvider>{children}</AuthProvider>
        </InstallGate>
        <ServiceWorker />
      </body>
    </html>
  );
}
