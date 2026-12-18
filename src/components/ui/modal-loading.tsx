/* Shown instantly while a lazily-loaded modal chunk is fetched on first open,
   so the trigger always responds visibly (quality bar §1). */

export function ModalLoading() {
  return (
    <div className="wm-modal-bg align-items-center" role="status" aria-live="polite">
      <div className="wm-card d-inline-flex align-items-center gap-2 py-2 px-3" style={{ height: "auto" }}>
        <span className="spinner-border spinner-border-sm text-primary" aria-hidden="true" />
        <span className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>
          Opening…
        </span>
      </div>
    </div>
  );
}
