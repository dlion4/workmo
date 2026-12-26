import { QueryClient } from "@tanstack/react-query";

/* Single QueryClient shared by the React provider and route loaders so
   loader-prefetched data lands in the same cache the hooks read. */
export function getQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });
}
