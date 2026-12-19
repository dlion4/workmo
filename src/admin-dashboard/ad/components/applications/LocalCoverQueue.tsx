import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ProgressRing } from "../shared/ProgressRing";
import { AppStatusChip } from "../shared/Badges";
import { kes, fmtShortDate } from "../../utils/format";

interface LocalCoverQueueProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const STATUS_TONE: Record<string, string> = {
  pending: "wm-chip--warning",
  disbursed: "wm-chip--success",
  rejected: "wm-chip--danger",
};

export function LocalCoverQueue({ onOpenOverlay }: LocalCoverQueueProps) {
  const { localCoverRequests, applications, can } = useAdminState();
  const [filter, setFilter] = useState<"all" | "pending" | "disbursed" | "rejected">("all");
  const canVerify = can("verify:applications");

  const list = localCoverRequests.filter((c) => filter === "all" || c.status === filter);
  const pendingCount = localCoverRequests.filter((c) => c.status === "pending").length;
  const disbursedTotal = localCoverRequests
    .filter((c) => c.status === "disbursed")
    .reduce((s, c) => s + (c.disbursedKes || 0), 0);

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Local first-month cover queue">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S6</span>
            Local First-Month-Cover Queue
            <span className="wm-chip wm-chip--warning">{pendingCount} pending</span>
            <span className="wm-chip wm-chip--slate">Disbursed to date: {kes(disbursedTotal)}</span>
          </h2>
          <p className="wm-section-sub">
            Comprehensive-details submissions for local jobs. Verify expense legitimacy, then approve &amp; disburse the first month (rent · transport · food) — requires 2FA + 4-eyes co-sign. Approved covers advance the linked application to <strong>Approved</strong>.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="wm-seg" role="group" aria-label="Filter local cover requests">
            {(["all", "pending", "disbursed", "rejected"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`wm-seg-btn text-capitalize ${filter === k ? "wm-seg-btn--active" : ""}`}
                onClick={() => setFilter(k)}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
        {list.map((c) => {
          const linkedApp = applications.find((a) => a.id === c.applicationId);
          const verified = c.factors.filter((f) => f.status === "verified").length;
          const rejected = c.factors.filter((f) => f.status === "rejected").length;
          const pct = c.factors.length ? (verified / c.factors.length) * 100 : 0;
          const ringColor = rejected ? "var(--brand-danger)" : verified === c.factors.length ? "var(--brand-success)" : "var(--brand-accent)";

          return (
            <div className="col" key={c.id}>
              <div className="wm-cover-card">
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{c.id}</span>
                    <span className={`wm-chip text-capitalize ${STATUS_TONE[c.status] || "wm-chip--slate"}`}>{c.status}</span>
                  </div>

                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div className="min-w-0">
                      <div className="fw-bold wm-fs-sm">{c.memberName}</div>
                      <div className="wm-fs-xs wm-text-tertiary">
                        <span className="wm-mono">{c.applicationId}</span> · {c.county}
                      </div>
                      <div className="wm-fs-xs wm-text-secondary mt-1">
                        {c.jobTitle} · {c.employerName}
                      </div>
                    </div>
                    <ProgressRing percentage={pct} size={42} strokeWidth={4} color={ringColor} />
                  </div>

                  <div className="d-flex align-items-end justify-content-between gap-2 mt-3">
                    <div>
                      <span className="wm-kv-label">First-month cover requested</span>
                      <div className="wm-mono fw-bold fs-6">{kes(c.requestedKes)}</div>
                    </div>
                    {linkedApp && (
                      <span className="wm-fs-xs text-end">
                        App: <AppStatusChip state={linkedApp.state} />
                      </span>
                    )}
                  </div>

                  <div className="wm-cover-breakdown mt-2 pt-2 border-top">
                    {c.breakdown.map((b) => (
                      <div key={b.item} className="d-flex justify-content-between gap-2 wm-fs-xs">
                        <span className="wm-text-secondary">{b.item}</span>
                        <span className="wm-mono fw-semibold">{kes(b.amountKes)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  {c.status !== "pending" && c.note && (
                    <div className="wm-fs-xs wm-text-tertiary mb-2">
                      <i className="bi bi-info-circle me-1" />
                      {c.note}{c.reviewedBy ? ` — ${c.reviewedBy}` : ""}
                    </div>
                  )}
                  <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                    <div className="wm-fs-xs wm-text-tertiary">
                      <div><strong className="wm-text-primary">{verified}/{c.factors.length}</strong> factors verified</div>
                      <div>{fmtShortDate(c.submittedAt)}</div>
                    </div>
                    <button
                      type="button"
                      className={`wm-btn wm-btn--sm ${c.status === "pending" && canVerify ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => onOpenOverlay("local-cover", { id: c.id })}
                    >
                      {c.status === "pending" && canVerify ? "Review & Decide" : "Open Request"} <i className="bi bi-arrow-right" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
