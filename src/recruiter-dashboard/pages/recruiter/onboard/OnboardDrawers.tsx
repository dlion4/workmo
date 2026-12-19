// src/pages/recruiter/onboard/OnboardDrawers.tsx — All 4 deep-linkable detail drawers for R-1
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ELIGIBILITY_RULES, KIT_MATERIALS } from "../../../data/mockRecruiter";
import { fmtDate, kes, relativeTime } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import { recruiterService } from "../../../services/recruiterService";
import type {
  ChangeRequestRecord,
  DraftSnapshot,
  OnboardingDraft,
  RecruitLead,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import {
  LeadStatusChip,
  MoneyBadge,
  RegionBadge,
  SimulatedBadge,
} from "../../../components/shared/ChipsAndBadges";
import { ActionsMenu, DataTable } from "../../../components/shared/DataTable";

export function OnboardDrawers({
  activeDrawer,
  activeKitId,
  onSelectKitId,
  onClose,
  draft,
  onUpdateDraft,
  snapshots,
  changeRequests,
  onJumpToStep,
  onOpenChangeRequest,
}: {
  activeDrawer: string;
  activeKitId: string;
  onSelectKitId: (id: string) => void;
  onClose: () => void;
  draft: OnboardingDraft;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  snapshots: DraftSnapshot[];
  changeRequests: ChangeRequestRecord[];
  onJumpToStep: (step: number) => void;
  onOpenChangeRequest: () => void;
}) {
  const { pushToast } = useToast();
  const [eligTab, setEligTab] = useState(ELIGIBILITY_RULES[0].region);
  const [historyTab, setHistoryTab] = useState<"snapshots" | "requests" | "checklist">("snapshots");
  const [selectedLead, setSelectedLead] = useState<RecruitLead | null>(null);

  const recruitsQuery = useQuery({
    queryKey: ["sample-recruits"],
    queryFn: () => recruiterService.listRecruits(),
    enabled: activeDrawer === "sample-recruits",
  });

  const activeKit =
    KIT_MATERIALS.find((k) => k.id === activeKitId) ?? KIT_MATERIALS[0];

  const activeElig =
    ELIGIBILITY_RULES.find((r) => r.region === eligTab) ?? ELIGIBILITY_RULES[0];

  const recruitColumns = useMemo<
    (ColumnDef<RecruitLead, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "name",
        header: "Recruit",
        meta: { label: "Recruit" },
        cell: ({ row }) => (
          <div>
            <div className="fw-semibold">{row.original.name}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
              {row.original.id} · {row.original.county}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "targetRegion",
        header: "Region",
        meta: { label: "Region" },
        cell: ({ row }) => <RegionBadge region={row.original.targetRegion} />,
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => <LeadStatusChip status={row.original.status} />,
      },
      {
        accessorKey: "commissionKes",
        header: "Earned / Proj",
        meta: { label: "Earned / Proj", numeric: true },
        cell: ({ row }) =>
          row.original.commissioned ? (
            <MoneyBadge amount={row.original.commissionKes} tone="positive" />
          ) : (
            <span className="small text-secondary wm-tabular">
              Proj {kes(row.original.projectedKes)}
            </span>
          ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const lead = row.original;
          return (
            <ActionsMenu
              ariaLabel={`Actions for ${lead.name}`}
              items={[
                {
                  label: "Inspect status trail",
                  icon: "bi-diagram-2",
                  tone: "primary",
                  onClick: () => setSelectedLead(lead),
                },
                {
                  label: "Copy follow-up pitch",
                  icon: "bi-clipboard",
                  onClick: () => {
                    navigator.clipboard
                      ?.writeText(
                        `Hi ${lead.name.split(" ")[0]}, checking in on your WORKMO ${lead.targetRole} application via ${draft.referralCode}.`
                      )
                      .catch(() => {});
                    pushToast("success", "Follow-up message copied", `Personalized for ${lead.name}.`);
                  },
                },
                {
                  label: "Simulate WhatsApp nudge",
                  icon: "bi-whatsapp",
                  note: "SIMULATED · Phase 2 API",
                  onClick: () =>
                    pushToast(
                      "info",
                      "SIMULATED WhatsApp queued",
                      `Follow-up scheduled for ${lead.name} (${lead.phone}).`
                    ),
                },
                {
                  label: "View payout rule",
                  icon: "bi-cash-coin",
                  onClick: () =>
                    pushToast(
                      "info",
                      lead.status === "solid" ? "Commission vested!" : "Awaiting 'solid' status",
                      lead.status === "solid"
                        ? `${lead.name} turned solid → ${kes(500)} credited.`
                        : "Admin/Employer Feed advances status; recruiter sees & follows up."
                    ),
                },
              ]}
            />
          );
        },
      },
    ],
    [draft.referralCode, pushToast]
  );

  return (
    <>
      {/* Drawer 1: Recruitment Kit Asset Preview */}
      <Drawer
        open={activeDrawer === "kit-preview"}
        onClose={onClose}
        title="Recruitment Kit Preview"
        subtitle="Review authentic field scripts and posters stamped with your invite code."
        wide
        headerBadge={<SimulatedBadge label="Stamped Preview" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const stamped = activeKit.previewContent.replace(/\{\{REF_CODE\}\}/g, draft.referralCode);
                navigator.clipboard?.writeText(stamped).catch(() => {});
                pushToast("success", "Stamped content copied", activeKit.title);
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Text
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              onClick={() => {
                const next = draft.reviewedKitIds.includes(activeKit.id)
                  ? draft.reviewedKitIds
                  : [...draft.reviewedKitIds, activeKit.id];
                onUpdateDraft({ reviewedKitIds: next });
                pushToast("success", "Asset marked reviewed", activeKit.title);
                onClose();
              }}
            >
              <i className="bi bi-check2-circle" />
              Mark Reviewed & Close
            </button>
          </>
        }
      >
        <div className="wm-tabs mb-3">
          {KIT_MATERIALS.map((kit) => (
            <button
              key={kit.id}
              type="button"
              className={`wm-tab-btn ${kit.id === activeKit.id ? "is-active" : ""}`}
              onClick={() => onSelectKitId(kit.id)}
            >
              {draft.reviewedKitIds.includes(kit.id) && (
                <i className="bi bi-check-circle-fill text-success me-1" />
              )}
              {kit.category.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <h6 className="fw-bold mb-0">{activeKit.title}</h6>
          <span className="text-secondary small">
            {activeKit.format} · {activeKit.language} · Updated {fmtDate(activeKit.updatedAt)}
          </span>
        </div>
        <p className="text-secondary small mb-3">{activeKit.summary}</p>

        <div className="wm-card-muted p-4 rounded-3 border mb-3" style={{ whiteSpace: "pre-line", lineHeight: 1.7 }}>
          {activeKit.previewContent.replace(/\{\{REF_CODE\}\}/g, draft.referralCode)}
        </div>

        <div className="small text-secondary d-flex align-items-center gap-2">
          <i className="bi bi-info-circle text-primary" />
          Placeholder <code>{`{{REF_CODE}}`}</code> automatically resolves to your live code <strong>{draft.referralCode}</strong>.
        </div>
      </Drawer>

      {/* Drawer 2: Abroad & Local Eligibility Cheatsheet */}
      <Drawer
        open={activeDrawer === "eligibility"}
        onClose={onClose}
        title="Destination Eligibility Guide"
        subtitle="Quick field reference for advising prospective workers honestly."
        wide
      >
        <div className="wm-tabs mb-3">
          {ELIGIBILITY_RULES.map((rule) => (
            <button
              key={rule.region}
              type="button"
              className={`wm-tab-btn ${rule.region === eligTab ? "is-active" : ""}`}
              onClick={() => setEligTab(rule.region)}
            >
              {rule.label.split(" ")[0]}
            </button>
          ))}
        </div>

        <div className="wm-card p-3 p-md-4 mb-3">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
            <RegionBadge region={activeElig.region} />
            <span className="small fw-semibold text-secondary">
              Typical timeline: {activeElig.typicalTimeline}
            </span>
          </div>
          <h5 className="fw-bold mb-1">{activeElig.label}</h5>
          <p className="text-secondary small mb-3">{activeElig.notes}</p>

          <div className="row g-2 small mb-3">
            <div className="col-6">
              <div className="wm-card-muted p-2 rounded">
                <div className="text-secondary">Minimum Age</div>
                <div className="fw-bold">{activeElig.minAge}+ years</div>
              </div>
            </div>
            <div className="col-6">
              <div className="wm-card-muted p-2 rounded">
                <div className="text-secondary">Indicative Salary</div>
                <div className="fw-bold wm-tabular">{activeElig.salaryBandKes}</div>
              </div>
            </div>
          </div>

          <h6 className="fw-bold small text-uppercase text-secondary mb-2">Required Documents</h6>
          <ul className="list-unstyled small d-flex flex-column gap-2 mb-3">
            {activeElig.requiredDocs.map((doc) => (
              <li key={doc} className="d-flex align-items-center gap-2">
                <i className="bi bi-check-square-fill text-primary" />
                {doc}
              </li>
            ))}
          </ul>

          <h6 className="fw-bold small text-uppercase text-secondary mb-2">Eligible Financing Contracts</h6>
          <div className="d-flex flex-wrap gap-2">
            {activeElig.contractEligible.map((c) => (
              <span
                key={c}
                className="wm-chip"
                style={{ background: "var(--brand-accent-soft)", color: "#8A5300", borderColor: "rgba(255,176,32,0.4)" }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Drawer 3: Draft History, Snapshots & Change Requests */}
      <Drawer
        open={activeDrawer === "draft-history"}
        onClose={onClose}
        title="Draft Snapshots & Audit Log"
        subtitle="Local autosave timeline stored safely in draftStore (EAT timestamps)."
      >
        <div className="wm-tabs mb-3">
          <button
            type="button"
            className={`wm-tab-btn ${historyTab === "snapshots" ? "is-active" : ""}`}
            onClick={() => setHistoryTab("snapshots")}
          >
            Snapshots ({snapshots.length})
          </button>
          <button
            type="button"
            className={`wm-tab-btn ${historyTab === "requests" ? "is-active" : ""}`}
            onClick={() => setHistoryTab("requests")}
          >
            Change Reqs ({changeRequests.length})
          </button>
          <button
            type="button"
            className={`wm-tab-btn ${historyTab === "checklist" ? "is-active" : ""}`}
            onClick={() => setHistoryTab("checklist")}
          >
            Quick Jump
          </button>
        </div>

        {historyTab === "snapshots" && (
          <div className="d-flex flex-column gap-2">
            {snapshots.map((snap) => (
              <div key={snap.id} className="wm-card-muted p-3 rounded-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-semibold small">{snap.label}</span>
                  <span className="badge rounded-pill text-bg-light wm-tabular">
                    {snap.completenessPct}%
                  </span>
                </div>
                <div className="text-secondary" style={{ fontSize: "0.74rem" }}>
                  Step {snap.step} · {fmtDate(snap.savedAt, true)} ({relativeTime(snap.savedAt)}) ·{" "}
                  <span className="text-uppercase fw-semibold">{snap.source}</span>
                </div>
                {snap.note && <div className="small mt-1 text-secondary">{snap.note}</div>}
              </div>
            ))}
          </div>
        )}

        {historyTab === "requests" && (
          <div>
            {changeRequests.length === 0 ? (
              <div className="wm-card-muted p-4 text-center">
                <i className="bi bi-shield-lock fs-2 text-secondary d-block mb-2" />
                <div className="fw-semibold small mb-1">No change requests submitted yet</div>
                <p className="text-secondary small mb-3">
                  After R-1 submission, edits to M-Pesa, bank account, or PIN go through the Admin queue.
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn-navy wm-btn-sm"
                  onClick={() => {
                    onClose();
                    onOpenChangeRequest();
                  }}
                >
                  Open Change Request Wizard →
                </button>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {changeRequests.map((req) => (
                  <div key={req.id} className="wm-card-muted p-3 rounded-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <code className="fw-bold small">{req.id}</code>
                      <SimulatedBadge label="Queued" />
                    </div>
                    <div className="small">
                      <strong>Field:</strong> {req.field} → <strong>{req.requestedValue}</strong>
                    </div>
                    <div className="text-secondary small mt-1">{req.reason}</div>
                    <div className="text-secondary mt-1" style={{ fontSize: "0.7rem" }}>
                      {fmtDate(req.submittedAt, true)} · OTP Verified: {req.otpVerified ? "Yes" : "No"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {historyTab === "checklist" && (
          <div className="d-flex flex-column gap-2">
            {[
              { step: 1, label: "Identity & Next-of-Kin" },
              { step: 2, label: "Contact & Region" },
              { step: 3, label: "Commission Model" },
              { step: 4, label: "Payment Details (Locked)" },
              { step: 5, label: "Recruitment Kit & Code" },
              { step: 6, label: "Compliance & E-Sign" },
              { step: 7, label: "Review & Submit" },
              { step: 8, label: "Finish / Welcome" },
            ].map((item) => {
              const done = draft.completedSteps.includes(item.step);
              return (
                <button
                  key={item.step}
                  type="button"
                  className="wm-dropdown-item border justify-content-between"
                  onClick={() => {
                    onJumpToStep(item.step);
                    onClose();
                  }}
                >
                  <span>
                    <i className={`bi ${done ? "bi-check-circle-fill text-success" : "bi-circle text-secondary"} me-2`} />
                    Step {item.step}: {item.label}
                  </span>
                  <i className="bi bi-arrow-right-short text-secondary" />
                </button>
              );
            })}
          </div>
        )}
      </Drawer>

      {/* Drawer 4: Sample Recruits Pipeline & Status Machine Legend */}
      <Drawer
        open={activeDrawer === "sample-recruits"}
        onClose={onClose}
        title="Sample Recruits Pipeline (12 Kenyan Records)"
        subtitle="Preview how your recruits progress from 'new' → 'solid' (job secured)."
        wide
      >
        <div className="d-flex flex-wrap gap-2 mb-3">
          {(["new", "inactive", "pending", "active", "onboarded", "solid"] as const).map((s) => (
            <LeadStatusChip key={s} status={s} />
          ))}
        </div>

        <p className="small text-secondary mb-3">
          <strong>Domain rule:</strong> Status advances are Admin/Employer Feed events. As a recruiter, you follow up and earn <strong>{kes(500)}</strong> the moment a recruit reaches <strong>Solid (Job)</strong>.
        </p>

        {recruitsQuery.isLoading ? (
          <div className="py-5 text-center text-secondary">
            <div className="spinner-border spinner-border-sm text-primary me-2" />
            Loading simulated Kenyan leads (300–520ms fake latency)…
          </div>
        ) : (
          <DataTable
            data={recruitsQuery.data ?? []}
            columns={recruitColumns}
            searchPlaceholder="Search name, county, or ID…"
            filterKeys={["name", "county", "id", "status", "targetRegion"]}
          />
        )}

        {selectedLead && (
          <div className="wm-card p-3 mt-4 border-primary">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="fw-bold small">
                Status Trail · {selectedLead.name} ({selectedLead.id})
              </div>
              <button type="button" className="btn-close btn-sm" onClick={() => setSelectedLead(null)} />
            </div>
            <div className="d-flex flex-column gap-2 small">
              {selectedLead.statusTrail.map((ev, i) => (
                <div key={i} className="d-flex justify-content-between align-items-center border-bottom pb-1">
                  <LeadStatusChip status={ev.status} />
                  <span className="text-secondary wm-tabular" style={{ fontSize: "0.74rem" }}>
                    {ev.actor} · {fmtDate(ev.at, true)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
