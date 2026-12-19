// src/services/recruiterService.ts — Simulated async API layer (300–800ms fake latency, no real network)
import {
  ELIGIBILITY_RULES,
  KIT_MATERIALS,
  KENYA_BANKS,
  MOCK_ALERTS,
  MOCK_BONUS_TIERS,
  MOCK_EARNINGS_CURVE,
  MOCK_TARGET,
  MOCK_TAX_STUBS,
} from "../data/mockRecruiter";
import { kes, maskAccount, maskPhone, normalizeKenyanPhone } from "../data/format";
import {
  hydrateLead,
  loadAudit,
  loadFollowUps,
  loadRecruits,
  pushAuditEntry,
  resetRecruitsStore,
  saveFollowUps,
  saveRecruits,
} from "./recruitsStore";
import {
  loadWalletCommissions,
  loadWalletLedger,
  loadWalletPayouts,
  loadWalletSummary,
  resetWalletStore,
  saveWalletCommissions,
  saveWalletLedger,
  saveWalletPayouts,
  saveWalletSummary,
} from "./walletStore";
import {
  loadReferralAudit,
  loadReferralLedger,
  loadReferralSweeps,
  loadReferrals,
  pushReferralAudit,
  resetReferralsStore,
  saveReferralLedger,
  saveReferralSweeps,
  saveReferrals,
} from "./referralsStore";
import {
  clearLogAnnotations,
  loadLogAnnotations,
  loadLogSyncState,
  pushLogAnnotation,
  saveLogSyncState,
} from "./logsStore";
import {
  loadBroadcasts,
  loadChannelPrefs,
  loadTemplates,
  loadThreads,
  resetCommsStore,
  saveBroadcasts,
  saveChannelPrefs,
  saveTemplates,
  saveThreads,
} from "./commsStore";
import { renderMergeFields } from "../data/mockComms";
import { ESCALATION_TIERS, SUPPORT_TOPICS } from "../data/mockSupport";
import {
  loadFaqVotes,
  loadGuideChecks,
  loadSupportAudit,
  loadSupportTickets,
  pushSupportAudit,
  resetSupportStore,
  saveFaqVotes,
  saveGuideChecks,
  saveSupportTickets,
} from "./supportStore";
import {
  loadAppearance,
  loadConsents,
  loadLoginAlerts,
  loadModelChangeRequests,
  loadProfileExtras,
  loadSecurityState,
  loadSessions,
  loadSettingsAudit,
  pushSettingsAudit,
  resetSettingsStore,
  saveAppearance,
  saveConsents,
  saveModelChangeRequests,
  saveProfileExtras,
  saveSecurityState,
  saveSessions,
} from "./settingsStore";
import type {
  ActivityLogItem,
  AppearancePrefs,
  BonusTier,
  CommissionModel,
  CommissionModelChangeRequest,
  ConsentRecord,
  LoginAlertEvent,
  ProfileExtras,
  RecruiterSession,
  SecurityState,
  SettingsAuditEntry,
  SupportAuditEntry,
  SupportTicket,
  SupportTopic,
  TicketPriority,
  ChangeRequestRecord,
  CommAttachment,
  CommBroadcast,
  CommCategory,
  CommChannel,
  CommChannelPrefs,
  CommMessage,
  CommTemplate,
  CommThread,
  CommissionEntry,
  EarningsPoint,
  EligibilityRegionRule,
  FollowUpTask,
  KitMaterial,
  LeadStatus,
  LogAnnotation,
  LogSyncState,
  OnboardingDraft,
  PayoutEntry,
  RecruitAuditEntry,
  RecruitCommMessage,
  RecruitLead,
  RecruiterAlert,
  RecruiterTarget,
  ReferralAuditEntry,
  ReferralEntry,
  ReferralLedgerEntry,
  ReferralPayoutSweep,
  Region,
  Sector,
  TaxStubRecord,
  WalletLedgerEntry,
  WalletSummary,
} from "../types/workmo";

function delay(min = 320, max = 640): Promise<void> {
  const ms = Math.floor(min + Math.random() * (max - min));
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const recruiterService = {
  async listRecruits(): Promise<RecruitLead[]> {
    await delay(300, 560);
    return loadRecruits();
  },

  async listCommissions(): Promise<CommissionEntry[]> {
    await delay(300, 520);
    return loadWalletCommissions();
  },

  async listReferrals(): Promise<ReferralEntry[]> {
    await delay(300, 520);
    return loadReferrals();
  },

  /* ── R-5 Referrals Network (localStorage-backed, SIMULATED) ── */

  async listReferralLedger(): Promise<ReferralLedgerEntry[]> {
    await delay(300, 520);
    return loadReferralLedger();
  },

  async listReferralSweeps(): Promise<ReferralPayoutSweep[]> {
    await delay(280, 460);
    return loadReferralSweeps();
  },

  async listReferralAudit(): Promise<ReferralAuditEntry[]> {
    await delay(260, 440);
    return loadReferralAudit();
  },

  async createReferralInviteSimulated(input: {
    referredName: string;
    phone: string;
    county: string;
    targetRegion: Region;
    channel: "whatsapp" | "sms" | "both" | "share-link";
    language: "en" | "sw";
    note?: string;
    referralCode: string;
  }): Promise<{ referral: ReferralEntry; inviteRef: string }> {
    await delay(420, 680);
    const list = loadReferrals();
    const maxNum = list.reduce((m, r) => {
      const n = Number(r.id.replace(/\D/g, ""));
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 12);
    const id = `WM-REF-${String(maxNum + 1).padStart(4, "0")}`;
    const inviteRef = `REF-INV-${Math.floor(4500 + Math.random() * 5499)}`;
    const now = new Date().toISOString();

    const referral: ReferralEntry = {
      id,
      referredName: input.referredName.trim(),
      phone: normalizeKenyanPhone(input.phone),
      county: input.county,
      joinedAt: now,
      activeClientsBrought: 0,
      earningsKes: 0,
      status: "onboarding",
      targetRegion: input.targetRegion,
      recruitsBrought: 0,
      creditEvents: 0,
      lastActiveAt: now,
      inviteChannel: input.channel,
      inviteRef,
      note: input.note?.trim() || `Invited via ${input.channel.toUpperCase()} using code ${input.referralCode} (SIMULATED).`,
    };

    saveReferrals([referral, ...list]);
    pushReferralAudit({
      referralId: referral.id,
      referralName: referral.referredName,
      category: "invite",
      action: `SIMULATED ${input.channel.toUpperCase()} recruiter invite (${inviteRef})`,
      actor: "Recruiter Portal (R-5)",
      reason: input.note?.trim() || undefined,
    });
    return { referral, inviteRef };
  },

  async simulateReferralActiveClient(referralId: string): Promise<{
    referral: ReferralEntry;
    credit: ReferralLedgerEntry;
  }> {
    await delay(380, 620);
    const SAMPLE_CLIENTS = [
      "Agnes Mutheu Kioko",
      "Dennis Mwangi Kuria",
      "Mercy Jelagat Kosgei",
      "Rashid Omar Hassan",
      "Wycliffe Simiyu Wanjala",
      "Joyce Nyambura Mwai",
      "Collins Kipkemboi Tanui",
      "Salome Moraa Onsongo",
    ];
    const now = new Date().toISOString();
    const clientName = SAMPLE_CLIENTS[Math.floor(Math.random() * SAMPLE_CLIENTS.length)];
    const clientId = `WM-MBR-${Math.floor(520 + Math.random() * 470)}`;
    const creditId = `WM-COM-REF-${String(Math.floor(20 + Math.random() * 979)).padStart(3, "0")}`;
    const ref = `WM-COM-SIM-${Math.floor(960 + Math.random() * 39)}`;
    const ledgerRef = `WM-LED-2026-${Math.floor(430 + Math.random() * 560)}`;

    const list = loadReferrals();
    let updatedRef: ReferralEntry | null = null;
    const nextList = list.map((r) => {
      if (r.id !== referralId) return r;
      updatedRef = {
        ...r,
        status: r.status === "flagged" ? r.status : "active",
        activeClientsBrought: r.activeClientsBrought + 1,
        recruitsBrought: Math.max((r.recruitsBrought ?? r.activeClientsBrought) + 1, r.activeClientsBrought + 1),
        creditEvents: (r.creditEvents ?? r.activeClientsBrought) + 1,
        earningsKes: r.earningsKes + 50,
        lastActiveAt: now,
      };
      return updatedRef;
    });
    if (!updatedRef) throw new Error("Referred recruiter not found");
    const safeUpdated = updatedRef as ReferralEntry;

    const credit: ReferralLedgerEntry = {
      id: creditId,
      date: now,
      clientId,
      clientName,
      clientRegion: safeUpdated.targetRegion ?? "gulf",
      referredById: safeUpdated.id,
      referredByName: safeUpdated.referredName,
      amountKes: 50,
      ref,
      ledgerRef,
      cycleLabel: "Mar 2026",
      status: "credited",
    };

    saveReferrals(nextList);
    saveReferralLedger([credit, ...loadReferralLedger()]);
    pushReferralAudit({
      referralId: safeUpdated.id,
      referralName: safeUpdated.referredName,
      category: "credit",
      action: `SIMULATED +KES 50 referral credit (${clientName} active)`,
      actor: "Commission Engine (SIM)",
    });

    // Reflect into R-4 wallet store seamlessly
    const wSum = loadWalletSummary();
    const nextBal = wSum.availableBalanceKes + 50;
    saveWalletSummary({
      ...wSum,
      availableBalanceKes: nextBal,
      lifetimeCreditedKes: wSum.lifetimeCreditedKes + 50,
      lastReconciledAt: now,
    });
    saveWalletLedger([
      {
        id: ledgerRef,
        date: now,
        entryType: "commission",
        debitAccount: "EXP:REFERRAL-POOL",
        creditAccount: `WAL:${wSum.walletId}`,
        amountKes: 50,
        sourceRef: creditId,
        balanceAfterKes: nextBal,
        memo: `Referral bonus — ${safeUpdated.referredName} (${clientName})`,
      },
      ...loadWalletLedger(),
    ]);

    return { referral: safeUpdated, credit };
  },

  async nudgeReferralSimulated(referralId: string, channel: "whatsapp" | "sms" | "call", reason: string): Promise<{ ref: string }> {
    await delay(320, 520);
    const list = loadReferrals();
    const found = list.find((r) => r.id === referralId);
    const ref = `REF-${channel.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    pushReferralAudit({
      referralId,
      referralName: found?.referredName,
      category: "invite",
      action: `SIMULATED ${channel.toUpperCase()} nudge (${ref})`,
      actor: "Recruiter Portal (R-5)",
      reason: reason.trim(),
    });
    return { ref };
  },

  async flagReferralFraudSimulated(referralId: string, reason: string): Promise<ReferralEntry> {
    await delay(360, 580);
    const list = loadReferrals();
    let updated: ReferralEntry | null = null;
    const next = list.map((r) => {
      if (r.id !== referralId) return r;
      updated = {
        ...r,
        status: "flagged",
        flaggedReason: reason.trim(),
      };
      return updated;
    });
    if (!updated) throw new Error("Referred recruiter not found");
    saveReferrals(next);
    pushReferralAudit({
      referralId,
      referralName: (updated as ReferralEntry).referredName,
      category: "fraud",
      action: "Flagged for Compliance fraud & clawback review (AD-12)",
      actor: "Recruiter Portal (R-5)",
      reason: reason.trim(),
    });
    return updated;
  },

  async sweepReferralsToWalletSimulated(): Promise<{ sweep: ReferralPayoutSweep; clearedCount: number }> {
    await delay(420, 680);
    const now = new Date().toISOString();
    const ledger = loadReferralLedger();
    const pending = ledger.filter((e) => e.status === "pending");
    const count = pending.length;
    const amountKes = count * 50;
    const ref = `SWP-REF-${Math.floor(260300 + Math.random() * 699)}`;
    const nextLedger: ReferralLedgerEntry[] = ledger.map((e) =>
      e.status === "pending" ? { ...e, status: "credited", ref } : e
    );

    const sweep: ReferralPayoutSweep = {
      id: `WM-RSW-${String(loadReferralSweeps().length + 1).padStart(3, "0")}`,
      date: now,
      cycleLabel: "Mar 2026 (Manual Sim)",
      clientsCount: count || 1,
      amountKes: amountKes || 50,
      destinationWallet: "WM-WAL-0412",
      ref,
      status: "simulated",
    };

    if (count > 0) saveReferralLedger(nextLedger);
    saveReferralSweeps([sweep, ...loadReferralSweeps()]);
    pushReferralAudit({
      category: "sweep",
      action: `SIMULATED referral sweep (${sweep.ref}) · ${kes(sweep.amountKes)} → WM-WAL-0412`,
      actor: "Finance Engine (SIM)",
    });
    return { sweep, clearedCount: count };
  },

  logReferralCodeRegen(oldCode: string, newCode: string, reason: string): void {
    pushReferralAudit({
      category: "code",
      action: `Regenerated invite code ${oldCode} → ${newCode}`,
      actor: "Recruiter Portal (R-5)",
      reason: reason.trim(),
    });
  },

  async exportReferralsCsvSimulated(rows: ReferralEntry[], maskPhones: boolean, reason: string): Promise<{ ref: string; csvPreview: string; rowCount: number }> {
    await delay(360, 560);
    const ref = `EXP-R5-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const header = "ID,Name,Phone,County,Region,Status,RecruitsBrought,ActiveClients,CreditsCount,EarnedKES,JoinedEAT";
    const lines = rows.map((r) =>
      [
        r.id,
        `"${r.referredName.replace(/"/g, '""')}"`,
        maskPhones ? maskPhone(r.phone) : r.phone,
        `"${r.county}"`,
        r.targetRegion ?? "",
        r.status,
        r.recruitsBrought ?? r.activeClientsBrought,
        r.activeClientsBrought,
        r.creditEvents ?? r.activeClientsBrought,
        r.earningsKes,
        r.joinedAt,
      ].join(",")
    );
    pushReferralAudit({
      category: "export",
      action: `Exported ${rows.length} referred recruiters (${maskPhones ? "masked" : "unmasked"})`,
      actor: "Recruiter Portal (R-5)",
      reason: reason.trim(),
    });
    return { ref, csvPreview: [header, ...lines].join("\n"), rowCount: rows.length };
  },

  resetReferralsDemo(): void {
    resetReferralsStore();
  },

  async listPayouts(): Promise<PayoutEntry[]> {
    await delay(320, 560);
    return loadWalletPayouts();
  },

  /* ── R-4 Payment Wallet (localStorage-backed, SIMULATED rails) ── */

  async getWalletSummary(): Promise<WalletSummary> {
    await delay(300, 500);
    return loadWalletSummary();
  },

  async listWalletLedger(): Promise<WalletLedgerEntry[]> {
    await delay(300, 520);
    return loadWalletLedger();
  },

  async listTaxStubs(): Promise<TaxStubRecord[]> {
    await delay(280, 460);
    return MOCK_TAX_STUBS.map((t) => ({ ...t }));
  },

  async submitWithdrawalSimulated(input: {
    amountKes: number;
    rail: "mpesa" | "bank";
    draft: OnboardingDraft;
    note?: string;
  }): Promise<{
    mode: "simulated";
    summary: WalletSummary;
    payout: PayoutEntry;
    ledger: WalletLedgerEntry;
  }> {
    await delay(480, 760);
    const summary = loadWalletSummary();
    if (input.amountKes > summary.availableBalanceKes) {
      throw new Error("Insufficient available wallet balance");
    }
    const now = new Date().toISOString();
    const feeKes = input.rail === "bank" ? 50 : 0;
    const netAmountKes = Math.max(0, input.amountKes - feeKes);
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    const ref = input.rail === "mpesa" ? `UAT${code}SIM` : `EFT${code}SIM`;
    const payouts = loadWalletPayouts();
    const id = `PO-${String(payouts.length + 1).padStart(3, "0")}`;
    const ledgerRef = `WM-LED-2026-${Math.floor(420 + Math.random() * 570)}`;
    const bank = KENYA_BANKS.find((b) => b.id === input.draft.bankId);
    const destination =
      input.rail === "mpesa"
        ? maskPhone(input.draft.mpesaPhone || "+254712849201")
        : `${bank?.name.split(" ")[0] ?? "KCB"} ${maskAccount(input.draft.bankAccountNumber || "128492044821")}`;

    const nextBalance = summary.availableBalanceKes - input.amountKes;
    const nextSummary: WalletSummary = {
      ...summary,
      availableBalanceKes: nextBalance,
      pendingPayoutsKes: summary.pendingPayoutsKes + input.amountKes,
      dailyUsedKes: summary.dailyUsedKes + input.amountKes,
      monthlyUsedKes: summary.monthlyUsedKes + input.amountKes,
      lastReconciledAt: now,
    };

    const payout: PayoutEntry = {
      id,
      ref,
      date: now,
      channel: input.rail,
      destination,
      amountKes: input.amountKes,
      feeKes,
      netAmountKes,
      status: "simulated",
      model: input.draft.commissionModel === "per-head" ? "per-head" : "recurring",
      ledgerRef,
      cycleLabel: "Mar 2026",
      initiatedBy: "recruiter-withdraw",
      note:
        input.note?.trim() ||
        `SIMULATED ${input.rail === "mpesa" ? "M-Pesa Daraja B2C" : "Kenyan Bank EFT"} withdrawal authorised via Wallet PIN + 2FA OTP.`,
    };

    const ledger: WalletLedgerEntry = {
      id: ledgerRef,
      date: now,
      entryType: "withdrawal",
      debitAccount: `WAL:${summary.walletId}`,
      creditAccount: input.rail === "mpesa" ? "ESCROW:MPESA-B2C" : `ESCROW:EFT-${bank?.paybill ?? "522522"}`,
      amountKes: input.amountKes,
      sourceRef: ref,
      balanceAfterKes: nextBalance,
      memo: `SIMULATED withdrawal hold to ${destination}${feeKes > 0 ? ` (fee KES ${feeKes})` : ""}`,
    };

    saveWalletSummary(nextSummary);
    saveWalletPayouts([payout, ...payouts]);
    saveWalletLedger([ledger, ...loadWalletLedger()]);
    return { mode: "simulated", summary: nextSummary, payout, ledger };
  },

  async settlePayoutSimulated(payoutId: string): Promise<{
    summary: WalletSummary;
    payout: PayoutEntry;
  }> {
    await delay(360, 580);
    const payouts = loadWalletPayouts();
    let updated: PayoutEntry | null = null;
    let changed = false;
    const nextPayouts = payouts.map((p) => {
      if (p.id !== payoutId) return p;
      if (p.status === "completed") {
        updated = p;
        return p;
      }
      changed = true;
      updated = { ...p, status: "completed", note: `${p.note ? `${p.note} · ` : ""}Marked settled in demo simulator.` };
      return updated;
    });
    if (!updated) throw new Error("Payout not found");
    const settledPayout = updated as PayoutEntry;
    const summary = loadWalletSummary();
    if (!changed) return { summary, payout: settledPayout };
    const now = new Date().toISOString();
    const nextSummary: WalletSummary = {
      ...summary,
      pendingPayoutsKes: Math.max(0, summary.pendingPayoutsKes - settledPayout.amountKes),
      lifetimeWithdrawnKes: summary.lifetimeWithdrawnKes + settledPayout.amountKes,
      lastReconciledAt: now,
    };
    const settleLedger: WalletLedgerEntry = {
      id: `WM-LED-2026-${Math.floor(500 + Math.random() * 499)}`,
      date: now,
      entryType: "payout",
      debitAccount: settledPayout.channel === "bank" ? "ESCROW:EFT-OUT" : "ESCROW:MPESA-B2C",
      creditAccount: settledPayout.channel === "bank" ? "EXT:BANK-SETTLED" : "EXT:MPESA-SETTLED",
      amountKes: settledPayout.amountKes,
      sourceRef: settledPayout.ref,
      balanceAfterKes: nextSummary.availableBalanceKes,
      memo: `SIMULATED settlement cleared for ${settledPayout.destination}`,
    };
    saveWalletPayouts(nextPayouts);
    saveWalletSummary(nextSummary);
    saveWalletLedger([settleLedger, ...loadWalletLedger()]);
    return { summary: nextSummary, payout: settledPayout };
  },

  async disputePayoutSimulated(
    payoutId: string,
    category: string,
    reason: string
  ): Promise<{ payout: PayoutEntry; ticketRef: string }> {
    await delay(360, 580);
    const ticketRef = `WM-TKT-2026-${Math.floor(4000 + Math.random() * 5999)}`;
    let updated: PayoutEntry | null = null;
    const next = loadWalletPayouts().map((p) => {
      if (p.id !== payoutId) return p;
      updated = {
        ...p,
        disputed: true,
        disputeRef: ticketRef,
        disputeReason: `[${category}] ${reason.trim()}`,
      };
      return updated;
    });
    if (!updated) throw new Error("Payout not found");
    saveWalletPayouts(next);
    return { payout: updated, ticketRef };
  },

  async simulateCommissionCredit(trigger: "solid" | "recurring" | "referral"): Promise<{
    summary: WalletSummary;
    credit: CommissionEntry;
    ledger: WalletLedgerEntry;
  }> {
    await delay(380, 640);
    const now = new Date().toISOString();
    const summary = loadWalletSummary();
    const amountKes = trigger === "solid" ? 500 : trigger === "recurring" ? 350 : 150;
    const id = `WM-COM-2026-${String(Math.floor(120 + Math.random() * 870)).padStart(5, "0")}`;
    const ref = `WM-COM-SIM-${Math.floor(930 + Math.random() * 69)}`;
    const ledgerRef = `WM-LED-2026-${Math.floor(500 + Math.random() * 499)}`;

    const pool =
      trigger === "solid"
        ? { recruitId: "WM-LEAD-0003", recruitName: "Hamza Hassan Abdullahi", region: "gulf" as Region, country: "UAE (Dubai)", note: "SIMULATED solid credit — visa stamped & employer confirmed." }
        : trigger === "recurring"
        ? { recruitId: "WM-LEAD-0001", recruitName: "Brian Otieno Ochieng", region: "gulf" as Region, country: "Saudi Arabia", note: "SIMULATED monthly recurring credit — Riyadh payroll active." }
        : { recruitId: "WM-REF-0004", recruitName: "Collins Omondi Otieno", region: "local" as Region, country: "Kisumu", note: "SIMULATED referral credit — 3 active clients × KES 50." };

    const credit: CommissionEntry = {
      id,
      recruitId: pool.recruitId,
      recruitName: pool.recruitName,
      trigger,
      amountKes,
      date: now,
      ref,
      status: "credited",
      region: pool.region,
      country: pool.country,
      ledgerRef,
      cycleLabel: "Mar 2026",
      activeClientsCount: trigger === "referral" ? 3 : undefined,
      note: pool.note,
    };

    const nextBalance = summary.availableBalanceKes + amountKes;
    const nextSummary: WalletSummary = {
      ...summary,
      availableBalanceKes: nextBalance,
      lifetimeCreditedKes: summary.lifetimeCreditedKes + amountKes,
      lastReconciledAt: now,
    };

    const ledger: WalletLedgerEntry = {
      id: ledgerRef,
      date: now,
      entryType: "commission",
      debitAccount: trigger === "referral" ? "EXP:REFERRAL-POOL" : "EXP:RECRUITER-COM",
      creditAccount: `WAL:${summary.walletId}`,
      amountKes,
      sourceRef: id,
      balanceAfterKes: nextBalance,
      memo: `SIMULATED ${trigger} credit — ${pool.recruitName}`,
    };

    saveWalletSummary(nextSummary);
    saveWalletCommissions([credit, ...loadWalletCommissions()]);
    saveWalletLedger([ledger, ...loadWalletLedger()]);
    return { summary: nextSummary, credit, ledger };
  },

  async runReconciliationSimulated(): Promise<{
    summary: WalletSummary;
    debitsKes: number;
    creditsKes: number;
    deltaKes: number;
    checkedAt: string;
    ref: string;
  }> {
    await delay(460, 740);
    const summary = loadWalletSummary();
    const ledger = loadWalletLedger();
    const total = ledger.reduce((s, e) => s + e.amountKes, 0);
    const checkedAt = new Date().toISOString();
    const nextSummary: WalletSummary = {
      ...summary,
      reconciliationStatus: "SYNCED",
      lastReconciledAt: checkedAt,
    };
    saveWalletSummary(nextSummary);
    return {
      summary: nextSummary,
      debitsKes: total,
      creditsKes: total,
      deltaKes: 0,
      checkedAt,
      ref: `REC-SIM-${Math.floor(10000 + Math.random() * 89999)}`,
    };
  },

  async exportTaxStubSimulated(input: {
    stub: TaxStubRecord | "YTD";
    allStubs: TaxStubRecord[];
    format: "CSV" | "PDF" | "ITAX-STUB";
    maskKraPin: boolean;
    reason: string;
    recruiterName: string;
    walletId: string;
    kraPinMasked: string;
  }): Promise<{ ref: string; preview: string; grossKes: number; whtKes: number; netKes: number }> {
    await delay(380, 620);
    const ref = `TAX-EXP-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const rows = input.stub === "YTD" ? input.allStubs : [input.stub];
    const grossKes = rows.reduce((s, r) => s + r.grossCommissionsKes, 0);
    const whtKes = rows.reduce((s, r) => s + r.whtEstimateKes, 0);
    const netKes = rows.reduce((s, r) => s + r.netPayoutKes, 0);
    const pin = input.maskKraPin ? input.kraPinMasked : "A014882192K (SIM)";

    const header = "Period,CertRef,PerHeadKES,RecurringKES,ReferralKES,GrossKES,WHT5PctEstKES,NetKES,Payouts";
    const lines = rows.map(
      (r) =>
        `${r.periodLabel},${r.certRef},${r.perHeadKes},${r.recurringKes},${r.referralKes},${r.grossCommissionsKes},${r.whtEstimateKes},${r.netPayoutKes},${r.payoutCount}`
    );
    const preview = [
      `# WORKMO RECRUITER TAX STUB (${input.format} · SIMULATED)`,
      `# Recruiter: ${input.recruiterName} | Wallet: ${input.walletId} | KRA PIN: ${pin}`,
      `# Ref: ${ref} | Reason: ${input.reason.trim()}`,
      header,
      ...lines,
      `TOTAL,,,,,${grossKes},${whtKes},${netKes},${rows.reduce((s, r) => s + r.payoutCount, 0)}`,
    ].join("\n");

    return { ref, preview, grossKes, whtKes, netKes };
  },

  resetWalletDemo(): void {
    resetWalletStore();
  },

  async listKitMaterials(): Promise<KitMaterial[]> {
    await delay(280, 420);
    return [...KIT_MATERIALS];
  },

  async listEligibilityRules(): Promise<EligibilityRegionRule[]> {
    await delay(250, 380);
    return [...ELIGIBILITY_RULES];
  },

  /* ── R-2 Command Center ── */

  async getTarget(): Promise<RecruiterTarget> {
    await delay(300, 480);
    return { ...MOCK_TARGET };
  },

  async listAlerts(): Promise<RecruiterAlert[]> {
    await delay(300, 520);
    return [...MOCK_ALERTS];
  },

  async listEarningsCurve(): Promise<EarningsPoint[]> {
    await delay(320, 520);
    return [...MOCK_EARNINGS_CURVE];
  },

  async listBonusTiers(): Promise<BonusTier[]> {
    await delay(260, 420);
    return [...MOCK_BONUS_TIERS];
  },

  async listFollowUps(): Promise<FollowUpTask[]> {
    await delay(300, 520);
    return loadFollowUps();
  },

  /* ── R-3 Recruits CRUD & Simulated Integrations ── */

  async listRecruitAudit(): Promise<RecruitAuditEntry[]> {
    await delay(280, 480);
    return loadAudit();
  },

  async createRecruit(input: {
    recruiterId: string;
    referralCode: string;
    name: string;
    phone: string;
    email?: string;
    county: string;
    town?: string;
    sector: Sector;
    targetRegion: Region;
    targetRole: string;
    contractInterest: string;
    inviteChannel: "whatsapp" | "sms" | "both";
    inviteLanguage: "en" | "sw";
    notes: string;
    scheduleFollowUp?: boolean;
    followUpDate?: string;
  }): Promise<{ lead: RecruitLead; inviteRef: string; followUp?: FollowUpTask }> {
    await delay(420, 680);
    const existing = loadRecruits();
    const maxNum = existing.reduce((m, l) => {
      const parsed = Number(l.id.replace(/\D/g, ""));
      return Number.isFinite(parsed) ? Math.max(m, parsed) : m;
    }, 14);
    const id = `WM-LEAD-${String(maxNum + 1).padStart(4, "0")}`;
    const now = new Date().toISOString();
    const phone = normalizeKenyanPhone(input.phone);
    const inviteRef = `INV-SIM-${String(Math.floor(10000 + Math.random() * 89999))}`;
    const first = input.name.trim().split(/\s+/)[0];

    const welcomeBody =
      input.inviteLanguage === "sw"
        ? `Habari ${first}! Umesajiliwa na mwakilishi wa WORKMO kwa nafasi ya ${input.targetRole}. Fungua link hii ya bure ukitumia code ${input.referralCode}: workmo.co.ke/apply?ref=${input.referralCode}&lead=${id}. Hakuna rushwa!`
        : `Hello ${first}! Your WORKMO recruiter added you for ${input.targetRole}. Finish your free signup with code ${input.referralCode}: workmo.co.ke/apply?ref=${input.referralCode}&lead=${id}. Zero upfront bribes.`;

    const lead = hydrateLead({
      id,
      recruiterId: input.recruiterId || "WM-RCT-0412",
      name: input.name.trim(),
      phone,
      email: input.email?.trim() || undefined,
      county: input.county,
      town: input.town?.trim() || undefined,
      sector: input.sector,
      targetRegion: input.targetRegion,
      targetRole: input.targetRole.trim(),
      contractInterest: input.contractInterest,
      source: `Add Wizard (${input.inviteChannel.toUpperCase()})`,
      status: "new",
      recruitedAt: now,
      lastFollowUpAt: now,
      inviteSentAt: now,
      inviteChannel: input.inviteChannel,
      docsReady: 0,
      docsTotal: input.targetRegion === "local" ? 4 : 5,
      commissioned: false,
      commissionKes: 0,
      projectedKes: 500,
      notes: input.notes.trim() || `Invite dispatched (${inviteRef}); stays pending until client completes signup.`,
      statusTrail: [
        {
          status: "new",
          at: now,
          actor: "Recruiter Portal (R-3)",
          note: `Brief details submitted with DPA 2019 consent. Invite ${inviteRef} queued via ${input.inviteChannel.toUpperCase()} (SIMULATED).`,
        },
      ],
      comms: [
        {
          id: `msg-${id}-1`,
          channel: input.inviteChannel === "sms" ? "sms" : "whatsapp",
          direction: "outbound",
          body: welcomeBody,
          at: now,
          status: "simulated-queued",
          ref: inviteRef,
        },
      ],
    });

    saveRecruits([lead, ...existing]);
    pushAuditEntry({
      leadId: lead.id,
      leadName: lead.name,
      category: "lead",
      action: `Added recruit & queued ${input.inviteChannel.toUpperCase()} invite (${inviteRef})`,
      actor: "Recruiter Portal",
      after: "new",
    });

    let createdFu: FollowUpTask | undefined;
    if (input.scheduleFollowUp) {
      const due = input.followUpDate
        ? new Date(input.followUpDate).toISOString()
        : new Date(Date.now() + 48 * 3600 * 1000).toISOString();
      createdFu = {
        id: `FU-${Math.floor(1000 + Math.random() * 8999)}`,
        leadId: lead.id,
        leadName: lead.name,
        phone,
        dueAt: due,
        channel: input.inviteChannel === "sms" ? "sms" : "whatsapp",
        status: "upcoming",
        note: `Check whether ${first} opened invite ${inviteRef} and started signup.`,
      };
      saveFollowUps([createdFu, ...loadFollowUps()]);
    }

    return { lead, inviteRef, followUp: createdFu };
  },

  async updateRecruit(
    leadId: string,
    patch: Partial<
      Pick<
        RecruitLead,
        "name" | "phone" | "email" | "county" | "town" | "sector" | "targetRegion" | "targetRole" | "contractInterest" | "notes"
      >
    >
  ): Promise<RecruitLead> {
    await delay(300, 480);
    const list = loadRecruits();
    let updated: RecruitLead | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      const beforeRole = l.targetRole;
      const merged: RecruitLead = {
        ...l,
        ...patch,
        phone: patch.phone ? normalizeKenyanPhone(patch.phone) : l.phone,
      };
      updated = merged;
      pushAuditEntry({
        leadId: l.id,
        leadName: merged.name,
        category: "lead",
        action: "Updated brief recruit details",
        actor: "Recruiter Portal",
        before: beforeRole !== merged.targetRole ? beforeRole : undefined,
        after: beforeRole !== merged.targetRole ? merged.targetRole : "details saved",
      });
      return merged;
    });
    if (!updated) throw new Error("Lead not found");
    saveRecruits(next);
    return updated;
  },

  async sendLeadMessageSimulated(
    leadId: string,
    channel: RecruitCommMessage["channel"],
    body: string,
    reason?: string
  ): Promise<{ lead: RecruitLead; message: RecruitCommMessage; ref: string }> {
    await delay(320, 540);
    const now = new Date().toISOString();
    const ref = `${channel.toUpperCase()}-SIM-${leadId.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`;
    const message: RecruitCommMessage = {
      id: `msg-${Date.now()}`,
      channel,
      direction: "outbound",
      body: body.trim(),
      at: now,
      status: channel === "call" ? "logged" : "simulated-queued",
      ref,
    };
    const list = loadRecruits();
    let updated: RecruitLead | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      updated = {
        ...l,
        lastFollowUpAt: now,
        comms: [message, ...(l.comms ?? [])],
      };
      pushAuditEntry({
        leadId: l.id,
        leadName: l.name,
        category: "comms",
        action: `SIMULATED ${channel.toUpperCase()} message (${ref})`,
        actor: channel === "whatsapp" ? "WhatsApp API (SIM)" : channel === "sms" ? "Africa's Talking (SIM)" : "Recruiter Portal",
        reason,
      });
      return updated;
    });
    if (!updated) throw new Error("Lead not found");
    saveRecruits(next);
    return { lead: updated, message, ref };
  },

  async resendInviteSimulated(
    leadId: string,
    channel: "whatsapp" | "sms" | "both",
    messageBody: string
  ): Promise<{ lead: RecruitLead; ref: string }> {
    await delay(340, 580);
    const now = new Date().toISOString();
    const ref = `INV-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const msg: RecruitCommMessage = {
      id: `msg-${Date.now()}`,
      channel: channel === "sms" ? "sms" : "whatsapp",
      direction: "outbound",
      body: messageBody,
      at: now,
      status: "simulated-queued",
      ref,
    };
    const list = loadRecruits();
    let updated: RecruitLead | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      updated = {
        ...l,
        inviteSentAt: now,
        inviteChannel: channel,
        lastFollowUpAt: now,
        comms: [msg, ...(l.comms ?? [])],
      };
      pushAuditEntry({
        leadId: l.id,
        leadName: l.name,
        category: "comms",
        action: `Re-sent signup invite via ${channel.toUpperCase()} (${ref})`,
        actor: "Recruiter Portal",
      });
      return updated;
    });
    if (!updated) throw new Error("Lead not found");
    saveRecruits(next);
    return { lead: updated, ref };
  },

  async simulateStatusAdvance(leadId: string): Promise<{ lead: RecruitLead; previous: LeadStatus; nextStatus: LeadStatus }> {
    await delay(380, 620);
    const transition: Record<LeadStatus, { next: LeadStatus; actor: string; note: string } | null> = {
      new: { next: "pending", actor: "Client Signup (SIM)", note: "Recruit clicked invite link and began uploading National ID." },
      inactive: { next: "pending", actor: "Client Signup (SIM)", note: "Re-engaged recruit resumed WORKMO signup flow." },
      pending: { next: "active", actor: "Verification Team (SIM)", note: "KYC verified; recruit is now actively applying for jobs." },
      active: { next: "onboarded", actor: "E-Sign Service (SIM)", note: "Financing contract e-signed; visa & medical queued." },
      onboarded: { next: "solid", actor: "Employer Feed (SIM)", note: "Job officially acquired & verified — KES 500 commission credited." },
      solid: null,
    };

    const now = new Date().toISOString();
    const list = loadRecruits();
    let out: { lead: RecruitLead; previous: LeadStatus; nextStatus: LeadStatus } | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      const step = transition[l.status];
      if (!step) return l;
      const isSolid = step.next === "solid";
      const updated: RecruitLead = {
        ...l,
        status: step.next,
        commissioned: isSolid ? true : l.commissioned,
        commissionKes: isSolid ? 500 : l.commissionKes,
        projectedKes: 500,
        docsReady: isSolid ? l.docsTotal ?? 5 : Math.min(l.docsTotal ?? 5, (l.docsReady ?? 0) + 1),
        memberId: l.memberId ?? (step.next === "active" || step.next === "onboarded" || isSolid ? `WM-MBR-${Math.floor(500 + Math.random() * 499)}` : undefined),
        statusTrail: [...l.statusTrail, { status: step.next, at: now, actor: step.actor, note: step.note }],
      };
      out = { lead: updated, previous: l.status, nextStatus: step.next };
      pushAuditEntry({
        leadId: l.id,
        leadName: l.name,
        category: "status",
        action: isSolid ? "SIMULATED system advance → SOLID (KES 500 vested)" : `SIMULATED system advance → ${step.next}`,
        actor: step.actor,
        before: l.status,
        after: step.next,
      });
      return updated;
    });
    if (!out) throw new Error("Lead is already solid or not found");
    saveRecruits(next);
    return out;
  },

  async archiveRecruit(leadId: string, reason: string): Promise<RecruitLead> {
    await delay(300, 480);
    const list = loadRecruits();
    let updated: RecruitLead | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      updated = { ...l, archived: true, archiveReason: reason.trim() };
      pushAuditEntry({
        leadId: l.id,
        leadName: l.name,
        category: "lead",
        action: "Archived lead from active table",
        actor: "Recruiter Portal",
        reason: reason.trim(),
      });
      return updated;
    });
    if (!updated) throw new Error("Lead not found");
    saveRecruits(next);
    return updated;
  },

  async restoreRecruit(leadId: string): Promise<RecruitLead> {
    await delay(280, 420);
    const list = loadRecruits();
    let updated: RecruitLead | null = null;
    const next = list.map((l) => {
      if (l.id !== leadId) return l;
      updated = { ...l, archived: false, archiveReason: undefined };
      pushAuditEntry({
        leadId: l.id,
        leadName: l.name,
        category: "lead",
        action: "Restored archived lead",
        actor: "Recruiter Portal",
      });
      return updated;
    });
    if (!updated) throw new Error("Lead not found");
    saveRecruits(next);
    return updated;
  },

  async scheduleFollowUp(input: {
    lead: RecruitLead;
    channel: "whatsapp" | "sms" | "call";
    dueAt: string;
    note: string;
  }): Promise<FollowUpTask> {
    await delay(300, 480);
    const dueIso = new Date(input.dueAt).toISOString();
    const task: FollowUpTask = {
      id: `FU-${Math.floor(1000 + Math.random() * 8999)}`,
      leadId: input.lead.id,
      leadName: input.lead.name,
      phone: input.lead.phone,
      dueAt: dueIso,
      channel: input.channel,
      status: Date.parse(dueIso) < Date.now() + 24 * 3600 * 1000 ? "today" : "upcoming",
      note: input.note.trim(),
    };
    saveFollowUps([task, ...loadFollowUps()]);
    pushAuditEntry({
      leadId: input.lead.id,
      leadName: input.lead.name,
      category: "followup",
      action: `Scheduled ${input.channel.toUpperCase()} follow-up`,
      actor: "Recruiter Portal",
      reason: input.note.trim(),
    });
    return task;
  },

  async rescheduleFollowUp(id: string, dueAt: string, reason: string): Promise<FollowUpTask> {
    await delay(280, 420);
    const dueIso = new Date(dueAt).toISOString();
    let updated: FollowUpTask | null = null;
    const next = loadFollowUps().map((f) => {
      if (f.id !== id) return f;
      updated = {
        ...f,
        dueAt: dueIso,
        status: Date.parse(dueIso) < Date.now() + 24 * 3600 * 1000 ? "today" : "upcoming",
      };
      pushAuditEntry({
        leadId: f.leadId,
        leadName: f.leadName,
        category: "followup",
        action: `Rescheduled follow-up ${f.id}`,
        actor: "Recruiter Portal",
        before: f.dueAt,
        after: dueIso,
        reason: reason.trim(),
      });
      return updated;
    });
    if (!updated) throw new Error("Follow-up not found");
    saveFollowUps(next);
    return updated;
  },

  async completeFollowUp(id: string): Promise<FollowUpTask> {
    await delay(260, 400);
    const now = new Date().toISOString();
    let updated: FollowUpTask | null = null;
    const next = loadFollowUps().map((f) => {
      if (f.id !== id) return f;
      updated = { ...f, status: "completed", completedAt: now };
      pushAuditEntry({
        leadId: f.leadId,
        leadName: f.leadName,
        category: "followup",
        action: `Completed ${f.channel.toUpperCase()} follow-up ${f.id}`,
        actor: "Recruiter Portal",
      });
      return updated;
    });
    if (!updated) throw new Error("Follow-up not found");
    saveFollowUps(next);
    return updated;
  },

  async bulkNudgeSimulated(
    leads: RecruitLead[],
    channel: "whatsapp" | "sms" | "call",
    message: string,
    reason: string
  ): Promise<{ ref: string; count: number }> {
    await delay(420, 680);
    const ref = `BLK-${channel.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    const now = new Date().toISOString();
    const idSet = new Set(leads.map((l) => l.id));
    const next = loadRecruits().map((l) => {
      if (!idSet.has(l.id)) return l;
      const first = l.name.split(/\s+/)[0];
      const msg: RecruitCommMessage = {
        id: `msg-${Date.now()}-${l.id}`,
        channel,
        direction: "outbound",
        body: message.replace(/\{\{NAME\}\}/g, first),
        at: now,
        status: channel === "call" ? "logged" : "simulated-queued",
        ref,
      };
      return { ...l, lastFollowUpAt: now, comms: [msg, ...(l.comms ?? [])] };
    });
    saveRecruits(next);
    pushAuditEntry({
      category: "comms",
      action: `SIMULATED bulk ${channel.toUpperCase()} nudge to ${leads.length} recruits (${ref})`,
      actor: "Recruiter Portal",
      reason: reason.trim(),
    });
    return { ref, count: leads.length };
  },

  async exportRecruitsSimulated(
    rows: RecruitLead[],
    options: { format: "CSV" | "XLSX" | "PDF"; maskPhones: boolean; includeAudit: boolean; reason: string }
  ): Promise<{ ref: string; csvPreview: string; rowCount: number }> {
    await delay(380, 620);
    const ref = `EXP-R3-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const header = [
      "ID",
      "Name",
      "Phone",
      "County",
      "Sector",
      "Region",
      "Target Role",
      "Status",
      "Recruited At (EAT)",
      "Commissioned",
      "Commission KES",
      "Projected KES",
    ].join(",");
    const lines = rows.map((r) =>
      [
        r.id,
        `"${r.name.replace(/"/g, '""')}"`,
        options.maskPhones ? maskPhone(r.phone) : r.phone,
        `"${r.county}"`,
        r.sector ?? "",
        r.targetRegion,
        `"${r.targetRole.replace(/"/g, '""')}"`,
        r.status,
        r.recruitedAt,
        r.commissioned ? "Yes" : "No",
        r.commissionKes,
        r.projectedKes,
      ].join(",")
    );
    const csvPreview = [header, ...lines].join("\n");
    pushAuditEntry({
      category: "export",
      action: `Exported ${rows.length} recruits as ${options.format} (${options.maskPhones ? "phones masked" : "phones unmasked"})`,
      actor: "Recruiter Portal",
      reason: options.reason.trim(),
    });
    return { ref, csvPreview, rowCount: rows.length };
  },

  logPhoneReveal(lead: RecruitLead): void {
    pushAuditEntry({
      leadId: lead.id,
      leadName: lead.name,
      category: "privacy",
      action: "Revealed masked phone number (DPA 2019 audit)",
      actor: "Recruiter Portal",
    });
  },

  resetRecruitsDemo(): void {
    resetRecruitsStore();
  },

  async nudgeLeadSimulated(leadId: string, channel: "whatsapp" | "sms" | "call"): Promise<{
    ok: true;
    mode: "simulated";
    ref: string;
    channel: "whatsapp" | "sms" | "call";
  }> {
    await delay(320, 520);
    return {
      ok: true,
      mode: "simulated",
      ref: `${channel.toUpperCase()}-SIM-${leadId.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`,
      channel,
    };
  },

  async sendOtpSimulated(phone: string): Promise<{ ok: true; mode: "simulated"; ref: string; note: string }> {
    await delay(380, 620);
    const ref = `AT-SMS-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    return {
      ok: true,
      mode: "simulated",
      ref,
      note: `Africa's Talking SMS OTP simulated to ${phone}. Use code 482910 (or any 6 digits).`,
    };
  },

  async shareWhatsAppSimulated(code: string): Promise<{ ok: true; mode: "simulated"; ref: string }> {
    await delay(350, 550);
    return {
      ok: true,
      mode: "simulated",
      ref: `WA-SIM-${code.slice(-4)}-${Math.floor(100 + Math.random() * 899)}`,
    };
  },

  async submitOnboarding(draft: OnboardingDraft): Promise<{
    ok: true;
    mode: "simulated";
    recruiterId: string;
    referralCode: string;
    submittedAt: string;
    ledgerRef: string;
  }> {
    await delay(550, 780);
    const recruiterId = `WM-RCT-${String(Math.floor(1000 + Math.random() * 8999))}`;
    return {
      ok: true,
      mode: "simulated",
      recruiterId,
      referralCode: draft.referralCode,
      submittedAt: new Date().toISOString(),
      ledgerRef: `WM-LED-ONB-${Math.floor(100000 + Math.random() * 899999)}`,
    };
  },

  async submitChangeRequest(payload: Omit<ChangeRequestRecord, "id" | "submittedAt" | "status">): Promise<ChangeRequestRecord> {
    await delay(420, 680);
    return {
      ...payload,
      id: `WM-CR-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      submittedAt: new Date().toISOString(),
      status: "queued-simulated",
    };
  },

  async scanIdOcrSimulated(fileName: string): Promise<{
    ok: true;
    mode: "simulated";
    fullName: string;
    nationalId: string;
    dateOfBirth: string;
    confidence: number;
    fileName: string;
  }> {
    await delay(500, 760);
    return {
      ok: true,
      mode: "simulated",
      fullName: "Nadia Wambui Kariuki",
      nationalId: "34819204",
      dateOfBirth: "1995-06-14",
      confidence: 97.4,
      fileName,
    };
  },

  /* ══ R-6 Records & Logs (aggregates every local store, SIMULATED) ══ */

  async listActivityLog(): Promise<ActivityLogItem[]> {
    await delay(320, 560);
    const leads = loadRecruits();
    const items: ActivityLogItem[] = [];

    for (const l of leads) {
      items.push({
        id: `ev-added-${l.id}`,
        kind: "recruit-added",
        at: l.recruitedAt,
        title: `Recruit added · ${l.name}`,
        detail: l.notes,
        actor: l.source ?? "Recruiter Portal",
        leadId: l.id,
        leadName: l.name,
        ref: l.id,
      });

      let prevStatus: LeadStatus | undefined;
      for (const t of l.statusTrail) {
        items.push({
          id: `ev-st-${l.id}-${t.at}`,
          kind: "status-change",
          at: t.at,
          title: `${t.status.charAt(0).toUpperCase() + t.status.slice(1)} · ${l.name}`,
          detail: t.note ?? `Advanced by ${t.actor}`,
          actor: t.actor,
          leadId: l.id,
          leadName: l.name,
          fromStatus: prevStatus,
          toStatus: t.status,
          ref: l.id,
        });
        prevStatus = t.status;
      }

      for (const m of l.comms ?? []) {
        const channelActor =
          m.direction === "inbound"
            ? l.name
            : m.channel === "whatsapp"
            ? "WhatsApp Cloud API (SIM)"
            : m.channel === "sms"
            ? "Africa's Talking (SIM)"
            : "Recruiter Portal";
        items.push({
          id: `ev-cm-${m.id}`,
          kind: "comms",
          at: m.at,
          title: `${m.channel.toUpperCase()} ${m.direction === "inbound" ? "inbound" : "outbound"} · ${l.name}`,
          detail: m.body,
          actor: channelActor,
          leadId: l.id,
          leadName: l.name,
          channel: m.channel,
          ref: m.ref ?? m.id,
        });
      }
    }

    for (const c of loadWalletCommissions()) {
      items.push({
        id: `ev-cm-${c.id}`,
        kind: "commission",
        at: c.date,
        title: `${c.trigger === "solid" ? "Solid credit" : c.trigger === "recurring" ? "Recurring credit" : "Referral credit"} · ${kes(c.amountKes)}`,
        detail: `${c.recruitName} (${c.recruitId}) — ${c.note ?? c.status}`,
        actor: c.status === "projected" ? "Projection Engine" : "Commission Engine",
        leadId: c.recruitId.startsWith("WM-LEAD") ? c.recruitId : undefined,
        leadName: c.recruitName,
        amountKes: c.amountKes,
        ref: c.ref,
        hmac: `sha256:sim-${c.id.slice(-6).toLowerCase()}`,
      });
    }

    for (const p of loadWalletPayouts()) {
      items.push({
        id: `ev-po-${p.id}`,
        kind: "payout",
        at: p.date,
        title: `Payout ${p.channel.toUpperCase()} · ${kes(p.amountKes)}`,
        detail: `${p.ref} → ${p.destination} · ${p.status}${p.note ? ` — ${p.note}` : ""}`,
        actor: p.initiatedBy === "recruiter-withdraw" ? "Recruiter Withdrawal" : p.initiatedBy === "monthly-batch" ? "Monthly Batch (EAT)" : "Auto Instant-on-Solid",
        amountKes: p.amountKes,
        ref: p.ref,
        hmac: `sha256:sim-${p.id.toLowerCase()}`,
      });
    }

    for (const f of loadFollowUps()) {
      items.push({
        id: `ev-fu-${f.id}`,
        kind: "followup",
        at: f.completedAt ?? f.dueAt,
        title: `${f.status === "completed" ? "Follow-up completed" : `Follow-up ${f.status}`} · ${f.leadName}`,
        detail: `[${f.channel.toUpperCase()}] ${f.note}`,
        actor: f.status === "completed" ? "Recruiter Portal" : "Follow-up Scheduler",
        leadId: f.leadId,
        leadName: f.leadName,
        ref: f.id,
      });
    }

    for (const r of loadReferralAudit()) {
      items.push({
        id: `ev-ra-${r.id}`,
        kind: "referral",
        at: r.at,
        title: r.action,
        detail: r.reason ?? `Referral event recorded for ${r.referralName ?? "your network"}`,
        actor: r.actor,
        leadName: r.referralName,
        ref: r.referralId,
        hmac: r.hmac,
      });
    }

    for (const a of loadAudit()) {
      items.push({
        id: `ev-au-${a.id}`,
        kind: "audit",
        at: a.at,
        title: a.action,
        detail: `${a.before && a.after ? `${a.before} → ${a.after} · ` : ""}${a.reason ? `Reason: ${a.reason} · ` : ""}Actor: ${a.actor}`,
        actor: a.actor,
        leadId: a.leadId,
        leadName: a.leadName,
        ref: a.leadId ?? a.id,
        hmac: a.hmac,
      });
    }

    for (const ann of loadLogAnnotations()) {
      if (ann.eventId.startsWith("system:")) continue;
      items.push({
        id: `ev-an-${ann.id}`,
        kind: "audit",
        at: ann.at,
        title: `${ann.type === "note" ? "Annotation" : ann.type === "reviewed" ? "Marked reviewed" : "Discrepancy raised"} · log event`,
        detail: ann.body,
        actor: ann.actor,
        ref: ann.ref,
        hmac: ann.hmac,
      });
    }

    return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  },

  async listLogAnnotations(): Promise<LogAnnotation[]> {
    await delay(240, 400);
    return loadLogAnnotations();
  },

  async getLogSyncState(): Promise<LogSyncState> {
    await delay(220, 380);
    return loadLogSyncState();
  },

  async addLogAnnotation(input: {
    eventId: string;
    ref?: string;
    type: LogAnnotation["type"];
    body: string;
    actor: string;
  }): Promise<LogAnnotation> {
    await delay(320, 520);
    return pushLogAnnotation(input);
  },

  async verifyLogChainSimulated(): Promise<{ state: LogSyncState; eventsChecked: number; drift: number }> {
    await delay(460, 740);
    const now = new Date().toISOString();
    const state: LogSyncState = {
      ...loadLogSyncState(),
      chainStatus: "SYNCED",
      checkedAt: now,
      checkedRef: `REC-SIM-${Math.floor(10000 + Math.random() * 89999)}`,
    };
    saveLogSyncState(state);
    const eventsChecked = loadRecruits().reduce(
      (sum, l) => sum + l.statusTrail.length + (l.comms?.length ?? 0) + 1,
      0
    ) + loadWalletCommissions().length + loadWalletPayouts().length + loadFollowUps().length;
    return { state, eventsChecked, drift: 0 };
  },

  async resyncLogsSimulated(): Promise<{ state: LogSyncState; merged: number }> {
    await delay(420, 700);
    const state: LogSyncState = {
      ...loadLogSyncState(),
      refreshedAt: new Date().toISOString(),
      chainStatus: "SYNCED",
    };
    saveLogSyncState(state);
    const merged =
      loadRecruits().reduce((s, l) => s + 1 + l.statusTrail.length + (l.comms?.length ?? 0), 0) +
      loadWalletCommissions().length +
      loadWalletPayouts().length +
      loadFollowUps().length +
      loadReferralAudit().length +
      loadAudit().length;
    return { state, merged };
  },

  async exportLogsSimulated(input: {
    rows: ActivityLogItem[];
    format: "CSV" | "XLSX" | "JSON";
    scope: "filtered" | "timeline" | "money";
    maskLeads: boolean;
    includeHmac: boolean;
    reason: string;
    recruiterName: string;
    walletId: string;
  }): Promise<{ ref: string; preview: string; rowCount: number }> {
    await delay(420, 680);
    const ref = `EXP-R6-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    let rows = input.rows;
    if (input.scope === "timeline") rows = rows.filter((r) => ["recruit-added", "status-change", "followup"].includes(r.kind));
    if (input.scope === "money") rows = rows.filter((r) => ["commission", "payout"].includes(r.kind));

    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ["Timestamp (EAT)", "Kind", "Title", "Actor", "Lead ID", "Amount KES", "Ref"]
      .concat(input.includeHmac ? ["HMAC"] : [])
      .join(",");
    const lines = rows.slice(0, 40).map((r) =>
      [
        r.at,
        r.kind,
        esc(r.title),
        esc(r.actor),
        input.maskLeads && r.leadId ? `${r.leadId.slice(0, 8)}•••` : r.leadId ?? "",
        r.amountKes ?? "",
        r.ref ?? "",
      ]
        .concat(input.includeHmac ? [r.hmac ?? "sha256:sim-missing"] : [])
        .join(",")
    );

    const preview =
      input.format === "JSON"
        ? JSON.stringify(rows.slice(0, 4).map((r) => ({ at: r.at, kind: r.kind, title: r.title, actor: r.actor })), null, 2)
        : [
            `# WORKMO ACTIVITY LOG EXPORT (${input.format} · SIMULATED)`,
            `# Recruiter: ${input.recruiterName} | Wallet: ${input.walletId} | Ref: ${ref}`,
            `# Scope: ${input.scope} | Rows: ${rows.length} | Reason: ${input.reason.trim()}`,
            header,
            ...lines,
          ].join("\n");

    const sync = loadLogSyncState();
    saveLogSyncState({
      ...sync,
      lastExportAt: new Date().toISOString(),
      lastExportRef: ref,
    });

    return { ref, preview, rowCount: rows.length };
  },

  async clearLogCacheSimulated(reason: string): Promise<{ annotations: LogAnnotation[]; preserved: number }> {
    await delay(340, 560);
    const preserved =
      loadRecruits().length +
      loadFollowUps().length +
      loadWalletCommissions().length +
      loadWalletPayouts().length;
    return { annotations: clearLogAnnotations(reason), preserved };
  },

  resetLogAnnotationsDemo(): void {
    clearLogAnnotations("Demo annotation cache reset");
  },

  /* ══ R-7 Communications (localStorage-backed, SIMULATED channels) ══ */

  async listThreads(): Promise<CommThread[]> {
    await delay(300, 540);
    return loadThreads().sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt));
  },

  async listBroadcasts(): Promise<CommBroadcast[]> {
    await delay(280, 480);
    return loadBroadcasts().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  },

  async listTemplates(): Promise<CommTemplate[]> {
    await delay(260, 440);
    return loadTemplates();
  },

  async getChannelPrefs(): Promise<CommChannelPrefs> {
    await delay(240, 420);
    return loadChannelPrefs();
  },

  async sendThreadMessageSimulated(input: {
    threadId: string;
    body: string;
    channel: CommChannel;
    attachments?: CommAttachment[];
  }): Promise<{ thread: CommThread; message: CommMessage; ref: string }> {
    await delay(320, 560);
    const now = new Date().toISOString();
    const ref = `${input.channel.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    const message: CommMessage = {
      id: `m-${Date.now()}`,
      direction: "outbound",
      body: input.body.trim(),
      at: now,
      channel: input.channel,
      status: input.channel === "inapp" ? "delivered-sim" : "queued-sim",
      attachments: input.attachments && input.attachments.length > 0 ? input.attachments : undefined,
      ref,
    };
    let updated: CommThread | null = null;
    const next = loadThreads().map((t) => {
      if (t.id !== input.threadId) return t;
      updated = { ...t, channel: input.channel, lastAt: now, archived: false, messages: [...t.messages, message] };
      return updated;
    });
    if (!updated) throw new Error("Thread not found");
    saveThreads(next);
    return { thread: updated, message, ref };
  },

  async simulateInboundReply(threadId: string): Promise<{ thread: CommThread; message: CommMessage } | null> {
    await delay(200, 360);
    const thread = loadThreads().find((t) => t.id === threadId);
    if (!thread) return null;
    const REPLIES: Record<CommCategory, string[]> = {
      recruit: [
        "Asante! Nimepokea. Nitaangalia na nikujibu leo jioni.",
        "Sawa kabisa, nimeupload document sasa hivi.",
        "Thank you — I will call you after work around 6 PM.",
      ],
      support: [
        "Thanks for the update. We have logged it on your ticket and a specialist will respond within SLA (24h).",
        "Received. Compliance has been notified (SIMULATED).",
      ],
      finance: [
        "Noted. The payout is visible in the 17:00 EAT B2C batch — you will see the receipt in R-4.",
        "Thanks — we have flagged this for the next reconciliation run (SIMULATED).",
      ],
      broadcast: ["Thanks for confirming. See you at the drive!"],
    };
    const pool = REPLIES[thread.category];
    const now = new Date().toISOString();
    const message: CommMessage = {
      id: `m-in-${Date.now()}`,
      direction: "inbound",
      body: pool[Math.floor(Math.random() * pool.length)],
      at: now,
      channel: thread.channel,
      status: "received",
    };
    let updated: CommThread | null = null;
    const next = loadThreads().map((t) => {
      if (t.id !== threadId) return t;
      updated = { ...t, unread: t.unread + 1, lastAt: now, messages: [...t.messages, message] };
      return updated;
    });
    if (!updated) return null;
    saveThreads(next);
    return { thread: updated, message };
  },

  async createThreadMessageSimulated(input: {
    recipientKind: CommCategory;
    recipientId: string;
    recipientName: string;
    recipientRole: string;
    leadId?: string;
    phone?: string;
    subject: string;
    body: string;
    channel: CommChannel;
    attachments?: CommAttachment[];
  }): Promise<{ thread: CommThread; ref: string; reused: boolean }> {
    await delay(360, 620);
    const now = new Date().toISOString();
    const ref = `${input.channel.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    const message: CommMessage = {
      id: `m-${Date.now()}`,
      direction: "outbound",
      body: input.body.trim(),
      at: now,
      channel: input.channel,
      status: input.channel === "inapp" ? "delivered-sim" : "queued-sim",
      attachments: input.attachments && input.attachments.length > 0 ? input.attachments : undefined,
      ref,
    };
    const threads = loadThreads();
    const existing = threads.find(
      (t) => t.category === input.recipientKind && t.participantRef === input.recipientId && !t.archived
    );
    if (existing) {
      const updated: CommThread = {
        ...existing,
        subject: existing.subject,
        channel: input.channel,
        lastAt: now,
        messages: [...existing.messages, message],
      };
      saveThreads(threads.map((t) => (t.id === existing.id ? updated : t)));
      return { thread: updated, ref, reused: true };
    }
    const maxNum = threads.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, "")) || 0), 12);
    const thread: CommThread = {
      id: `WM-THR-${String(maxNum + 1).padStart(4, "0")}`,
      category: input.recipientKind,
      subject: input.subject.trim(),
      participantName: input.recipientName,
      participantRole: input.recipientRole,
      participantRef: input.recipientId,
      leadId: input.leadId,
      phone: input.phone,
      channel: input.channel,
      unread: 0,
      pinned: false,
      archived: false,
      lastAt: now,
      messages: [message],
    };
    saveThreads([thread, ...threads]);
    return { thread, ref, reused: false };
  },

  async markThreadReadSimulated(threadId: string, unread: boolean): Promise<void> {
    await delay(120, 240);
    saveThreads(loadThreads().map((t) => (t.id === threadId ? { ...t, unread: unread ? Math.max(1, t.unread) : 0 } : t)));
  },

  async markAllThreadsRead(): Promise<number> {
    await delay(260, 420);
    const threads = loadThreads();
    const count = threads.reduce((s, t) => s + t.unread, 0);
    saveThreads(threads.map((t) => ({ ...t, unread: 0 })));
    return count;
  },

  async pinThread(threadId: string, pinned: boolean): Promise<void> {
    await delay(120, 240);
    saveThreads(loadThreads().map((t) => (t.id === threadId ? { ...t, pinned } : t)));
  },

  async archiveThread(threadId: string, archived: boolean, reason?: string): Promise<CommThread> {
    await delay(260, 440);
    let updated: CommThread | null = null;
    const next = loadThreads().map((t) => {
      if (t.id !== threadId) return t;
      updated = {
        ...t,
        archived,
        pinned: archived ? false : t.pinned,
        unread: archived ? 0 : t.unread,
        archivedReason: archived ? reason?.trim() : undefined,
      };
      return updated;
    });
    if (!updated) throw new Error("Thread not found");
    saveThreads(next);
    return updated;
  },

  async escalateThreadSimulated(threadId: string, desk: "support" | "finance" | "compliance", reason: string): Promise<{ ticketRef: string; thread: CommThread }> {
    await delay(360, 600);
    const now = new Date().toISOString();
    const ticketRef = `WM-TKT-2026-${Math.floor(5200 + Math.random() * 4799)}`;
    let updated: CommThread | null = null;
    const next = loadThreads().map((t) => {
      if (t.id !== threadId) return t;
      updated = {
        ...t,
        escalatedTo: desk,
        lastAt: now,
        messages: [
          ...t.messages,
          {
            id: `m-sys-${Date.now()}`,
            direction: "system",
            body: `Escalated to ${desk.toUpperCase()} desk · ${ticketRef} · Reason: ${reason.trim()} (SIMULATED)`,
            at: now,
            channel: "inapp",
            status: "logged",
            ref: ticketRef,
          } as CommMessage,
        ],
      };
      return updated;
    });
    if (!updated) throw new Error("Thread not found");
    saveThreads(next);
    return { ticketRef, thread: updated };
  },

  async markBroadcastRead(id: string, read: boolean): Promise<void> {
    await delay(120, 240);
    saveBroadcasts(loadBroadcasts().map((b) => (b.id === id ? { ...b, read } : b)));
  },

  async markAllBroadcastsRead(): Promise<number> {
    await delay(240, 400);
    const list = loadBroadcasts();
    const count = list.filter((b) => !b.read).length;
    saveBroadcasts(list.map((b) => ({ ...b, read: true })));
    return count;
  },

  async toggleBroadcastSaved(id: string): Promise<CommBroadcast> {
    await delay(120, 240);
    let updated: CommBroadcast | null = null;
    saveBroadcasts(
      loadBroadcasts().map((b) => {
        if (b.id !== id) return b;
        updated = { ...b, saved: !b.saved };
        return updated;
      })
    );
    if (!updated) throw new Error("Broadcast not found");
    return updated;
  },

  async upsertTemplate(input: Omit<CommTemplate, "id" | "usageCount" | "updatedAt" | "favorite"> & { id?: string }): Promise<CommTemplate> {
    await delay(280, 460);
    const list = loadTemplates();
    const now = new Date().toISOString();
    if (input.id) {
      let updated: CommTemplate | null = null;
      saveTemplates(
        list.map((t) => {
          if (t.id !== input.id) return t;
          updated = { ...t, ...input, id: t.id, updatedAt: now };
          return updated;
        })
      );
      if (!updated) throw new Error("Template not found");
      return updated;
    }
    const maxNum = list.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, "")) || 0), 11);
    const created: CommTemplate = {
      ...input,
      id: `WM-TPL-${String(maxNum + 1).padStart(3, "0")}`,
      favorite: false,
      usageCount: 0,
      updatedAt: now,
    };
    saveTemplates([created, ...list]);
    return created;
  },

  async deleteTemplate(id: string): Promise<void> {
    await delay(220, 380);
    saveTemplates(loadTemplates().filter((t) => t.id !== id));
  },

  async toggleTemplateFavorite(id: string): Promise<void> {
    await delay(100, 200);
    saveTemplates(loadTemplates().map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t)));
  },

  async duplicateTemplate(id: string): Promise<CommTemplate> {
    await delay(220, 380);
    const list = loadTemplates();
    const src = list.find((t) => t.id === id);
    if (!src) throw new Error("Template not found");
    const maxNum = list.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, "")) || 0), 11);
    const copy: CommTemplate = {
      ...src,
      id: `WM-TPL-${String(maxNum + 1).padStart(3, "0")}`,
      title: `${src.title} (copy)`,
      favorite: false,
      usageCount: 0,
      updatedAt: new Date().toISOString(),
    };
    saveTemplates([copy, ...list]);
    return copy;
  },

  async bumpTemplateUsage(id: string): Promise<void> {
    saveTemplates(loadTemplates().map((t) => (t.id === id ? { ...t, usageCount: t.usageCount + 1 } : t)));
  },

  renderTemplate(body: string, ctx: { name?: string; role?: string; refCode: string; link: string }): string {
    return renderMergeFields(body, ctx);
  },

  async saveChannelPrefsSimulated(prefs: CommChannelPrefs): Promise<CommChannelPrefs> {
    await delay(320, 520);
    const next = { ...prefs, updatedAt: new Date().toISOString() };
    saveChannelPrefs(next);
    return next;
  },

  async testChannelSimulated(channel: CommChannel, phone: string): Promise<{ ref: string; latencyMs: number; note: string }> {
    const latencyMs = 300 + Math.floor(Math.random() * 480);
    await delay(latencyMs, latencyMs + 40);
    const ref = `TEST-${channel.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    return {
      ref,
      latencyMs,
      note:
        channel === "whatsapp"
          ? `WhatsApp Cloud API template test to ${maskPhone(phone)} — SIMULATED (connects in Phase 2).`
          : channel === "sms"
          ? `Africa's Talking SMS test to ${maskPhone(phone)} — SIMULATED (connects in Phase 2).`
          : channel === "email"
          ? "Resend email test — SIMULATED (connects in Phase 2)."
          : "In-app notification test — delivered to this browser only.",
    };
  },

  resetCommsDemo(): void {
    resetCommsStore();
  },

  /* ══ R-8 Support Center (localStorage-backed, SIMULATED) ══ */

  async listSupportTickets(): Promise<SupportTicket[]> {
    await delay(300, 520);
    return loadSupportTickets().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  },

  async listSupportAudit(): Promise<SupportAuditEntry[]> {
    await delay(240, 420);
    return loadSupportAudit();
  },

  async createSupportTicketSimulated(input: {
    topic: SupportTopic;
    priority: TicketPriority;
    subject: string;
    description: string;
    linkedRef?: string;
    attachmentName?: string;
    recruiterName: string;
  }): Promise<{ ticket: SupportTicket; slaHours: number }> {
    await delay(380, 640);
    const list = loadSupportTickets();
    const maxNum = list.reduce((m, t) => Math.max(m, Number(t.id.slice(-4)) || 0), 5120);
    const id = `WM-TKT-2026-${maxNum + 1}`;
    const now = new Date().toISOString();
    const topicMeta = SUPPORT_TOPICS.find((t) => t.id === input.topic);
    const desk = input.topic === "account-safety" ? "Compliance (AD-12)" : topicMeta?.desk ?? "Field Support";
    const baseSla = input.priority === "urgent" ? 4 : input.priority === "high" ? 8 : topicMeta?.slaHours ?? 24;

    const ticket: SupportTicket = {
      id,
      topic: input.topic,
      subject: input.subject.trim(),
      description: input.description.trim(),
      priority: input.priority,
      status: "open",
      linkedRef: input.linkedRef?.trim() || undefined,
      assignedDesk: desk,
      slaHours: baseSla,
      createdAt: now,
      updatedAt: now,
      attachmentName: input.attachmentName || undefined,
      messages: [
        {
          id: `tm-${Date.now()}-1`,
          sender: "recruiter",
          senderName: input.recruiterName || "Nadia Wambui Kariuki",
          body: input.description.trim(),
          at: now,
          attachmentName: input.attachmentName || undefined,
        },
        {
          id: `tm-${Date.now()}-2`,
          sender: "system",
          senderName: "SLA Router (SIM)",
          body: `Assigned to ${desk} · Target response ≤ ${baseSla}h EAT. Reference ${id}.`,
          at: now,
        },
      ],
    };

    saveSupportTickets([ticket, ...list]);
    pushSupportAudit({
      ticketId: id,
      category: "ticket",
      action: `Created ${input.priority} ticket (${desk}): ${ticket.subject}`,
      actor: "Recruiter Portal (R-8)",
    });
    return { ticket, slaHours: baseSla };
  },

  async replySupportTicketSimulated(input: {
    ticketId: string;
    body: string;
    recruiterName: string;
  }): Promise<SupportTicket> {
    await delay(300, 520);
    const now = new Date().toISOString();
    let updated: SupportTicket | null = null;
    const next = loadSupportTickets().map((t) => {
      if (t.id !== input.ticketId) return t;
      updated = {
        ...t,
        status: t.status === "waiting" ? "in-progress" : t.status,
        updatedAt: now,
        messages: [
          ...t.messages,
          {
            id: `tm-${Date.now()}`,
            sender: "recruiter",
            senderName: input.recruiterName || "Nadia Wambui Kariuki",
            body: input.body.trim(),
            at: now,
          },
        ],
      };
      return updated;
    });
    if (!updated) throw new Error("Ticket not found");
    saveSupportTickets(next);
    pushSupportAudit({
      ticketId: input.ticketId,
      category: "reply",
      action: "Posted reply on support ticket",
      actor: "Recruiter Portal (R-8)",
    });
    return updated;
  },

  async closeSupportTicketSimulated(ticketId: string, resolutionNote: string): Promise<SupportTicket> {
    await delay(280, 460);
    const now = new Date().toISOString();
    let updated: SupportTicket | null = null;
    const next = loadSupportTickets().map((t) => {
      if (t.id !== ticketId) return t;
      updated = {
        ...t,
        status: "resolved",
        resolutionNote: resolutionNote.trim(),
        updatedAt: now,
        messages: [
          ...t.messages,
          {
            id: `tm-res-${Date.now()}`,
            sender: "system",
            senderName: "Recruiter Portal",
            body: `Marked resolved · Note: ${resolutionNote.trim()}`,
            at: now,
          },
        ],
      };
      return updated;
    });
    if (!updated) throw new Error("Ticket not found");
    saveSupportTickets(next);
    pushSupportAudit({
      ticketId,
      category: "ticket",
      action: "Marked ticket resolved",
      actor: "Recruiter Portal (R-8)",
      reason: resolutionNote.trim(),
    });
    return updated;
  },

  async reopenSupportTicketSimulated(ticketId: string, reason: string): Promise<SupportTicket> {
    await delay(280, 460);
    const now = new Date().toISOString();
    let updated: SupportTicket | null = null;
    const next = loadSupportTickets().map((t) => {
      if (t.id !== ticketId) return t;
      updated = {
        ...t,
        status: "open",
        updatedAt: now,
        messages: [
          ...t.messages,
          {
            id: `tm-reo-${Date.now()}`,
            sender: "system",
            senderName: "Recruiter Portal",
            body: `Ticket reopened · Reason: ${reason.trim()}`,
            at: now,
          },
        ],
      };
      return updated;
    });
    if (!updated) throw new Error("Ticket not found");
    saveSupportTickets(next);
    pushSupportAudit({
      ticketId,
      category: "ticket",
      action: "Reopened support ticket",
      actor: "Recruiter Portal (R-8)",
      reason: reason.trim(),
    });
    return updated;
  },

  async escalateSupportSimulated(input: {
    tier: "tier-1" | "tier-2" | "tier-3" | "sos";
    ticketId?: string;
    reason: string;
  }): Promise<{ ref: string; desk: string; ticket?: SupportTicket }> {
    await delay(380, 620);
    const now = new Date().toISOString();
    const meta = ESCALATION_TIERS.find((e) => e.id === input.tier) ?? ESCALATION_TIERS[0];
    const ref = `ESC-${input.tier.toUpperCase()}-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    let updated: SupportTicket | undefined;
    if (input.ticketId) {
      const next = loadSupportTickets().map((t) => {
        if (t.id !== input.ticketId) return t;
        updated = {
          ...t,
          status: "escalated",
          escalatedTier: input.tier,
          updatedAt: now,
          messages: [
            ...t.messages,
            {
              id: `tm-esc-${Date.now()}`,
              sender: "system",
              senderName: "Escalation Router (SIM)",
              body: `Escalated to ${meta.title} (${ref}) · Reason: ${input.reason.trim()}`,
              at: now,
            },
          ],
        };
        return updated;
      });
      saveSupportTickets(next);
    }
    pushSupportAudit({
      ticketId: input.ticketId,
      category: "escalate",
      action: `Escalated to ${meta.title} (${ref})`,
      actor: "Recruiter Portal (R-8)",
      reason: input.reason.trim(),
    });
    return { ref, desk: meta.title, ticket: updated };
  },

  async requestCallbackSimulated(phone: string, slot: string, reason: string): Promise<{ ref: string }> {
    await delay(320, 540);
    const ref = `CB-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    pushSupportAudit({
      category: "callback",
      action: `Requested phone callback (${slot}) to ${maskPhone(phone)} · ${ref}`,
      actor: "Recruiter Portal (R-8)",
      reason: reason.trim(),
    });
    return { ref };
  },

  logSupportChangeRequest(crId: string, field: string, reason: string): void {
    pushSupportAudit({
      category: "change-request",
      action: `Queued locked payment change request ${crId} (${field})`,
      actor: "Recruiter Portal (R-8)",
      reason: reason.trim(),
    });
  },

  getFaqVotes(): Record<string, "up" | "down"> {
    return loadFaqVotes();
  },

  setFaqVote(id: string, vote: "up" | "down"): Record<string, "up" | "down"> {
    const next = { ...loadFaqVotes(), [id]: vote };
    saveFaqVotes(next);
    return next;
  },

  getGuideChecks(): Record<string, number[]> {
    return loadGuideChecks();
  },

  toggleGuideCheck(guideId: string, stepIdx: number): Record<string, number[]> {
    const all = loadGuideChecks();
    const current = all[guideId] ?? [];
    const nextArr = current.includes(stepIdx)
      ? current.filter((i) => i !== stepIdx)
      : [...current, stepIdx];
    const next = { ...all, [guideId]: nextArr };
    saveGuideChecks(next);
    return next;
  },

  resetSupportDemo(): void {
    resetSupportStore();
  },

  /* ══ R-9 Account & Settings (localStorage-backed, SIMULATED) ══ */

  async getSettingsBundle(): Promise<{
    profile: ProfileExtras;
    security: SecurityState;
    sessions: RecruiterSession[];
    loginAlerts: LoginAlertEvent[];
    consents: ConsentRecord[];
    appearance: AppearancePrefs;
    modelRequests: CommissionModelChangeRequest[];
    audit: SettingsAuditEntry[];
  }> {
    await delay(280, 500);
    return {
      profile: loadProfileExtras(),
      security: loadSecurityState(),
      sessions: loadSessions(),
      loginAlerts: loadLoginAlerts(),
      consents: loadConsents(),
      appearance: loadAppearance(),
      modelRequests: loadModelChangeRequests(),
      audit: loadSettingsAudit(),
    };
  },

  async saveProfileExtrasSimulated(extras: ProfileExtras, summaryNote: string): Promise<ProfileExtras> {
    await delay(300, 480);
    saveProfileExtras(extras);
    pushSettingsAudit({
      category: "profile",
      action: `Updated recruiter profile (${summaryNote})`,
      actor: "Recruiter Portal (R-9)",
    });
    return extras;
  },

  async changePasswordSimulated(): Promise<SecurityState> {
    await delay(400, 660);
    const next: SecurityState = { ...loadSecurityState(), passwordUpdatedAt: new Date().toISOString() };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "security",
      action: "Updated account password (SIMULATED vault hash)",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  async updateTwoFactorSimulated(enabled: boolean, method: "sms" | "authenticator"): Promise<SecurityState> {
    await delay(360, 600);
    const next: SecurityState = { ...loadSecurityState(), twoFactorEnabled: enabled, twoFactorMethod: method };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "security",
      action: enabled ? `Enabled 2FA (${method.toUpperCase()})` : "Disabled 2FA (verified with OTP)",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  async regenerateBackupCodesSimulated(): Promise<SecurityState> {
    await delay(360, 580);
    const codes = Array.from({ length: 10 }, () => {
      const a = Math.floor(10 + Math.random() * 89);
      const b = String.fromCharCode(65 + Math.floor(Math.random() * 26));
      const c = Math.floor(100 + Math.random() * 899);
      return `WM${a}-${b}${c}`;
    });
    const next: SecurityState = { ...loadSecurityState(), backupCodes: codes };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "security",
      action: "Regenerated 10 one-time 2FA backup codes",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  async updateSecurityAlertFlags(patch: Partial<Pick<SecurityState, "loginAlertsEnabled" | "newDeviceAlertSms" | "payoutAlertWhatsapp">>): Promise<SecurityState> {
    await delay(200, 360);
    const next: SecurityState = { ...loadSecurityState(), ...patch };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "security",
      action: "Updated login & payout security alert switches",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  async revokeSessionSimulated(sessionId: string): Promise<RecruiterSession[]> {
    await delay(280, 460);
    const list = loadSessions();
    const target = list.find((s) => s.id === sessionId);
    const next = list.map((s) => (s.id === sessionId && !s.current ? { ...s, revoked: true } : s));
    saveSessions(next);
    if (target) {
      pushSettingsAudit({
        category: "security",
        action: `Revoked session on ${target.device} (${target.location})`,
        actor: "Recruiter Portal (R-9)",
      });
    }
    return next;
  },

  async revokeAllOtherSessionsSimulated(reason: string): Promise<{ sessions: RecruiterSession[]; count: number }> {
    await delay(380, 620);
    const list = loadSessions();
    const count = list.filter((s) => !s.current && !s.revoked).length;
    const next = list.map((s) => (s.current ? s : { ...s, revoked: true }));
    saveSessions(next);
    pushSettingsAudit({
      category: "security",
      action: `Signed out of ${count} other device session${count === 1 ? "" : "s"}`,
      actor: "Recruiter Portal (R-9)",
      reason: reason.trim(),
    });
    return { sessions: next, count };
  },

  async submitModelChangeRequestSimulated(input: {
    fromModel: CommissionModel;
    toModel: CommissionModel;
    reason: string;
  }): Promise<CommissionModelChangeRequest> {
    await delay(420, 680);
    const req: CommissionModelChangeRequest = {
      id: `WM-MCR-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      fromModel: input.fromModel,
      toModel: input.toModel,
      reason: input.reason.trim(),
      otpVerified: true,
      effectiveCycle: "April 2026 (next monthly cycle)",
      submittedAt: new Date().toISOString(),
      status: "queued-simulated",
    };
    saveModelChangeRequests([req, ...loadModelChangeRequests()]);
    pushSettingsAudit({
      category: "model",
      action: `Requested commission model change ${input.fromModel} → ${input.toModel} (${req.id})`,
      actor: "Recruiter Portal (R-9)",
      reason: input.reason.trim(),
    });
    return req;
  },

  async toggleOptionalConsentSimulated(consentId: string): Promise<ConsentRecord[]> {
    await delay(220, 380);
    const now = new Date().toISOString();
    let label = "";
    let granted = false;
    const next = loadConsents().map((c) => {
      if (c.id !== consentId || c.required) return c;
      label = c.title;
      granted = !c.granted;
      return { ...c, granted, updatedAt: now };
    });
    saveConsents(next);
    if (label) {
      pushSettingsAudit({
        category: "privacy",
        action: `${granted ? "Granted" : "Withdrew"} optional consent: ${label}`,
        actor: "Recruiter Portal (R-9)",
      });
    }
    return next;
  },

  async saveAppearancePrefs(prefs: AppearancePrefs): Promise<AppearancePrefs> {
    const saved = saveAppearance(prefs);
    pushSettingsAudit({
      category: "prefs",
      action: `Appearance updated (${prefs.theme}, ${prefs.density}, ${prefs.textScale} text)`,
      actor: "Recruiter Portal (R-9)",
    });
    return saved;
  },

  async exportPersonalDataSimulated(input: {
    draft: OnboardingDraft;
    format: "JSON" | "CSV" | "ZIP-SIM";
    maskPhones: boolean;
    reason: string;
  }): Promise<{ ref: string; preview: string; recordsCount: number }> {
    await delay(460, 740);
    const ref = `DPA-EXP-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const leads = loadRecruits();
    const payouts = loadWalletPayouts();
    const refs = loadReferrals();
    const recordsCount = leads.length + payouts.length + refs.length + loadSettingsAudit().length;
    const phone = input.maskPhones ? maskPhone(input.draft.phone) : input.draft.phone;
    const payload = {
      exportRef: ref,
      mode: "SIMULATED_DPA_2019_ARCHIVE",
      generatedAtEAT: new Date().toISOString(),
      reason: input.reason.trim(),
      recruiter: {
        id: input.draft.recruiterId ?? "WM-RCT-0412",
        fullName: input.draft.fullName,
        phone,
        email: input.draft.email,
        homeCounty: input.draft.homeCounty,
        operatingCounties: input.draft.operatingCounties,
        commissionModel: input.draft.commissionModel,
        payoutForm: input.draft.payoutForm,
        referralCode: input.draft.referralCode,
      },
      counts: {
        recruits: leads.length,
        payouts: payouts.length,
        referrals: refs.length,
      },
    };
    const preview =
      input.format === "CSV"
        ? `Key,Value\nExportRef,${ref}\nRecruiter,${input.draft.fullName}\nPhone,${phone}\nCounty,${input.draft.homeCounty}\nRecruits,${leads.length}\nPayouts,${payouts.length}\nReferrals,${refs.length}`
        : JSON.stringify(payload, null, 2);
    pushSettingsAudit({
      category: "privacy",
      action: `Exported DPA 2019 personal data archive (${input.format} · ${ref})`,
      actor: "Recruiter Portal (R-9)",
      reason: input.reason.trim(),
    });
    return { ref, preview, recordsCount };
  },

  async requestAccountFreezeSimulated(reason: string): Promise<SecurityState> {
    await delay(400, 640);
    const ref = `FRZ-SIM-${Math.floor(1000 + Math.random() * 8999)}`;
    const next: SecurityState = {
      ...loadSecurityState(),
      accountFrozen: true,
      freezeRef: ref,
      freezeReason: reason.trim(),
      frozenAt: new Date().toISOString(),
    };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "danger",
      action: `Submitted account freeze request (${ref})`,
      actor: "Recruiter Portal (R-9)",
      reason: reason.trim(),
    });
    return next;
  },

  async requestAccountUnfreezeSimulated(): Promise<SecurityState> {
    await delay(340, 560);
    const prev = loadSecurityState();
    const next: SecurityState = {
      ...prev,
      accountFrozen: false,
      freezeRef: undefined,
      freezeReason: undefined,
      frozenAt: undefined,
    };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "danger",
      action: "Withdrew account freeze request (SIMULATED restore)",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  async requestAccountDeletionSimulated(reason: string): Promise<SecurityState> {
    await delay(480, 740);
    const ref = `DEL-SIM-${Math.floor(10000 + Math.random() * 89999)}`;
    const scheduled = new Date(Date.now() + 14 * 86_400_000).toISOString();
    const next: SecurityState = {
      ...loadSecurityState(),
      deleteRequestRef: ref,
      deleteScheduledAt: scheduled,
      deleteReason: reason.trim(),
    };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "danger",
      action: `Submitted 14-day account deletion request (${ref})`,
      actor: "Recruiter Portal (R-9)",
      reason: reason.trim(),
    });
    return next;
  },

  async cancelAccountDeletionSimulated(): Promise<SecurityState> {
    await delay(320, 520);
    const prev = loadSecurityState();
    const next: SecurityState = {
      ...prev,
      deleteRequestRef: undefined,
      deleteScheduledAt: undefined,
      deleteReason: undefined,
    };
    saveSecurityState(next);
    pushSettingsAudit({
      category: "danger",
      action: "Cancelled pending account deletion request during grace period",
      actor: "Recruiter Portal (R-9)",
    });
    return next;
  },

  logSettingsPaymentChangeRequest(crId: string, field: string, reason: string): void {
    pushSettingsAudit({
      category: "payment",
      action: `Queued locked payment-details change ${crId} (${field})`,
      actor: "Recruiter Portal (R-9)",
      reason: reason.trim(),
    });
  },

  logWalletPinChanged(): void {
    pushSettingsAudit({
      category: "security",
      action: "Updated 4-digit Wallet PIN (SIMULATED vault)",
      actor: "Recruiter Portal (R-9)",
    });
  },

  resetSettingsDemo(): void {
    resetSettingsStore();
  },
};
