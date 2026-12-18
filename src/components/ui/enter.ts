import type { CSSProperties } from "react";

/** Stagger for the CSS `.wm-enter` entrance (fadeSlideUp, 80ms step — wm.css).
 *  Pure CSS: header content is visible on first paint without waiting for
 *  hydration (LCP-friendly); prefers-reduced-motion disables it in CSS. */
export function enterDelay(i: number): CSSProperties {
  return { ["--wm-enter-delay" as never]: `${i * 80}ms` } as CSSProperties;
}
