"use client";

/* App providers: TanStack Query (all server state) + WORKMO toast system.
   Phase-1 services are local async mocks — same query keys the API will use. */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

/* ------------------------------- toasts ---------------------------------- */

export type ToastVariant = "info" | "ok" | "warn" | "bad" | "sos" | "sim";

export interface ToastItem {
  id: number;
  variant: ToastVariant;
  title: string;
  body?: string;
}

interface ToastCtx {
  push: (t: Omit<ToastItem, "id">) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <Providers>");
  return ctx;
}

const VARIANT_ICON: Record<ToastVariant, string> = {
  info: "bi-info-circle-fill",
  ok: "bi-check-circle-fill",
  warn: "bi-exclamation-triangle-fill",
  bad: "bi-x-octagon-fill",
  sos: "bi-telephone-inbound-fill",
  sim: "bi-stars",
};

function ToastStack({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="wm-toast-stack" role="region" aria-label="Notifications" aria-live="polite">
      {items.slice(0, 4).map((t) => (
        <div key={t.id} className={`wm-toast wm-toast--${t.variant}`} role="status">
          <i className={`bi ${VARIANT_ICON[t.variant]} mt-1`} aria-hidden="true" style={{ color: "inherit" }} />
          <div className="flex-grow-1">
            <div className="wm-toast__title">{t.title}</div>
            {t.body ? <div className="wm-toast__body">{t.body}</div> : null}
          </div>
          <button type="button" className="wm-toast__close" aria-label="Dismiss notification" onClick={() => onDismiss(t.id)}>
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (t: Omit<ToastItem, "id">) => {
      idRef.current += 1;
      const id = idRef.current;
      setToasts((prev) => [...prev.slice(-3), { ...t, id }]); // cap at 4 visible
      timers.current.set(id, setTimeout(() => dismiss(id), 4000));
      return id;
    },
    [dismiss],
  );

  const toastCtx = useMemo<ToastCtx>(() => ({ push, dismiss }), [push, dismiss]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toastCtx}>
        {children}
        <ToastStack items={toasts} onDismiss={dismiss} />
      </ToastContext.Provider>
    </QueryClientProvider>
  );
}
