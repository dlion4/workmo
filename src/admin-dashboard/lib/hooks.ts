import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@/admin-dashboard/router";
import type { AdSearch } from "./types";

/** prefers-reduced-motion — snap count-ups & disable JS-driven animation. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fn = () => setReduced(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return reduced;
}

/** Count-up KPI numbers — 1.2s ease-out, tabular-nums, snaps under reduced motion. */
export function useCountUp(target: number, duration = 1200): number {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(reduced ? target : 0);
  const prev = useRef(0);
  useEffect(() => {
    if (reduced) {
      setValue(target);
      prev.current = target;
      return;
    }
    const from = prev.current;
    prev.current = target;
    if (from === target) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (target - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);
  return value;
}

/**
 * Page-scoped CSS lifecycle — mount a <style> on route enter, remove on leave.
 * Stylesheets are imported with ?inline (bundled, zero network).
 */
export function usePageStyle(id: string, css: string): void {
  useEffect(() => {
    const el = document.createElement("style");
    el.id = `page-style-${id}`;
    el.textContent = css;
    document.head.appendChild(el);
    return () => {
      document.getElementById(`page-style-${id}`)?.remove();
    };
  }, [id, css]);
}

/** Overlay deep-link helpers — open(patch) merges, close(keys) strips. */
export function useOverlayNav() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      open(patch: Partial<AdSearch>) {
        void navigate({
          to: ".",
          search: (p: Record<string, unknown>) => ({ ...(p as AdSearch), ...patch }),
        });
      },
      close(...keys: (keyof AdSearch)[]) {
        void navigate({
          to: ".",
          search: (p: Record<string, unknown>) => {
            const n = { ...(p as AdSearch) };
            keys.forEach((k) => delete n[k]);
            return n;
          },
        });
      },
      replace(patch: Partial<AdSearch>) {
        void navigate({
          to: ".",
          search: (p: Record<string, unknown>) => ({ ...(p as AdSearch), ...patch }),
          replace: true,
        });
      },
    }),
    [navigate]
  );
}

/** Lock body scroll while any overlay is open. */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/** Escape-key handler for overlays. */
export function useEscape(active: boolean, onEscape: () => void): void {
  useEffect(() => {
    if (!active) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [active, onEscape]);
}
