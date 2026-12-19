// src/pages/recruiter/recruits/InviteQrBox.tsx — Deterministic vector QR & copyable signup URL box
import { buildInviteUrl } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";

export function InviteQrBox({
  referralCode,
  leadId,
  leadName,
}: {
  referralCode: string;
  leadId?: string;
  leadName?: string;
}) {
  const { pushToast } = useToast();
  const url = buildInviteUrl(referralCode, leadId);

  const seed = `${referralCode}-${leadId ?? "open"}`;
  let hash = 5381;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 33) ^ seed.charCodeAt(i);
  }
  const bits: { x: number; y: number }[] = [];
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      const inFinder =
        (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (inFinder) continue;
      const v = Math.abs(Math.imul(hash ^ (x * 73 + y * 139), 2654435761)) % 7;
      if (v < 3) bits.push({ x, y });
    }
  }

  return (
    <div className="wm-card-muted p-3 rounded-3 text-center">
      <div
        className="d-inline-block p-2 rounded-3 border bg-white mb-2"
        style={{ borderColor: "var(--border-subtle)" }}
        aria-label={`QR signup link for ${leadName ?? referralCode}`}
      >
        <svg width="136" height="136" viewBox="0 0 21 21" style={{ display: "block" }}>
          <rect x="0" y="0" width="7" height="7" fill="var(--brand-navy)" />
          <rect x="1" y="1" width="5" height="5" fill="var(--bs-white)" />
          <rect x="2" y="2" width="3" height="3" fill="var(--brand-navy)" />

          <rect x="14" y="0" width="7" height="7" fill="var(--brand-navy)" />
          <rect x="15" y="1" width="5" height="5" fill="var(--bs-white)" />
          <rect x="16" y="2" width="3" height="3" fill="var(--brand-navy)" />

          <rect x="0" y="14" width="7" height="7" fill="var(--brand-navy)" />
          <rect x="1" y="15" width="5" height="5" fill="var(--bs-white)" />
          <rect x="2" y="16" width="3" height="3" fill="var(--brand-navy)" />

          {bits.map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={b.y}
              width="1"
              height="1"
              fill={i % 19 === 0 ? "var(--brand-accent)" : "var(--brand-navy)"}
            />
          ))}
        </svg>
      </div>
      <div className="fw-bold small wm-tabular" style={{ color: "var(--brand-primary)" }}>
        {referralCode}
        {leadId ? ` · ${leadId}` : ""}
      </div>
      <div
        className="text-secondary mt-1 text-truncate px-2"
        style={{ fontSize: "0.72rem" }}
        title={url}
      >
        {url}
      </div>
      <button
        type="button"
        className="wm-btn wm-btn-secondary wm-btn-sm mt-2"
        onClick={() => {
          navigator.clipboard?.writeText(url).catch(() => {});
          pushToast("success", "Invite link copied", url);
        }}
      >
        <i className="bi bi-clipboard-check" />
        Copy Signup Link
      </button>
    </div>
  );
}
