import { useEffect } from "react";

/**
 * Mounts a page-scoped stylesheet into <head> on route enter
 * and removes it cleanly on route leave (workmoMO.md §2.2).
 */
export function usePageStyle(pageId: string, cssText: string) {
  useEffect(() => {
    const attr = `data-wm-page-style`;
    let el = document.head.querySelector(`style[${attr}="${pageId}"]`) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.setAttribute(attr, pageId);
      el.textContent = cssText;
      document.head.appendChild(el);
    }
    return () => {
      const existing = document.head.querySelector(`style[${attr}="${pageId}"]`);
      if (existing) existing.remove();
    };
  }, [pageId, cssText]);
}
