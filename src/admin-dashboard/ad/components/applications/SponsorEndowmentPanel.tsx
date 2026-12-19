import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ProgressRing } from "../shared/ProgressRing";
import { AppStatusChip } from "../shared/Badges";
import { kes, fmtShortDate } from "../../utils/format";

interface SponsorEndowmentPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const STATUS_TONE: Record<string, string> = {
  pending: "wm-chip--warning",
  approved: "wm-chip--success",
  rejected: "wm-chip--danger",
};

export function SponsorEndowmentPanel({ onOpenOverlay }: SponsorEndowmentPanelProps) {
  const { sponsorCases, applications, can } = useAdminState();
  const [filter, setFilter] = useState<"all" | "sponsored" | "endowment">("all");
  const canVerify = can("verify:applications");

  const list = sponsorCases.filter((c) => filter === "all" || c.kind === filter);
  const pendingCount = sponsorCases.filter((c) => c.status === "pending").length;
  const endowmentPending = sponsorCases.filter((c) => c.kind === "endowment" && c.status === "pending").length;
  const sponsorPending = sponsorCases.filter((c) => c.kind === "sponsored" && c.status === "pending").length;

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Sponsor and endowment review">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S7</span>
            Sponsor / Endowment Review
            <span className="wm-chip wm-chip--warning">{pendingCount} pending</span>
            <span className="wm-chip wm-chip--secondary">{sponsorPending} sponsor</span>
            <span className="wm-chip wm-chip--purple">{endowmentPending} endowment</span>
          </h2>
          <p className="wm-section-sub">
            Third-party legitimacy checks (Sponsored) and need/eligibility audits (Endowment). Approval requires 2FA + co-sign and advances the linked application to <strong>Approved</strong>.
          </p>
        </div>
        <div className="wm-seg" role="group" aria-label="Filter sponsor and endowment cases">
          {(["all", "sponsored", "endowment"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`wm-seg-btn text-capitalize ${filter === k ? "wm-seg-btn--active" : ""}`}
              onClick={() => setFilter(k)}
            >
              {k === "all" ? "All cases" : k}
            </button>
          ))}
        </div>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
        {list.map((sc) => {
          const linkedApp = applications.find((a) => a.id === sc.applicationId);
          const crit = sc.endowmentCriteria || [];
          const met = crit.filter((c) => c.met === true).length;
          const pendingCrit = crit.filter((c) => c.met === null).length;
          const failedCrit = crit.filter((c) => c.met === false).length;
          const pct = crit.length ? (met / crit.length) * 100 : 0;
          const isEndowment = sc.kind === "endowment";

          return (
            <div className="col" key={sc.id}>
              <div className={`wm-case-card wm-case-card--${sc.kind} ${sc.status === "approved" ? "wm-case-card--approved" : sc.status === "rejected" ? "wm-case-card--rejected" : ""}`}>
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                    <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{sc.id}</span>
                    <div className="d-flex align-items-center gap-1">
                      <span className={`wm-chip ${isEndowment ? "wm-chip--purple" : "wm-chip--secondary"}`}>
                        {isEndowment ? "Endowment" : "Sponsored"}
                      </span>
                      <span className={`wm-chip text-capitalize ${STATUS_TONE[sc.status] || "wm-chip--slate"}`}>{sc.status}</span>
                    </div>
                  </div>

                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div className="min-w-0">
                      <div className="fw-bold wm-fs-sm">{sc.memberName}</div>
                      <div className="wm-fs-xs wm-text-tertiary">
                        <span className="wm-mono">{sc.applicationId}</span> · {fmtShortDate(sc.submittedAt)}
                      </div>
                      {linkedApp && (
                        <div className="wm-fs-xs mt-1">Application: <AppStatusChip state={linkedApp.state} /></div>
                      )}
                    </div>
                    {isEndowment && (
                      <ProgressRing
                        percentage={pct}
                        size={42}
                        strokeWidth={4}
                        color={failedCrit ? "var(--brand-danger)" : pendingCrit ? "var(--brand-accent)" : "var(--brand-success)"}
                      />
                    )}
                  </div>

                  {isEndowment ? (
                    <div className="mt-3">
                      <div className="wm-kv-label">Household income &amp; vulnerability</div>
                      <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                        <span className="wm-mono fw-bold wm-fs-sm">{kes(sc.householdIncomeKes || 0)}/mo</span>
                        <span className="wm-chip wm-chip--sq wm-chip--purple">Score {sc.vulnerabilityScore ?? "—"}/100</span>
                      </div>
                      <div className="d-flex flex-column gap-1">
                        {crit.map((c) => (
                          <div key={c.criterion} className="d-flex align-items-start gap-2 wm-fs-xs">
                            <i
                              className={`bi ${
                                c.met === true ? "bi-check-circle-fill wm-text-success" : c.met === false ? "bi-x-circle-fill wm-text-sos" : "bi-clock-history wm-text-warning"
                              } mt-1`}
                              aria-hidden="true"
                            />
                            <span className="wm-text-secondary">{c.criterion}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <div className="wm-kv-label">Sponsor commitment</div>
                      <div className="fw-semibold wm-fs-sm">{sc.sponsorName || "—"}</div>
                      <div className="wm-fs-xs wm-text-tertiary">
                        {sc.sponsorType || "Third-party"} · {sc.sponsorRegNo || "No registration on file"}
                      </div>
                      <div className="d-flex align-items-center gap-2 mt-2 flex-wrap">
                        <span className="wm-mono fw-bold wm-fs-sm">{kes(sc.sponsorCommitmentKes || 0)}</span>
                        <span className={`wm-chip ${sc.sponsorVerified ? "wm-chip--success" : "wm-chip--warning"}`}>
                          <i className={`bi ${sc.sponsorVerified ? "bi-patch-check-fill" : "bi-hourglass-split"}`} />
                          {sc.sponsorVerified ? "Sponsor verified" : "Verification pending"}
                        </span>
                      </div>
                      {sc.sponsorEvidence && (
                        <div className="wm-fs-xs wm-text-secondary mt-2">
                          <i className="bi bi-paperclip me-1" />{sc.sponsorEvidence}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  {sc.status !== "pending" && sc.note && (
                    <div className="wm-fs-xs wm-text-tertiary mb-2">
                      <i className="bi bi-info-circle me-1" />
                      {sc.note}{sc.reviewedBy ? ` — ${sc.reviewedBy}` : ""}
                    </div>
                  )}
                  <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                    <span className="wm-fs-xs wm-text-tertiary">
                      {isEndowment ? `${met}/${crit.length} criteria met` : `Pending items: ${sc.sponsorVerified ? 0 : 1}`}
                    </span>
                    <button
                      type="button"
                      className={`wm-btn wm-btn--sm ${sc.status === "pending" && canVerify ? "wm-btn--purple" : "wm-btn--outline"}`}
                      onClick={() => onOpenOverlay("sponsor-case", { id: sc.id })}
                    >
                      {sc.status === "pending" && canVerify ? "Review Case" : "Open Case"} <i className="bi bi-arrow-right" />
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
