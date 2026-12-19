import { useAdminState } from "../../services/stateStore";

interface ConfigGateValue {
  pin: string;
  coSigner: string;
  reason: string;
}

interface ConfigGateProps {
  value: ConfigGateValue;
  onChange: (v: ConfigGateValue) => void;
  reasonLabel?: string;
}

/** Shared 2FA + 4-eyes + reason gate for every money-touching contract config change. */
export function ConfigGate({ value, onChange, reasonLabel = "Audit reason *" }: ConfigGateProps) {
  const { roleMeta } = useAdminState();

  return (
    <div className="wm-editor-gate">
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <span className="wm-chip wm-chip--warning"><i className="bi bi-shield-lock-fill" /> 2FA + 4-Eyes Gate</span>
        <span className="wm-fs-xs wm-text-warning">
          Contract config is money-touching: actor <strong>{roleMeta.actor}</strong> · IP <span className="wm-mono">102.215.78.19</span> · HMAC stamped
        </span>
      </div>
      <div>
        <label className="wm-label" htmlFor="wm-gate-reason">{reasonLabel}</label>
        <textarea
          id="wm-gate-reason"
          className="wm-textarea"
          rows={2}
          value={value.reason}
          onChange={(e) => onChange({ ...value, reason: e.target.value })}
          placeholder="Mandatory justification recorded in the immutable audit trail…"
        />
      </div>
      <div className="wm-editor-grid">
        <div>
          <label className="wm-label" htmlFor="wm-gate-cosigner">4-Eyes co-signing officer</label>
          <select
            id="wm-gate-cosigner"
            className="wm-form-select"
            value={value.coSigner}
            onChange={(e) => onChange({ ...value, coSigner: e.target.value })}
          >
            <option>Dr. Lilian Omolo (Finance Lead)</option>
            <option>Mercy Jepchumba (Compliance Admin)</option>
            <option>Davis Mwamburi (Super Admin)</option>
            <option>Zainab Rashid (SOS Ops Lead)</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="wm-gate-pin">2FA authorization PIN *</label>
          <input
            id="wm-gate-pin"
            type="password"
            maxLength={6}
            className="wm-input wm-input--pin"
            value={value.pin}
            onChange={(e) => onChange({ ...value, pin: e.target.value })}
            placeholder="••••••"
          />
        </div>
      </div>
    </div>
  );
}

export function validateGate(value: ConfigGateValue): string | null {
  if (value.reason.trim().length < 6) return "Provide an audit reason of at least 6 characters.";
  if (value.pin.trim().length < 4) return "Enter a valid 2FA authorization PIN (4–6 digits).";
  if (!value.coSigner) return "Select a 4-eyes co-signing officer.";
  return null;
}

export function useGateValidation() {
  const { addToast } = useAdminState();
  return (value: ConfigGateValue) => {
    const error = validateGate(value);
    if (error) {
      addToast("warning", "Guardrail Blocked Change", error);
      return false;
    }
    return true;
  };
}
