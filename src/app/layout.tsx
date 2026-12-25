import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./globals.css";
import "@/styles/sidebar-kit.css";
import "@/styles/header-kit.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "WORKMO — Work now. Pay later. Go further.",
    template: "%s · WORKMO",
  },
  description:
    "WORKMO is Kenya's Work-Now-Pay-Later jobs & finance platform. We cover your upfront job costs — visa, passport, medical, air ticket, training — and you repay once you're earning. Jobs abroad (Gulf, Europe, USA, Japan, Canada) and local, 5+ financing contracts, wallet, virtual account, loans and 24/7 SOS.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1565D8",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-bs-theme="light">
      <head>
        {/* used on every page: Inter 400 (body) + Sora 800 (nav wordmark, h1) */}
        <link rel="preload" href="/fonts/Inter-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/Sora-800.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
