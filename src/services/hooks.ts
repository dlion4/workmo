"use client";

/* TanStack Query hooks — every read goes through src/services/*.ts with the
   query-key conventions from workmoMO.md §11. */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getContracts, getCoveragePreview, getEmployers, getFeaturedJobs, getJob, getJobs,
  getLandingOverview, getServices, getTeaserContracts, getTeaserServices, getTestimonials,
  submitContactForm, type ContactFormInput, type CoveragePreview,
} from "@/services/home.service";
import { callSosLine, openWhatsappSupport, listAdapters } from "@/services/adapters.service";
import { getAboutContent } from "@/services/about.service";
import { getCompanyProfile, getPartnerEmployers, verifyLicence } from "@/services/company.service";
import { getServicesPage, reserveTrainingSeat } from "@/services/services-page.service";
import {
  getFeaturedJobs as getBoardFeaturedJobs, getSpotlightEmployers, saveJobAlert, searchJobs,
} from "@/services/jobs.service";
import type { JobFilters } from "@/types";
import { getContractsPage } from "@/services/contracts-page.service";
import { getContactPage } from "@/services/contact.service";
import {
  getDocumentsData, procureDocument, replaceDocument, requestRenewal, restoreDocument, revokeDocument,
  shareDocument, signDocument, uploadDocument, type UploadInput,
} from "@/services/app-documents.service";
import { dismissAlertRequest, getCommandCenter } from "@/services/app.service";
import {
  bookTrainingSession, cancelRequest, downloadCertificate, extendAccommodation, getServicesData, rateService,
  reportAccommodationIssue, requestService, rescheduleRequest, type ServiceRequestInput,
} from "@/services/app-services.service";
import {
  applyToJob, askAboutJob, bulkSaveJobs, chooseContractForJob, coverageFor, deleteFilterSet, getJobDetail,
  listAppJobs, listSavedFilters, reportJob, requirementLines, saveFilterSet, saveJob, setJobAlert,
  setRequirementStatus, unsaveJob, withdrawApplication,
} from "@/services/app-jobs.service";
import { readDismissed, writeDismissed } from "@/lib/storage";
import { getTermsPage } from "@/services/terms.service";
import { enrolSosFund, getSosPage, triggerSosDrill, type SosDrillInput } from "@/services/sos.service";
import {
  completeOnboarding, enrollTotp, requestPinReset, requestReset, resendOtp, resetPassword, sendOtp, setWalletPin,
  signIn, signup, testWalletPin, verifyOtp, verifyTotp, type ResetChannel, type SignupInput,
} from "@/services/auth.service";

/* H-6 Contracts */
export function useContractsPage() {
  return useQuery({ queryKey: ["contracts", "page"], queryFn: getContractsPage });
}

/* H-7 Contact */
export function useContactPage() {
  return useQuery({ queryKey: ["contact", "page"], queryFn: getContactPage });
}

/* H-8 Terms */
export function useTermsPage() {
  return useQuery({ queryKey: ["terms", "page"], queryFn: getTermsPage });
}

/* H-10 SOS */
export function useSosPage() {
  return useQuery({ queryKey: ["sos", "public"], queryFn: getSosPage });
}
export function useSosDrill() {
  return useMutation({ mutationFn: (input: SosDrillInput) => triggerSosDrill(input) });
}
export function useSosEnrol() {
  return useMutation({ mutationFn: (tierId: string) => enrolSosFund(tierId) });
}

/* Auth A-1..A-8 */
export function useSignup() {
  return useMutation({ mutationFn: (input: SignupInput) => signup(input) });
}
export function useSendOtp() {
  return useMutation({ mutationFn: (phone: string) => sendOtp(phone) });
}
export function useVerifyOtp() {
  return useMutation({ mutationFn: ({ phone, code }: { phone: string; code: string }) => verifyOtp(phone, code) });
}

/* Auth A-2..A-5 */
export function useSignIn() {
  return useMutation({ mutationFn: ({ identifier, password }: { identifier: string; password: string }) => signIn(identifier, password) });
}
export function useRequestReset() {
  return useMutation({
    mutationFn: ({ identifier, channel }: { identifier: string; channel: ResetChannel }) => requestReset(identifier, channel),
  });
}
export function useCompleteOnboarding() {
  return useMutation({ mutationFn: (summary: { completeness: number; name: string }) => completeOnboarding(summary) });
}

/* Auth A-6..A-8 */
export function useResendOtp() {
  return useMutation({ mutationFn: ({ phone, channel }: { phone: string; channel: "sms" | "whatsapp" | "email" }) => resendOtp(phone, channel) });
}
export function useResetPassword() {
  return useMutation({ mutationFn: (logoutOthers: boolean) => resetPassword(logoutOthers) });
}
export function useEnrollTotp() {
  return useMutation({ mutationFn: (account: string) => enrollTotp(account) });
}
export function useVerifyTotp() {
  return useMutation({ mutationFn: ({ secret, code }: { secret: string; code: string }) => verifyTotp(secret, code) });
}
export function useSetWalletPin() {
  return useMutation({ mutationFn: (pin: string) => setWalletPin(pin) });
}
export function useTestWalletPin() {
  return useMutation({ mutationFn: ({ pin, expected }: { pin: string; expected: string }) => testWalletPin(pin, expected) });
}
export function useRequestPinReset() {
  return useMutation({ mutationFn: (reason: string) => requestPinReset(reason) });
}

export function useLandingOverview() {
  return useQuery({ queryKey: ["landing", "overview"], queryFn: getLandingOverview });
}
export function useFeaturedJobs() {
  return useQuery({ queryKey: ["jobs", { featured: true }], queryFn: getFeaturedJobs });
}
export function useJobs(filters?: { region?: string; sector?: string; q?: string }) {
  return useQuery({ queryKey: ["jobs", filters ?? {}], queryFn: () => getJobs(filters) });
}
export function useJob(id: string) {
  return useQuery({ queryKey: ["job", id], queryFn: () => getJob(id), enabled: Boolean(id) });
}
export function useEmployers() {
  return useQuery({ queryKey: ["employers", {}], queryFn: getEmployers });
}
export function useContracts() {
  return useQuery({ queryKey: ["contracts"], queryFn: getContracts });
}
export function useTeaserContracts() {
  return useQuery({ queryKey: ["contracts", { teaser: true }], queryFn: getTeaserContracts });
}
export function useTeaserServices() {
  return useQuery({ queryKey: ["services", { teaser: true }], queryFn: getTeaserServices });
}
export function useServices() {
  return useQuery({ queryKey: ["services", {}], queryFn: getServices });
}
export function useTestimonials() {
  return useQuery({ queryKey: ["testimonials"], queryFn: getTestimonials });
}
export function useCoveragePreview(contractType: string | null, jobId?: string) {
  return useQuery<CoveragePreview | undefined>({
    queryKey: ["contracts", contractType, "coverage", jobId ?? "WM-JOB-0001"],
    queryFn: () => getCoveragePreview(contractType ?? "", jobId),
    enabled: Boolean(contractType),
  });
}
export function useAdapters() {
  return useQuery({ queryKey: ["integrations", "adapters"], queryFn: listAdapters });
}

/* H-2 About */
export function useAboutContent() {
  return useQuery({ queryKey: ["about", "content"], queryFn: getAboutContent });
}

/* H-3 Company */
export function useCompanyProfile() {
  return useQuery({ queryKey: ["company", "profile"], queryFn: getCompanyProfile });
}
export function usePartnerEmployers() {
  return useQuery({ queryKey: ["employers", { abroad: true }], queryFn: getPartnerEmployers });
}
export function useVerifyLicence() {
  return useMutation({ mutationFn: (licenceId: string) => verifyLicence(licenceId) });
}

/* H-4 Services */
export function useServicesPage() {
  return useQuery({ queryKey: ["services", "page"], queryFn: getServicesPage });
}
export function useReserveSeat() {
  return useMutation({
    mutationFn: ({ cohortId, moduleTitle }: { cohortId: string; moduleTitle: string }) => reserveTrainingSeat(cohortId, moduleTitle),
  });
}

/* H-5 Jobs board */
export function useJobBoard(filters: JobFilters) {
  return useQuery({
    queryKey: ["jobs", "board", filters],
    queryFn: () =>
      searchJobs({
        q: filters.q,
        scope: filters.scope,
        regions: filters.regions,
        sectors: filters.sectors,
        contracts: filters.contracts,
        minSalaryKes: filters.minSalaryKes,
        maxSalaryKes: filters.maxSalaryKes,
        sort: filters.sort,
        employerId: filters.employerId,
      }),
    placeholderData: (prev) => prev, // keep the old list on screen while refetching
  });
}
export function useBoardFeaturedJobs(limit = 6) {
  return useQuery({ queryKey: ["jobs", { featured: true, board: true, limit }], queryFn: () => getBoardFeaturedJobs(limit) });
}
export function useSpotlightEmployers() {
  return useQuery({ queryKey: ["employers", { spotlight: true }], queryFn: getSpotlightEmployers });
}
export function useSaveJobAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => saveJobAlert(jobId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
export function useSosLine() {
  return useMutation({ mutationFn: () => callSosLine() });
}
export function useWhatsappSupport() {
  return useMutation({ mutationFn: () => openWhatsappSupport() });
}

/* ------------------------------- mutations -------------------------------- */

export function useContactForm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactFormInput) => submitContactForm(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["communications"] });
    },
  });
}

/* J-1 Jobs & Services command center */
export function useCommandCenter(memberId: string | null) {
  return useQuery({
    queryKey: ["app", "command-center", memberId],
    queryFn: () => getCommandCenter(memberId as string),
    enabled: Boolean(memberId),
  });
}
export function useDismissedAlerts() {
  return useQuery({
    queryKey: ["app", "alerts", "dismissed"],
    queryFn: () => readDismissed(),
    staleTime: Infinity,
  });
}
export function useDismissAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (alertId: string) => dismissAlertRequest(alertId).then((r) => ({ r, alertId })),
    onSuccess: ({ alertId }) => {
      const current = qc.getQueryData<string[]>(["app", "alerts", "dismissed"]) ?? readDismissed();
      const next = Array.from(new Set([...current, alertId]));
      writeDismissed(next);
      qc.setQueryData(["app", "alerts", "dismissed"], next);
    },
  });
}

/* J-2 app job listings */
export function useAppJobs(query: import("@/types/app").AppJobQuery) {
  return useQuery({ queryKey: ["app", "jobs", query], queryFn: () => listAppJobs(query), placeholderData: (prev) => prev });
}
export function useSavedFilterSets() {
  return useQuery({ queryKey: ["app", "jobFilters"], queryFn: listSavedFilters });
}
export function useJobActions() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["app", "jobs"] });
    void qc.invalidateQueries({ queryKey: ["app", "job"] });       // the job detail page itself
    void qc.invalidateQueries({ queryKey: ["app", "jobFilters"] });
    void qc.invalidateQueries({ queryKey: ["app", "command-center"] });
  };
  return {
    save: useMutation({ mutationFn: (id: string) => saveJob(id), onSuccess: refresh }),
    unsave: useMutation({ mutationFn: (id: string) => unsaveJob(id), onSuccess: refresh }),
    bulkSave: useMutation({ mutationFn: (ids: string[]) => bulkSaveJobs(ids), onSuccess: refresh }),
    apply: useMutation({ mutationFn: (v: { jobId: string; contract?: import("@/types").ContractType; jobTitle: string }) => applyToJob(v.jobId, v.contract, v.jobTitle), onSuccess: refresh }),
    contract: useMutation({ mutationFn: (v: { jobId: string; contract: import("@/types").ContractType }) => chooseContractForJob(v.jobId, v.contract), onSuccess: refresh }),
    alert: useMutation({ mutationFn: (v: { jobId: string; channels: { sms: boolean; whatsapp: boolean; email: boolean } }) => setJobAlert(v.jobId, v.channels), onSuccess: refresh }),
    report: useMutation({ mutationFn: (v: { jobId: string; reason: string; detail: string }) => reportJob(v.jobId, v.reason, v.detail), onSuccess: refresh }),
    withdraw: useMutation({ mutationFn: (v: { jobId: string; jobTitle: string }) => withdrawApplication(v.jobId, v.jobTitle), onSuccess: refresh }),
    saveFilter: useMutation({ mutationFn: (v: { name: string; query: string }) => saveFilterSet(v.name, v.query), onSuccess: refresh }),
    deleteFilter: useMutation({ mutationFn: (id: string) => deleteFilterSet(id), onSuccess: refresh }),
  };
}

/* J-3 job detail */
export function useJobDetail(jobId: string) {
  return useQuery({ queryKey: ["app", "job", jobId], queryFn: () => getJobDetail(jobId), enabled: Boolean(jobId) });
}
export function useRequirementStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { jobId: string; reqId: string; status: import("@/types/app").ReqStatus }) => setRequirementStatus(v.jobId, v.reqId, v.status),
    onSuccess: (_r, v) => {
      void qc.invalidateQueries({ queryKey: ["app", "job", v.jobId] });
      void qc.invalidateQueries({ queryKey: ["app", "jobs"] });
    },
  });
}
export function useAskAboutJob() {
  return useMutation({ mutationFn: (v: { jobId: string; question: string }) => askAboutJob(v.jobId, v.question) });
}
export { coverageFor, requirementLines };

import {
  getContractsDashboardData,
  saveContractChoice,
  submitSponsorApplication,
  submitEndowmentApplication,
} from "@/services/app-contracts.service";
import type { LineItem } from "@/types";
import type { EndowmentApplicationData, SponsorApplicationData } from "@/types/app-contracts";

import {
  getStatusDashboardData,
  lockRepaymentModel,
  submitEarlyRepayment,
  submitLoanRestructure,
} from "@/services/app-status.service";
import type { RepaymentModelType } from "@/types/app-status";

/* J-6 app status */
export function useStatusDashboard(
  appId?: string,
  model: RepaymentModelType = "fixed",
  termMonths = 18,
  paygPct = 10
) {
  return useQuery({
    queryKey: ["app", "status", appId, model, termMonths, paygPct],
    queryFn: () => getStatusDashboardData(appId, model, termMonths, paygPct),
    placeholderData: (prev) => prev,
  });
}

export function useStatusDashboardActions() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["app", "status"] });
    void qc.invalidateQueries({ queryKey: ["app", "command-center"] });
  };
  return {
    lockModel: useMutation({
      mutationFn: (v: { appId: string; model: RepaymentModelType; details: string; otp2fa: string }) =>
        lockRepaymentModel(v.appId, v.model, v.details, v.otp2fa),
      onSuccess: refresh,
    }),
    earlyRepay: useMutation({
      mutationFn: (v: { appId: string; amountKes: number; phoneMpesa: string }) =>
        submitEarlyRepayment(v.appId, v.amountKes, v.phoneMpesa),
      onSuccess: refresh,
    }),
    restructure: useMutation({
      mutationFn: (v: {
        appId: string;
        reason: string;
        newModel: RepaymentModelType;
        newTermMonths: number;
        otp2fa: string;
      }) => submitLoanRestructure(v.appId, v.reason, v.newModel, v.newTermMonths, v.otp2fa),
      onSuccess: refresh,
    }),
  };
}

/* J-5 app contracts */
export function useContractsDashboard(jobId?: string, contractType?: import("@/types").ContractType, customItems?: LineItem[]) {
  return useQuery({
    queryKey: ["app", "contracts", jobId, contractType, customItems],
    queryFn: () => getContractsDashboardData(jobId, contractType, customItems),
    placeholderData: (prev) => prev,
  });
}

export function useContractDashboardActions() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["app", "contracts"] });
    void qc.invalidateQueries({ queryKey: ["app", "jobs"] });
    void qc.invalidateQueries({ queryKey: ["app", "command-center"] });
  };
  return {
    saveChoice: useMutation({
      mutationFn: (v: { jobId: string; contractType: import("@/types").ContractType; customItems?: LineItem[] }) =>
        saveContractChoice(v.jobId, v.contractType, v.customItems),
      onSuccess: refresh,
    }),
    sponsor: useMutation({
      mutationFn: (v: { jobId: string; data: SponsorApplicationData }) =>
        submitSponsorApplication(v.jobId, v.data),
      onSuccess: refresh,
    }),
    endowment: useMutation({
      mutationFn: (v: { jobId: string; data: EndowmentApplicationData }) =>
        submitEndowmentApplication(v.jobId, v.data),
      onSuccess: refresh,
    }),
  };
}

/* J-4 app services */
export function useServicesData() {
  return useQuery({ queryKey: ["app", "services"], queryFn: getServicesData });
}
export function useServiceActions() {
  const qc = useQueryClient();
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["app", "services"] }); };
  return {
    request: useMutation({ mutationFn: (v: ServiceRequestInput) => requestService(v), onSuccess: refresh }),
    cancel: useMutation({ mutationFn: (v: { id: string; reason: string }) => cancelRequest(v.id, v.reason), onSuccess: refresh }),
    reschedule: useMutation({ mutationFn: (v: { id: string; newDate: string; reason: string }) => rescheduleRequest(v.id, v.newDate, v.reason), onSuccess: refresh }),
    rate: useMutation({ mutationFn: (v: { historyId: string; rating: 1 | 2 | 3 | 4 | 5; note: string }) => rateService(v.historyId, v.rating, v.note), onSuccess: refresh }),
    reportIssue: useMutation({ mutationFn: (v: { kind: string; detail: string }) => reportAccommodationIssue(v.kind, v.detail), onSuccess: refresh }),
    extendStay: useMutation({ mutationFn: (days: number) => extendAccommodation(days), onSuccess: refresh }),
    bookSession: useMutation({ mutationFn: (v: { moduleId: string; sessionId: string }) => bookTrainingSession(v.moduleId, v.sessionId), onSuccess: refresh }),
    certificate: useMutation({ mutationFn: (v: { moduleId: string; title: string }) => downloadCertificate(v.moduleId, v.title), onSuccess: refresh }),
  };
}

/* J-7 app documents */
export function useDocumentsData() {
  return useQuery({ queryKey: ["app", "documents"], queryFn: getDocumentsData });
}
export function useDocumentActions() {
  const qc = useQueryClient();
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["app", "documents"] }); void qc.invalidateQueries({ queryKey: ["app", "command-center"] }); };
  return {
    upload: useMutation({ mutationFn: (v: UploadInput) => uploadDocument(v), onSuccess: refresh }),
    sign: useMutation({ mutationFn: (v: { docId: string; signer: string; method: "drawn" | "typed" }) => signDocument(v.docId, v.signer, v.method), onSuccess: refresh }),
    replace: useMutation({ mutationFn: (v: { docId: string; fileName: string; sizeKb: number; note: string }) => replaceDocument(v.docId, v.fileName, v.sizeKb, v.note), onSuccess: refresh }),
    revoke: useMutation({ mutationFn: (v: { docId: string; reason: string }) => revokeDocument(v.docId, v.reason), onSuccess: refresh }),
    restore: useMutation({ mutationFn: (docId: string) => restoreDocument(docId), onSuccess: refresh }),
    renew: useMutation({ mutationFn: (v: { docId: string; service: string }) => requestRenewal(v.docId, v.service), onSuccess: refresh }),
    share: useMutation({ mutationFn: (v: { docId: string; to: string; daysValid: number }) => shareDocument(v.docId, v.to, v.daysValid), onSuccess: refresh }),
    procure: useMutation({ mutationFn: (v: { kind: import("@/types/documents").DocKind; note: string }) => procureDocument(v.kind, v.note), onSuccess: refresh }),
  };
}
