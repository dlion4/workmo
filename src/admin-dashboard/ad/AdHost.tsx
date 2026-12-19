"use client";

// AD-1..AD-8 integration host.
//
// Ports the zip's src/App.tsx overlay host (deep-linkable drawers/modals via
// ?drawer= / ?modal= search params) onto the Next App Router, wraps every AD
// page in the .ad-orig scoping root (all zip shared CSS is scoped to it), and
// renders the zip's ToastContainer.
//
// The whole subtree is gated behind `mounted`: the zip's mock data is
// Date.now()-relative (timestamps differ between server module init and
// browser load), so AD pages render client-side only — zero hydration
// mismatch; a styled skeleton shows for the single hydration tick.
import { useCallback, useEffect, useState, type ComponentType } from "react";
import { useLocation, useNavigate, useSearch } from "@/admin-dashboard/router";
import { ToastContainer } from "./components/shared/ToastContainer";

// Deep-linkable overlays (drawers + modals) — imports verbatim from zip App.tsx
import { ApplicationDetailDrawer } from "./components/overlays/ApplicationDetailDrawer";
import { ClientDetailDrawer } from "./components/overlays/ClientDetailDrawer";
import { JobDetailDrawer } from "./components/overlays/JobDetailDrawer";
import { EmployerDetailDrawer } from "./components/overlays/EmployerDetailDrawer";
import { SosIncidentDrawer } from "./components/overlays/SosIncidentDrawer";
import { RecruiterDetailDrawer } from "./components/overlays/RecruiterDetailDrawer";
import { OnboardClientWizard } from "./components/overlays/OnboardClientWizard";
import { JobBuilderWizard } from "./components/overlays/JobBuilderWizard";
import { EmployerFormModal } from "./components/overlays/EmployerFormModal";
import { FeedReviewModal } from "./components/overlays/FeedReviewModal";
import { BoostJobModal } from "./components/overlays/BoostJobModal";
import { ConfirmActionModal } from "./components/overlays/ConfirmActionModal";
import { RectifyRecordModal } from "./components/overlays/RectifyRecordModal";
import { ChangeRequestModal } from "./components/overlays/ChangeRequestModal";
import { ApproveLoanModal } from "./components/overlays/ApproveLoanModal";
import { DispatchSosWizard } from "./components/overlays/DispatchSosWizard";
import { PayCommissionsModal } from "./components/overlays/PayCommissionsModal";
import { DelegatePermissionModal } from "./components/overlays/DelegatePermissionModal";
import { AuditExportModal } from "./components/overlays/AuditExportModal";
import { ChangeFigureModal } from "./components/overlays/ChangeFigureModal";
import { ReconcileModal } from "./components/overlays/ReconcileModal";
import { VerifyWizardModal } from "./components/overlays/VerifyWizardModal";
import { RequestInfoModal } from "./components/overlays/RequestInfoModal";
import { AssignVerifierModal } from "./components/overlays/AssignVerifierModal";
import { LocalCoverReviewModal } from "./components/overlays/LocalCoverReviewModal";
import { SponsorEndowmentModal } from "./components/overlays/SponsorEndowmentModal";
import { ContractDetailDrawer } from "./components/overlays/ContractDetailDrawer";
import { ContractEditorWizard } from "./components/overlays/ContractEditorWizard";
import { CoverageCellModal } from "./components/overlays/CoverageCellModal";
import { CoverageBulkEditorModal } from "./components/overlays/CoverageBulkEditorModal";
import { ContractConfigModal } from "./components/overlays/ContractConfigModal";
import { TemplateEditorModal } from "./components/overlays/TemplateEditorModal";
import { TemplateStatusModal } from "./components/overlays/TemplateStatusModal";
import { TemplatePreviewModal } from "./components/overlays/TemplatePreviewModal";
import { ContractPreviewModal } from "./components/overlays/ContractPreviewModal";
import { PublishContractsModal } from "./components/overlays/PublishContractsModal";
import { ContractAuditDetailModal } from "./components/overlays/ContractAuditDetailModal";
import {
  LoanDetailDrawer,
  VirtualAccountDrawer,
  DisburseAdvanceModal,
  SettlementDetailModal,
  LedgerReconcileModal,
  RecordRepaymentModal,
} from "./components/overlays/FinanceOverlays";
import {
  LoanDecisionModal,
  LoanRestructureModal,
  LoanWriteOffModal,
  LoanFreeModal,
} from "./components/overlays/LoanOverlays";
import {
  TreasuryDecisionModal,
  NewTreasuryMovementModal,
  FloatFloorModal,
} from "./components/overlays/TreasuryOverlays";

export type AdPageProps = {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
};

const DRAWER_KEYS = new Set([
  "app-detail",
  "client-detail",
  "job-detail",
  "employer-detail",
  "sos-incident",
  "recruiter-detail",
  "contract-detail",
  "loan-detail",
  "virtual-account",
]);

export function AdHost({ page: Page }: { page: ComponentType<AdPageProps> }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const search = useSearch() as Record<string, string | undefined>;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberate post-hydration gate: server renders the skeleton, client flips to content (zero hydration mismatch)
    setMounted(true);
  }, []);

  // Zip semantics: page navigation pushes the path and scrolls to top.
  const onNavigate = useCallback(
    (path: string) => {
      navigate({ to: path });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigate],
  );

  // Zip semantics: overlays replace the whole query with drawer/modal + params
  // on the current path (fresh URLSearchParams in the zip too).
  const onOpenOverlay = useCallback(
    (overlayKey: string, params?: Record<string, string>) => {
      navigate({
        to: pathname,
        search: {
          ...(params ?? {}),
          [DRAWER_KEYS.has(overlayKey) ? "drawer" : "modal"]: overlayKey,
        },
      });
    },
    [navigate, pathname],
  );

  // Zip semantics: closing clears the query entirely.
  const closeOverlay = useCallback(() => {
    navigate({ to: pathname, search: {} });
  }, [navigate, pathname]);

  const drawer = search.drawer;
  const modal = search.modal;
  const id = search.id || "";
  const loanId = search.loanId || "";
  const memberId = search.memberId || "";
  const alertId = search.alertId || "";
  const kind = search.kind || "";
  const template = search.template || undefined;
  const scope = search.scope || "all";
  const contract = search.contract || "";
  const item = search.item || "";
  const rail = search.rail || "all";
  const stepParam = search.step || "";
  const kindParam = search.kind || "";
  const decisionParam = search.decision || "";
  const loanDecisionPreset =
    decisionParam === "approve" || decisionParam === "decline" ? decisionParam : undefined;
  const presetDecision =
    decisionParam === "approved" || decisionParam === "rejected" || decisionParam === "info"
      ? decisionParam
      : undefined;

  return (
    <div className="ad-orig">
      {!mounted ? (
        <div className="wm-page-container ad-skel" aria-busy="true" role="status">
          <span className="visually-hidden">Loading admin page…</span>
          <div className="ad-skel-bar ad-skel-head" />
          <div className="ad-skel-grid">
            <div className="ad-skel-bar ad-skel-card" />
            <div className="ad-skel-bar ad-skel-card" />
            <div className="ad-skel-bar ad-skel-card" />
            <div className="ad-skel-bar ad-skel-card" />
          </div>
          <div className="ad-skel-bar ad-skel-block" />
        </div>
      ) : (
        <>
          <Page onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />

          {/* Drawers (9) */}
          {drawer === "app-detail" && (
            <ApplicationDetailDrawer appId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {drawer === "client-detail" && (
            <ClientDetailDrawer memberId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {drawer === "job-detail" && (
            <JobDetailDrawer jobId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {drawer === "employer-detail" && (
            <EmployerDetailDrawer
              employerId={id}
              onClose={closeOverlay}
              onOpenOverlay={onOpenOverlay}
              onNavigate={onNavigate}
            />
          )}
          {drawer === "sos-incident" && <SosIncidentDrawer incidentId={id} onClose={closeOverlay} />}
          {drawer === "recruiter-detail" && (
            <RecruiterDetailDrawer recruiterId={id} onClose={closeOverlay} />
          )}
          {drawer === "contract-detail" && (
            <ContractDetailDrawer contractId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {drawer === "loan-detail" && (
            <LoanDetailDrawer loanId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {drawer === "virtual-account" && (
            <VirtualAccountDrawer vacId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}

          {/* Modals & wizards */}
          {modal === "onboard-client" && <OnboardClientWizard onClose={closeOverlay} />}
          {modal === "edit-client" && <OnboardClientWizard editMemberId={id} onClose={closeOverlay} />}
          {(modal === "job-builder" || modal === "post-job") && (
            <JobBuilderWizard editJobId={id || undefined} template={template} onClose={closeOverlay} />
          )}
          {modal === "employer-form" && (
            <EmployerFormModal editEmployerId={id || undefined} onClose={closeOverlay} />
          )}
          {modal === "feed-review" && <FeedReviewModal itemId={id} onClose={closeOverlay} />}
          {modal === "boost-job" && <BoostJobModal initialJobId={id || undefined} onClose={closeOverlay} />}
          {modal === "confirm-action" && (
            <ConfirmActionModal kind={kind} entityId={id} onClose={closeOverlay} />
          )}
          {modal === "rectify-record" && <RectifyRecordModal memberId={id} onClose={closeOverlay} />}
          {modal === "change-request" && <ChangeRequestModal requestId={id} onClose={closeOverlay} />}
          {modal === "approve-loan" && <ApproveLoanModal initialLoanId={loanId} onClose={closeOverlay} />}
          {modal === "dispatch-sos" && <DispatchSosWizard onClose={closeOverlay} />}
          {modal === "pay-commissions" && <PayCommissionsModal onClose={closeOverlay} />}
          {modal === "delegate-permission" && <DelegatePermissionModal onClose={closeOverlay} />}
          {modal === "audit-export" && <AuditExportModal scope={scope} onClose={closeOverlay} />}
          {modal === "change-figure" && (
            <ChangeFigureModal
              initialLoanId={loanId || undefined}
              initialMemberId={memberId || undefined}
              onClose={closeOverlay}
            />
          )}
          {modal === "reconcile-disbursement" && <ReconcileModal alertId={alertId} onClose={closeOverlay} />}

          {/* AD-4 overlays */}
          {modal === "verify-wizard" && (
            <VerifyWizardModal
              appId={id || undefined}
              initialStep={stepParam ? Number(stepParam) : undefined}
              presetDecision={presetDecision}
              onClose={closeOverlay}
            />
          )}
          {modal === "request-info" && <RequestInfoModal appId={id} onClose={closeOverlay} />}
          {modal === "assign-verifier" && <AssignVerifierModal appId={id} onClose={closeOverlay} />}
          {modal === "local-cover" && (
            <LocalCoverReviewModal requestId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}
          {modal === "sponsor-case" && (
            <SponsorEndowmentModal caseId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}

          {/* AD-5 overlays */}
          {modal === "contract-editor" && <ContractEditorWizard contractId={id} onClose={closeOverlay} />}
          {modal === "coverage-cell" && (
            <CoverageCellModal contractId={contract} itemKey={item} onClose={closeOverlay} />
          )}
          {modal === "coverage-editor" && (
            <CoverageBulkEditorModal contractId={id || undefined} onClose={closeOverlay} />
          )}
          {(modal === "repayment-editor" ||
            modal === "eligibility-editor" ||
            modal === "terms-editor" ||
            modal === "criteria-editor" ||
            modal === "contract-confirm") && (
            <ContractConfigModal mode={modal} contractId={id} kind={kind} onClose={closeOverlay} />
          )}
          {modal === "template-editor" && (
            <TemplateEditorModal templateId={id || undefined} onClose={closeOverlay} />
          )}
          {modal === "template-status" && <TemplateStatusModal templateId={id} onClose={closeOverlay} />}
          {modal === "template-preview" && (
            <TemplatePreviewModal templateId={id} onClose={closeOverlay} onNavigate={onNavigate} />
          )}
          {modal === "contract-preview" && (
            <ContractPreviewModal contractId={id} onClose={closeOverlay} onNavigate={onNavigate} />
          )}
          {modal === "publish-contracts" && (
            <PublishContractsModal onClose={closeOverlay} onNavigate={onNavigate} />
          )}
          {modal === "contract-audit" && (
            <ContractAuditDetailModal entryId={id} onClose={closeOverlay} onOpenOverlay={onOpenOverlay} />
          )}

          {/* AD-6 overlays */}
          {modal === "disburse-advance" && (
            <DisburseAdvanceModal advanceId={id || undefined} onClose={closeOverlay} />
          )}
          {modal === "settlement-detail" && <SettlementDetailModal settlementId={id} onClose={closeOverlay} />}
          {modal === "ledger-reconcile" && <LedgerReconcileModal initialRail={rail} onClose={closeOverlay} />}
          {modal === "record-repayment" && (
            <RecordRepaymentModal initialLoanId={loanId || undefined} onClose={closeOverlay} />
          )}

          {/* AD-7 overlays: approval decision, restructure, write-off, loan-free certification */}
          {modal === "loan-decision" && (
            <LoanDecisionModal
              loanId={id || undefined}
              presetDecision={loanDecisionPreset}
              onClose={closeOverlay}
            />
          )}
          {modal === "loan-restructure" && <LoanRestructureModal loanId={id} onClose={closeOverlay} />}
          {modal === "loan-writeoff" && <LoanWriteOffModal loanId={id} onClose={closeOverlay} />}
          {modal === "loan-free" && <LoanFreeModal loanId={id} onClose={closeOverlay} />}

          {/* AD-8 overlays: treasury settle/reject, new movement, float floor */}
          {modal === "treasury-decision" && (
            <TreasuryDecisionModal
              movementId={id || undefined}
              presetDecision={
                decisionParam === "reject"
                  ? "reject"
                  : decisionParam === "settle"
                    ? "settle"
                    : undefined
              }
              onClose={closeOverlay}
            />
          )}
          {modal === "treasury-new" && (
            <NewTreasuryMovementModal
              initialKind={(kindParam as "deposit" | "withdrawal" | "transfer") || undefined}
              onClose={closeOverlay}
            />
          )}
          {modal === "float-floor" && <FloatFloorModal floatId={id} onClose={closeOverlay} />}

          <ToastContainer />
          {/* Portal target for ActionsMenu dropdowns (styles are .ad-orig-scoped) */}
          <div id="ad-portal" />
        </>
      )}
    </div>
  );
}
