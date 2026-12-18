"use client";

/* CountUp — 0 → value over 1.2s ease-out, tabular-nums, triggers once when
   scrolled into view. prefers-reduced-motion → snaps to final value. */

import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export function CountUp({ value, decimals = 0, prefix = "", suffix = "", durationMs = 1200, className = "" }: CountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<string>(() => format(0, decimals));
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(format(value, decimals));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !startedRef.current) {
            startedRef.current = true;
            const start = performance.now();
            const tick = (now: number) => {
              const t = Math.min(1, (now - start) / durationMs);
              const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
              setDisplay(format(value * eased, decimals));
              if (t < 1) requestAnimationFrame(tick);
              else setDisplay(format(value, decimals));
            };
            requestAnimationFrame(tick);
            io.disconnect();
          }
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value, decimals, durationMs]);

  return (
    <span ref={ref} className={`wm-num ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

function format(n: number, decimals: number): string {
  return n.toLocaleString("en-KE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
