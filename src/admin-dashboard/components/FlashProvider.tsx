/**
 * Shared flash bus — admin overlays emit state deltas and table rows flash
 * via the token-layer .wm-flash-* animations.
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type FlashMap = Record<string, string>;
interface FlashCtx {
  flash: FlashMap;
  emit: (id: string, cls: "wm-flash-received" | "wm-flash-approved" | "wm-flash-posted" | "wm-flash-overdue") => void;
}

export const FlashContext = createContext<FlashCtx>({ flash: {}, emit: () => {} });

export function FlashProvider({ children }: { children: ReactNode }) {
  const [flash, setFlash] = useState<FlashMap>({});
  const emit = useCallback<FlashCtx["emit"]>((id, cls) => {
    setFlash((m) => ({ ...m, [id]: cls }));
    window.setTimeout(() => {
      setFlash((m) => {
        const n = { ...m };
        delete n[id];
        return n;
      });
    }, 1100);
  }, []);
  const value = useMemo(() => ({ flash, emit }), [flash, emit]);
  return <FlashContext.Provider value={value}>{children}</FlashContext.Provider>;
}

export function useFlash(): FlashCtx {
  return useContext(FlashContext);
}

export function useFlashClass(id: string): string {
  const { flash } = useFlash();
  return flash[id] ?? "";
}
