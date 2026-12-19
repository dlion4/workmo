// src/services/draftStore.ts — Local persistence for R-1 Onboarding wizard & snapshots
import type {
  ChangeRequestRecord,
  DraftSnapshot,
  OnboardingDraft,
} from "../types/workmo";
import { generateRefCode } from "../data/format";

const DRAFT_KEY = "workmo_r1_onboard_draft_v1";
const SNAPSHOTS_KEY = "workmo_r1_onboard_snapshots_v1";
const CHANGE_REQ_KEY = "workmo_r1_change_requests_v1";

export function createInitialDraft(): OnboardingDraft {
  return {
    currentStep: 1,
    completedSteps: [],
    lastSavedAt: new Date().toISOString(),

    fullName: "Nadia Wambui Kariuki",
    nationalId: "34819204",
    dateOfBirth: "1995-06-14",
    gender: "female",
    photoDataUrl: "",
    idScanVerified: false,
    nextOfKinName: "Samuel Kariuki Njoroge",
    nextOfKinRelation: "Brother",
    nextOfKinPhone: "+254722884419",

    phone: "+254712849201",
    phoneOtpVerified: false,
    email: "nadia.kariuki@example.co.ke",
    whatsappSameAsPhone: true,
    whatsappPhone: "+254712849201",
    homeCounty: "Nairobi",
    operatingCounties: ["Nairobi", "Kiambu", "Machakos"],
    targetRegions: ["gulf", "uk", "local"],

    commissionModel: "per-head",
    modelAcknowledged: false,

    mpesaPhone: "+254712849201",
    bankId: "kcb",
    bankAccountNumber: "128492044821",
    bankAccountName: "Nadia Wambui Kariuki",
    payoutForm: "instant",
    walletPinSet: false,
    walletPinMasked: "",

    referralCode: generateRefCode("Nadia Kariuki", "Nairobi"),
    pitchLanguage: "sw",
    pitchRegion: "gulf",
    reviewedKitIds: [],

    consentCodeOfConduct: false,
    consentAmlAwareness: false,
    consentDataHandling: false,
    consentCommissionPolicy: false,
    signatureDataUrl: "",
    signatureHash: "",
    signedAt: "",

    lockAcknowledged: false,
  };
}

export function createBlankDraft(): OnboardingDraft {
  return {
    currentStep: 1,
    completedSteps: [],
    lastSavedAt: new Date().toISOString(),

    fullName: "",
    nationalId: "",
    dateOfBirth: "",
    gender: "",
    photoDataUrl: "",
    idScanVerified: false,
    nextOfKinName: "",
    nextOfKinRelation: "",
    nextOfKinPhone: "",

    phone: "",
    phoneOtpVerified: false,
    email: "",
    whatsappSameAsPhone: true,
    whatsappPhone: "",
    homeCounty: "",
    operatingCounties: [],
    targetRegions: ["gulf"],

    commissionModel: "per-head",
    modelAcknowledged: false,

    mpesaPhone: "",
    bankId: "kcb",
    bankAccountNumber: "",
    bankAccountName: "",
    payoutForm: "instant",
    walletPinSet: false,
    walletPinMasked: "",

    referralCode: "WM-REF-NEW-1001",
    pitchLanguage: "en",
    pitchRegion: "gulf",
    reviewedKitIds: [],

    consentCodeOfConduct: false,
    consentAmlAwareness: false,
    consentDataHandling: false,
    consentCommissionPolicy: false,
    signatureDataUrl: "",
    signatureHash: "",
    signedAt: "",

    lockAcknowledged: false,
  };
}

export function computeCompleteness(draft: OnboardingDraft): number {
  const checks = [
    draft.fullName.trim().length > 3,
    /^\d{7,8}$/.test(draft.nationalId.trim()),
    Boolean(draft.dateOfBirth),
    Boolean(draft.nextOfKinName.trim()),
    Boolean(draft.phone.trim()),
    Boolean(draft.email.trim()),
    Boolean(draft.homeCounty),
    draft.operatingCounties.length > 0,
    draft.modelAcknowledged,
    Boolean(draft.mpesaPhone.trim()),
    Boolean(draft.bankAccountNumber.trim()),
    draft.walletPinSet,
    draft.reviewedKitIds.length > 0,
    draft.consentCodeOfConduct && draft.consentAmlAwareness && draft.consentDataHandling && draft.consentCommissionPolicy,
    Boolean(draft.signatureDataUrl),
    draft.lockAcknowledged || Boolean(draft.submittedAt),
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}

export function loadDraft(): OnboardingDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return createInitialDraft();
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    return { ...createInitialDraft(), ...parsed };
  } catch {
    return createInitialDraft();
  }
}

export function saveDraft(draft: OnboardingDraft): OnboardingDraft {
  const updated: OnboardingDraft = {
    ...draft,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues safely in restricted browsing
  }
  return updated;
}

export function loadSnapshots(): DraftSnapshot[] {
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_KEY);
    if (raw) return JSON.parse(raw) as DraftSnapshot[];
  } catch {
    // ignore
  }
  return [
    {
      id: "snap-init",
      savedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      step: 1,
      label: "Initial draft seeded",
      completenessPct: 44,
      source: "autosave",
      note: "Pre-filled Kenyan recruiter profile template ready to review or clear.",
    },
  ];
}

export function recordSnapshot(snapshot: Omit<DraftSnapshot, "id" | "savedAt">): DraftSnapshot[] {
  const list = loadSnapshots();
  const next: DraftSnapshot[] = [
    {
      id: `snap-${Date.now()}`,
      savedAt: new Date().toISOString(),
      ...snapshot,
    },
    ...list,
  ].slice(0, 12);
  try {
    window.localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadChangeRequests(): ChangeRequestRecord[] {
  try {
    const raw = window.localStorage.getItem(CHANGE_REQ_KEY);
    if (raw) return JSON.parse(raw) as ChangeRequestRecord[];
  } catch {
    // ignore
  }
  return [];
}

export function saveChangeRequest(req: ChangeRequestRecord): ChangeRequestRecord[] {
  const next = [req, ...loadChangeRequests()];
  try {
    window.localStorage.setItem(CHANGE_REQ_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearDraftAndSnapshots(reason: string): OnboardingDraft {
  const fresh = createBlankDraft();
  saveDraft(fresh);
  recordSnapshot({
    step: 1,
    label: "Draft cleared & restarted",
    completenessPct: 0,
    source: "reset",
    note: reason,
  });
  return fresh;
}
