import type { Metadata, Viewport } from "next";
import { Kaushan_Script } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import { AuthProvider } from "@/lib/auth";
import { InstallGate } from "@/components/InstallGate";
import { themeBootScript } from "@/lib/theme";
import { asset } from "@/lib/routes";
import "./globals.css";

const wordmark = Kaushan_Script({
  variable: "--font-wordmark",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Looply", template: "%s · Looply" },
  description: "Arkadaşlarınla anı paylaş: gönderi, hikâye, reels, şipşak ve mesajlar.",
  applicationName: "Looply",
  appleWebApp: { capable: true, title: "Looply", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  manifest: asset("/manifest.webmanifest?v=looply-2"),
  icons: { icon: asset("/icons/icon-192.png?v=2"), apple: asset("/icons/apple-touch-icon.png?v=2") },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${wordmark.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full">
        <InstallGate>
          <AuthProvider>{children}</AuthProvider>
        </InstallGate>
        <ServiceWorker />
      </body>
    </html>
  );
}
