"use client";

// The archive uses TanStack Router; the host application uses Next's router.
// This adapter preserves its links and URL-backed overlays without installing
// a second history owner or replacing the existing routes.
import NextLink from "@/compat/link";
import { usePathname, useRouter, useSearchParams } from "@/compat/navigation";
import { useCallback, type ComponentProps } from "react";

type Search = Record<string, string | undefined>;
function url(to: string, search?: Search) {
  if (!search) return to;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value !== undefined) params.set(key, value);
  const query = params.toString();
  return query ? `${to}?${query}` : to;
}
export function Link({ to, search, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { to: string; search?: Search }) {
  return <NextLink href={url(to, search)} {...props} />;
}
export function useNavigate() {
  const router = useRouter();
  return useCallback(({ to, search, replace }: { to: string; search?: Search; replace?: boolean }) => {
    const href = url(to, search);
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }, [router]);
}
export function useRouterState<T>({ select }: { select: (state: { location: { pathname: string; searchStr: string } }) => T }): T {
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  return select({ location: { pathname, searchStr: search ? `?${search}` : "" } });
}
