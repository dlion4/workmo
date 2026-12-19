// src/components/shared/CountUpKes.tsx — Smooth KES count-up (tabular-nums, snaps under prefers-reduced-motion)
import { useEffect, useRef, useState } from "react";
import { kes } from "../../data/format";

export function CountUpKes({
  value,
  durationMs = 900,
  className = "",
  prefix = "",
}: {
  value: number;
  durationMs?: number;
  className?: string;
  prefix?: string;
}) {
  const prevRef = useRef<number>(value);
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      prevRef.current = value;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setDisplay(value);
      return;
    }

    const from = prevRef.current === value ? 0 : prevRef.current;
    const to = value;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevRef.current = to;
    };
  }, [value, durationMs]);

  return (
    <span className={`wm-tabular ${className}`}>
      {prefix}
      {kes(display)}
    </span>
  );
}
