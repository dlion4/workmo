"use client";

/* MarketingNav — sticky top navbar for home pages (H-1 spec):
   [WORKMO] About · Company · Services · Jobs · Contracts · Contact · [Sign in] [Get started]
   Active route is highlighted via usePathname (aria-current="page"). */

import Link from "@/components/ui/wm-link";
import { usePathname } from "@/compat/navigation";
import { useEffect, useState } from "react";
import type { NavLink } from "@/types";

interface MarketingNavProps {
  links: NavLink[];
}

export function MarketingNav({ links }: MarketingNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={`wm-nav sticky-top${scrolled ? " wm-nav--scrolled" : ""}`} aria-label="Main navigation">
      <div className="container d-flex align-items-center gap-3 py-2">
        <Link href="/" className="wm-nav__brand" aria-label="WORKMO home">
          <span className="wm-nav__logo" aria-hidden="true">
            <i className="bi bi-briefcase-fill" />
          </span>
          <span className="wm-nav__word">WORKMO</span>
        </Link>

        <button
          type="button"
          className="wm-nav__toggler ms-auto d-lg-none"
          aria-expanded={open}
          aria-controls="wm-nav-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <i className={`bi ${open ? "bi-x-lg" : "bi-list"}`} aria-hidden="true" />
        </button>

        <div id="wm-nav-menu" className={`wm-nav__menu${open ? " wm-nav__menu--open" : ""}`}>
          <ul className="wm-nav__links">
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={active ? "is-active" : undefined}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="wm-nav__actions">
            <Link href="/auth/signin" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setOpen(false)}>
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" /> Sign in
            </Link>
            <Link href="/auth/signup" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setOpen(false)}>
              Get started <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
