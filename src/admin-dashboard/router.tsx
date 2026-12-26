"use client";

// Next App Router adapter for the original admin build's TanStack navigation API.
import NextLink from "@/compat/link";
import { usePathname, useRouter, useSearchParams } from "@/compat/navigation";
import { useCallback, type ComponentProps, type ReactNode } from "react";

type SearchObject = object;
const currentSearch = (params: URLSearchParams): SearchObject => Object.fromEntries(params.entries());
function hrefFor(path: string, search?: SearchObject) {
  if (!search) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function Link({ to, search, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { to: string; search?: SearchObject }) {
  return <NextLink href={hrefFor(to, search)} {...props} />;
}

export function useNavigate() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return useCallback((input: { to: string; search?: SearchObject | ((previous: SearchObject) => SearchObject); replace?: boolean }) => {
    const path = input.to === "." || input.to === "" ? pathname : input.to;
    const search = typeof input.search === "function" ? input.search(currentSearch(new URLSearchParams(params.toString()))) : input.search;
    const url = hrefFor(path, search);
    if (input.replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  }, [params, pathname, router]);
}

export function useSearch(_options?: { from?: string; strict?: boolean }): SearchObject {
  const params = useSearchParams();
  return currentSearch(new URLSearchParams(params.toString()));
}

export function useLocation() {
  const pathname = usePathname();
  const params = useSearchParams();
  const searchStr = params.toString();
  return { pathname, search: currentSearch(new URLSearchParams(searchStr)), searchStr: searchStr ? `?${searchStr}` : "" };
}

export function useRouterState<T>({ select }: { select: (state: { location: { pathname: string; searchStr: string } }) => T }): T {
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  return select({ location: { pathname, searchStr: search ? `?${search}` : "" } });
}

export function Outlet({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
