"use client";

/* Compatibility shim: next/link API → TanStack Router Link.
   Accepts `href` (Next style) or `to` (TanStack style). External URLs,
   hashes, mailto/tel render as plain anchors. */

import { Link as TSRLink } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

type TSRProps = ComponentProps<typeof TSRLink>;

export interface CompatLinkProps
  extends Omit<ComponentProps<"a">, "href" | "to" | "search"> {
  href?: string;
  to?: string;
  search?: unknown;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  prefetch?: boolean | "intent" | "viewport" | "render";
  locale?: string;
  passHref?: boolean;
  legacyBehavior?: boolean;
  as?: string;
  children?: ReactNode;
}

function splitHref(href: string) {
  const hashIndex = href.indexOf("#");
  const hash = hashIndex >= 0 ? href.slice(hashIndex + 1) : undefined;
  const withoutHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const qIndex = withoutHash.indexOf("?");
  const path = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const qs = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : "";
  const search = qs
    ? Object.fromEntries(new URLSearchParams(qs).entries())
    : undefined;
  return { path, search, hash };
}

function isExternal(href: string) {
  return /^(https?:|mailto:|tel:|sms:|ftp:)/i.test(href) || href.startsWith("//");
}

export default function Link({
  href,
  to,
  search,
  replace,
  scroll,
  shallow: _shallow,
  prefetch,
  locale: _locale,
  passHref: _passHref,
  legacyBehavior: _legacyBehavior,
  as: _as,
  children,
  ...rest
}: CompatLinkProps) {
  const target = href ?? to ?? "";

  if (!target || target === "#" || isExternal(target)) {
    return (
      <a href={target || undefined} {...rest}>
        {children}
      </a>
    );
  }

  const parsed = splitHref(target);
  const prefetchProp =
    prefetch === true ? "viewport" : prefetch === false ? false : prefetch;

  return (
    <TSRLink
      to={parsed.path as never}
      search={(search ?? parsed.search) as never}
      hash={parsed.hash}
      replace={replace}
      resetScroll={scroll === false ? false : undefined}
      preload={prefetchProp as never}
      {...(rest as object)}
    >
      {children}
    </TSRLink>
  );
}
