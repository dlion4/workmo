// src/pages/recruiter/command/sosModal.tsx — SOS protocol modal (always reachable from the topbar)
import { useToast } from "../../../hooks/useToast";
import { ModalShell } from "../../../components/shared/Overlays";

export function SosInfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pushToast } = useToast();
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      title="WORKMO Emergency & SOS Protocol"
      subtitle="Always reachable from every recruiter & worker dashboard."
      headerBadge={
        <span className="badge rounded-pill" style={{ background: "var(--brand-sos)", color: "#fff" }}>
          24/7 SOS
        </span>
      }
      footer={
        <>
          <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn-danger"
            onClick={() => {
              pushToast(
                "warning",
                "SIMULATED SOS test logged",
                "Real dispatch notifies SOS Ops, the assigned agent & consulate in Phase 2."
              );
              onClose();
            }}
          >
            <i className="bi bi-broadcast" />
            Test dispatch alert (SIM)
          </button>
        </>
      }
    >
      <div className="p-3 rounded-3 mb-3 border border-danger bg-danger bg-opacity-10 small">
        <strong>If a placed worker is in danger abroad:</strong> Tell them to press the crimson SOS button inside their
        Jobs or Finance dashboard. WORKMO dispatches local agent coordination, emergency-contact alerts and embassy
        reference support.
      </div>
      <div className="row g-2 small">
        <div className="col-6">
          <div className="wm-card-muted p-2 rounded">
            <div className="text-secondary">Kenya emergency line</div>
            <div className="fw-bold wm-tabular">+254 800 721 911 (Sim)</div>
          </div>
        </div>
        <div className="col-6">
          <div className="wm-card-muted p-2 rounded">
            <div className="text-secondary">Gulf desk WhatsApp</div>
            <div className="fw-bold wm-tabular">+966 50 000 0911 (Sim)</div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
