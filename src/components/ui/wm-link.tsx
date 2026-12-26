"use client";

/* Link — drop-in for next/link without viewport/hover prefetch.
   Viewport (and hover) prefetch preloads every linked route's page-scoped
   stylesheet; when the user doesn't navigate, Chrome reports each one as
   "preloaded but not used" (quality bar §4: zero console warnings). We prefetch
   on POINTER-DOWN instead — the user is committing to the click, so the
   preloaded CSS is consumed immediately and navigation still gets a head start. */

import NextLink from "@/compat/link";
import { useRouter } from "@/compat/navigation";
import type { ComponentProps } from "react";

type LinkProps = ComponentProps<typeof NextLink>;

export default function Link({ href, prefetch = false, onMouseDown, onTouchStart, ...rest }: LinkProps) {
  const router = useRouter();
  const intent = () => {
    if (typeof href === "string" && href.startsWith("/")) router.prefetch(href);
  };
  return (
    <NextLink
      href={href}
      prefetch={prefetch}
      onMouseDown={(e) => {
        intent();
        onMouseDown?.(e);
      }}
      onTouchStart={(e) => {
        intent();
        onTouchStart?.(e);
      }}
      {...rest}
    />
  );
}
