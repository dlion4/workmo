import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

export type ToastTone = "info" | "success" | "warning" | "danger";

interface ToastValue {
  message: string;
  tone: ToastTone;
  id: number;
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastValue | null>(null);
  const idRef = useRef(0);

  const notify = useCallback((message: string, tone: ToastTone = "info") => {
    idRef.current += 1;
    setToast({ message, tone, id: idRef.current });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="wm-toast-stack" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              className={`wm-toast wm-toast--${toast.tone}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              role={toast.tone === "danger" ? "alert" : "status"}
            >
              <i className={`wm-toast__icon bi ${toast.tone === "success" ? "bi-check-circle-fill" : toast.tone === "warning" ? "bi-exclamation-triangle-fill" : toast.tone === "danger" ? "bi-x-circle-fill" : "bi-info-circle-fill"}`} aria-hidden="true" />
              <span className="flex-grow-1">{toast.message}</span>
              <button className="btn-close btn-sm" aria-label="Dismiss notification" onClick={() => setToast(null)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider.");
  return value;
}