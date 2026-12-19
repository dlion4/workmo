import { useAdminState } from "../../services/stateStore";

export function ToastContainer() {
  const { toasts, removeToast } = useAdminState();
  if (!toasts.length) return null;

  const icons = {
    success: "bi-check-circle-fill wm-text-success",
    danger: "bi-exclamation-triangle-fill wm-text-sos",
    warning: "bi-shield-exclamation wm-text-warning",
    info: "bi-info-circle-fill wm-text-brand",
  };

  return (
    <div className="wm-toast-stack" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`wm-toast wm-toast--${t.type}`}>
          <i className={`bi ${icons[t.type]} fs-5 flex-shrink-0`} aria-hidden="true" />
          <div className="flex-grow-1 min-w-0">
            <div className="fw-bold wm-fs-sm wm-text-primary">{t.title}</div>
            <div className="wm-fs-xs wm-text-secondary mt-1">{t.message}</div>
          </div>
          <button
            type="button"
            className="wm-close-btn"
            onClick={() => removeToast(t.id)}
            aria-label="Dismiss notification"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      ))}
    </div>
  );
}
