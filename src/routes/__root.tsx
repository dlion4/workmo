import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@/styles/globals.css";
import "@/styles/sidebar-kit.css";
import "@/styles/header-kit.css";

import {
  Outlet,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { Providers } from "@/components/providers";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#1565D8" },
      {
        title: "WORKMO — Work now. Pay later. Go further.",
      },
      {
        name: "description",
        content:
          "WORKMO is Kenya's Work-Now-Pay-Later jobs & finance platform. We cover your upfront job costs — visa, passport, medical, air ticket, training — and you repay once you're earning. Jobs abroad (Gulf, Europe, USA, Japan, Canada) and local, 5+ financing contracts, wallet, virtual account, loans and 24/7 SOS.",
      },
    ],
    links: [
      // used on every page: Inter 400 (body) + Sora 800 (nav wordmark, h1)
      {
        rel: "preload",
        href: "/fonts/Inter-400.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/Sora-800.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <RootDocument>
      <Providers client={queryClient}>
        <Outlet />
      </Providers>
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-bs-theme="light">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
