import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Instant-feel navigation: prefetch route chunks + loader data on hover/focus
    // and for links entering the viewport.
    defaultPreload: "intent",
    defaultPreloadStaleTime: 30_000,
    defaultPreloadGcTime: 10 * 60_000,
    // Don't flash skeletons for sub-200ms navigations (warm cache hits).
    defaultPendingMs: 200,
    defaultPendingMinMs: 300,
    // Native-app page swaps where the View Transitions API is supported.
    defaultViewTransition: true,
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: NotFound,
  });

  // Dehydrates loader-prefetched queries into the SSR payload and hydrates
  // them on the client — first paint is fully populated, no refetch flash.
  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
