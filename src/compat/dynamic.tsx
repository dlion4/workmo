"use client";

/* Compatibility shim: next/dynamic → React.lazy + Suspense.
   `ssr: false` is ignored — Start SSRs everything; Suspense boundaries
   still give the same loading UX. */

import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;

interface DynamicOptions {
  ssr?: boolean;
  loading?: ComponentType;
}

export default function dynamic<P extends object>(
  loader: Loader<P>,
  options?: DynamicOptions
): LazyExoticComponent<ComponentType<P>> {
  const Lazy = lazy(async () => {
    const mod = await loader();
    return "default" in mod ? mod : { default: mod as ComponentType<P> };
  });
  const Loading = options?.loading ?? (() => null);
  const Wrapped = (props: P) => (
    <Suspense fallback={<Loading />}>
      <Lazy {...props} />
    </Suspense>
  );
  return Wrapped as unknown as LazyExoticComponent<ComponentType<P>>;
}
