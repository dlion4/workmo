// src/hooks/useToast.tsx — Bottom-end slide-in toast queue (≤4 visible, 4s auto-hide)
import React, { createContext, useCallback, useContext, useState } from "react";

export type ToastTone = "success" | "info" | "warning" | "danger";

interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  detail?: string;
}

interface ToastContextValue {
  pushToast: (tone: ToastTone, title: string, detail?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastTone, title: string, detail?: string) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, tone, title, detail }, ...prev].slice(0, 4));
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const iconFor = (tone: ToastTone) => {
    switch (tone) {
      case "success":
        return "bi-check-circle-fill text-success";
      case "warning":
        return "bi-exclamation-triangle-fill text-warning";
      case "danger":
        return "bi-x-octagon-fill text-danger";
      default:
        return "bi-info-circle-fill text-info";
    }
  };

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="wm-toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`wm-toast wm-toast--${toast.tone}`}
            role="status"
          >
            <i className={`bi ${iconFor(toast.tone)} fs-5 mt-1 flex-shrink-0`} />
            <div className="flex-grow-1 min-w-0">
              <div className="fw-semibold" style={{ fontSize: "0.875rem" }}>
                {toast.title}
              </div>
              {toast.detail && (
                <div className="text-white-50 mt-1" style={{ fontSize: "0.78rem" }}>
                  {toast.detail}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn-close btn-close-white btn-sm flex-shrink-0 mt-1"
              aria-label="Close notification"
              onClick={() => dismiss(toast.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
