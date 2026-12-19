import { Application, LocalCoverRequest, SponsorEndowmentCase, VerificationFactor } from "../types";
import { kes } from "./format";

export type FactorStatus = "verified" | "pending" | "rejected";

const CANONICAL_FACTORS: { key: string; label: string; pattern: RegExp }[] = [
  { key: "identity", label: "Identity & Bio-data", pattern: /identity|national id|passport|biodata|bio-data/i },
  { key: "references", label: "References (2×)", pattern: /reference/i },
  { key: "prior-defaults", label: "Prior Defaults & Credit History", pattern: /prior default|credit history|default history/i },
  { key: "employer-confirm", label: "Employer Confirmation", pattern: /employer|offer letter/i },
];

export const CONTRACT_FACTOR_LABEL: Record<string, string> = {
  "local-first": "Expense Legitimacy (Local First-Month Cover)",
  sponsored: "Sponsor Legitimacy & Commitment",
  endowment: "Endowment Eligibility & Need Audit",
};

const APPROVED_STATES = new Set(["approved", "contracted", "secured", "abroad", "working", "repaying", "completed"]);

/**
 * Builds the full verification checklist for an application:
 * 4 core factors + 1 contract-specific factor (local-first / sponsored / endowment)
 * + any document-specific evidence already recorded on the application.
 */
export function buildChecklist(
  app: Application,
  extra?: { localCover?: LocalCoverRequest; sponsorCase?: SponsorEndowmentCase }
): VerificationFactor[] {
  const out: VerificationFactor[] = [];
  const consumed = new Set<string>();

  for (const c of CANONICAL_FACTORS) {
    const exact = app.verificationFactors.find((f) => f.factor === c.label);
    const matches = exact ? [exact] : app.verificationFactors.filter((f) => c.pattern.test(f.factor));
    matches.forEach((m) => consumed.add(m.factor));
    if (matches.length) {
      const rejected = matches.find((m) => m.status === "rejected");
      const allVerified = matches.every((m) => m.status === "verified");
      out.push({
        factor: c.label,
        status: rejected ? "rejected" : allVerified ? "verified" : "pending",
        evidence: rejected ? rejected.evidence : matches[0].evidence,
      });
    } else if (APPROVED_STATES.has(app.state)) {
      out.push({ factor: c.label, status: "verified", evidence: "Cleared at approval gate" });
    } else {
      out.push({ factor: c.label, status: "pending", evidence: "Awaiting verifier check" });
    }
  }

  const contractLabel = CONTRACT_FACTOR_LABEL[app.contractType];
  if (contractLabel) {
    const exact = app.verificationFactors.find((f) => f.factor === contractLabel);
    if (exact) {
      consumed.add(exact.factor);
      out.push(exact);
    } else if (app.contractType === "local-first") {
      const lc = extra?.localCover;
      app.verificationFactors
        .filter((f) => /expense legitimacy|local[- ]cover/i.test(f.factor))
        .forEach((f) => consumed.add(f.factor));
      if (lc) {
        const failed = lc.factors.filter((f) => f.status === "rejected").length;
        const pending = lc.factors.filter((f) => f.status === "pending").length;
        out.push({
          factor: contractLabel,
          status: failed ? "rejected" : pending ? "pending" : "verified",
          evidence: `${lc.id} · ${lc.factors.length - failed - pending}/${lc.factors.length} cover factors verified`,
        });
      } else {
        out.push({ factor: contractLabel, status: "pending", evidence: "No local-cover request linked yet" });
      }
    } else if (app.contractType === "sponsored") {
      const sc = extra?.sponsorCase;
      app.verificationFactors
        .filter((f) => /sponsor/i.test(f.factor))
        .forEach((f) => consumed.add(f.factor));
      if (sc) {
        const status: FactorStatus =
          sc.status === "approved" || sc.sponsorVerified ? "verified" : sc.status === "rejected" ? "rejected" : "pending";
        out.push({
          factor: contractLabel,
          status,
          evidence: sc.sponsorName
            ? `${sc.sponsorType || "Third-party"} · ${sc.sponsorName} · ${kes(sc.sponsorCommitmentKes || 0)}`
            : "Sponsor not on record",
        });
      } else {
        out.push({ factor: contractLabel, status: "pending", evidence: "Sponsor record not yet submitted" });
      }
    } else {
      const sc = extra?.sponsorCase;
      app.verificationFactors
        .filter((f) => /endowment/i.test(f.factor))
        .forEach((f) => consumed.add(f.factor));
      const crit = sc?.endowmentCriteria || [];
      if (crit.length) {
        const met = crit.filter((c) => c.met === true).length;
        const failed = crit.some((c) => c.met === false);
        out.push({
          factor: contractLabel,
          status: failed ? "rejected" : met === crit.length ? "verified" : "pending",
          evidence: `${met}/${crit.length} criteria met · vulnerability score ${sc?.vulnerabilityScore ?? "—"}/100`,
        });
      } else {
        out.push({ factor: contractLabel, status: "pending", evidence: "Endowment criteria review not yet completed" });
      }
    }
  }

  for (const f of app.verificationFactors) {
    if (consumed.has(f.factor)) continue;
    if (/^(expense legitimacy|sponsor legitimacy|endowment eligibility)/i.test(f.factor)) continue;
    out.push(f);
  }

  return out;
}

export const SLA_TARGET_HOURS: Record<string, number> = { submitted: 24, verifying: 48 };

export function stageHours(app: Application): number {
  const last = app.stateTrail[app.stateTrail.length - 1];
  if (!last) return 0;
  return Math.max(0, (Date.now() - new Date(last.at).getTime()) / 3600_000);
}

export interface SlaInfo {
  status: "ok" | "warning" | "breach" | "decided";
  hours: number;
  target: number;
}

export function slaFor(app: Application): SlaInfo {
  const target = SLA_TARGET_HOURS[app.state];
  if (!target) return { status: "decided", hours: 0, target: 0 };
  const hours = stageHours(app);
  return {
    status: hours > target ? "breach" : hours >= target * 0.75 ? "warning" : "ok",
    hours,
    target,
  };
}

/** Hours between "verifying" start and the first approve/reject decision. */
export function verifyDurationHours(app: Application): number | null {
  const start = app.stateTrail.find((t) => t.state === "verifying");
  if (!start) return null;
  const startAt = new Date(start.at).getTime();
  const decision = app.stateTrail.find(
    (t) => (t.state === "approved" || t.state === "rejected") && new Date(t.at).getTime() >= startAt
  );
  if (!decision) return null;
  return Math.max(0, (new Date(decision.at).getTime() - startAt) / 3600_000);
}

export function avgVerifyHours(apps: Application[]): { avg: number | null; count: number } {
  const durations = apps.map(verifyDurationHours).filter((h): h is number => h !== null);
  if (!durations.length) return { avg: null, count: 0 };
  return { avg: durations.reduce((s, h) => s + h, 0) / durations.length, count: durations.length };
}

export function fmtDuration(hours: number): string {
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  return `${whole}h ${String(mins).padStart(2, "0")}m`;
}

export function displayVerifier(app: Application): string {
  if (app.verifier) return app.verifier;
  const verifierStep = app.stateTrail.find((t) => t.state === "verifying");
  if (verifierStep) return verifierStep.actor;
  if (APPROVED_STATES.has(app.state)) {
    const decided = app.stateTrail.find((t) => ["approved", "contracted", "secured"].includes(t.state));
    if (decided) return decided.actor;
  }
  return "Unassigned";
}

export function factorCounts(list: VerificationFactor[]): { verified: number; pending: number; rejected: number; total: number } {
  return {
    verified: list.filter((f) => f.status === "verified").length,
    pending: list.filter((f) => f.status === "pending").length,
    rejected: list.filter((f) => f.status === "rejected").length,
    total: list.length,
  };
}
