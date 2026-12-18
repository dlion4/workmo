"use client";

/* Reveal — scroll-reveal wrapper (IntersectionObserver, per build prompt).
   Stagger via --wm-stagger (60ms step, capped at 12). prefers-reduced-motion
   is handled in CSS (snap to visible). */

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** stagger index — delay = min(index, 11) * 60ms */
  index?: number;
  as?: "div" | "section" | "li" | "span";
  style?: CSSProperties;
}

export function Reveal({ children, className = "", index = 0, as, style }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("wm-reveal--in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("wm-reveal--in");
            io.unobserve(el);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Tag = (as ?? "div") as "div";
  return (
    <Tag
      ref={ref as never}
      className={`wm-reveal ${className}`}
      style={{ ["--wm-stagger" as never]: `${Math.min(index, 11) * 60}ms`, ...style } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
