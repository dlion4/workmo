"use client";

/* Compatibility shim: next/navigation API → TanStack Router.
   Covers: useRouter (push/replace/back/forward/refresh/prefetch),
   usePathname, useSearchParams, useParams, notFound. */

import {
  useRouter as useTSRRouter,
  useRouterState,
  useSearch,
  useParams as useTSRParams,
  notFound as tsrNotFound,
  redirect as tsrRedirect,
} from "@tanstack/react-router";
import { useMemo } from "react";

function toNavInput(url: string) {
  const hashIndex = url.indexOf("#");
  const hash = hashIndex >= 0 ? url.slice(hashIndex + 1) : undefined;
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const qIndex = withoutHash.indexOf("?");
  const to = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const qs = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : "";
  const search = qs
    ? Object.fromEntries(new URLSearchParams(qs).entries())
    : undefined;
  return { to, search, hash } as { to: string; search?: Record<string, string>; hash?: string };
}

export function useRouter() {
  const router = useTSRRouter();
  return useMemo(
    () => ({
      push: (url: string, _opts?: unknown) => router.navigate({ ...toNavInput(url) } as never),
      replace: (url: string, _opts?: unknown) =>
        router.navigate({ ...toNavInput(url), replace: true } as never),
      back: () => router.history.back(),
      forward: () => router.history.forward(),
      refresh: () => router.invalidate(),
      prefetch: (url: string, _opts?: unknown) => router.preloadRoute({ to: url } as never),
    }),
    [router]
  );
}

export function usePathname(): string {
  return useRouterState({ select: (s) => s.location.pathname });
}

export function useSearchParams(): URLSearchParams {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  return useMemo(
    () =>
      new URLSearchParams(
        Object.entries(search).map(([k, v]) => [k, String(v)])
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(search)]
  );
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  return useTSRParams({ strict: false } as never) as T;
}

export function notFound(): never {
  throw tsrNotFound();
}

export function redirect(url: string): never {
  const input = toNavInput(url);
  throw tsrRedirect({ href: url } as never);
}
