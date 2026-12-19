// src/services/recruitsStore.ts — Local persistence for R-3 Recruits, Follow-ups & Audit Trail
import {
  LEAD_SECTOR_DEFAULTS,
  MOCK_FOLLOW_UPS,
  MOCK_RECRUITS,
  MOCK_RECRUIT_AUDIT,
} from "../data/mockRecruiter";
import { generateSimulatedHash } from "../data/format";
import type {
  FollowUpTask,
  RecruitAuditEntry,
  RecruitCommMessage,
  RecruitLead,
} from "../types/workmo";

const LEADS_KEY = "workmo_r3_recruits_v1";
const FOLLOWUPS_KEY = "workmo_r3_followups_v1";
const AUDIT_KEY = "workmo_r3_audit_v1";

function buildDefaultComms(lead: RecruitLead): RecruitCommMessage[] {
  const first = lead.name.split(" ")[0];
  const msgs: RecruitCommMessage[] = [
    {
      id: `msg-${lead.id}-1`,
      channel: lead.inviteChannel === "sms" ? "sms" : "whatsapp",
      direction: "outbound",
      body: `Habari ${first}! Welcome to WORKMO (Work Now, Pay Later). Start your free signup for ${lead.targetRole} using my official invite link. Zero upfront bribes.`,
      at: lead.inviteSentAt ?? lead.recruitedAt,
      status: "simulated-queued",
      ref: `INV-${lead.id.slice(-4)}`,
    },
  ];
  if (lead.status !== "new" && lead.status !== "inactive") {
    msgs.push({
      id: `msg-${lead.id}-2`,
      channel: "whatsapp",
      direction: "inbound",
      body: `Asante! I have opened the link and started checking the requirements for ${lead.targetRole}.`,
      at: lead.statusTrail[1]?.at ?? lead.lastFollowUpAt,
      status: "replied",
    });
  }
  if (lead.lastFollowUpAt !== lead.recruitedAt) {
    msgs.push({
      id: `msg-${lead.id}-3`,
      channel: "inapp",
      direction: "outbound",
      body: `Follow-up check logged while lead is in "${lead.status}". ${lead.notes}`,
      at: lead.lastFollowUpAt,
      status: "logged",
    });
  }
  return msgs;
}

export function hydrateLead(lead: RecruitLead): RecruitLead {
  const meta = LEAD_SECTOR_DEFAULTS[lead.id];
  return {
    ...lead,
    sector: lead.sector ?? meta?.sector ?? "hospitality",
    contractInterest: lead.contractInterest ?? meta?.contractInterest ?? "undecided",
    docsReady: lead.docsReady ?? meta?.docsReady ?? 0,
    docsTotal: lead.docsTotal ?? meta?.docsTotal ?? 5,
    source: lead.source ?? meta?.source ?? "Recruiter Portal",
    inviteSentAt: lead.inviteSentAt ?? lead.recruitedAt,
    inviteChannel: lead.inviteChannel ?? "whatsapp",
    comms: lead.comms && lead.comms.length > 0 ? lead.comms : buildDefaultComms(lead),
  };
}

export function loadRecruits(): RecruitLead[] {
  try {
    const raw = window.localStorage.getItem(LEADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RecruitLead[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(hydrateLead);
      }
    }
  } catch {
    // ignore storage errors
  }
  return MOCK_RECRUITS.map(hydrateLead);
}

export function saveRecruits(leads: RecruitLead[]): void {
  try {
    window.localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
  } catch {
    // ignore
  }
}

export function loadFollowUps(): FollowUpTask[] {
  try {
    const raw = window.localStorage.getItem(FOLLOWUPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FollowUpTask[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_FOLLOW_UPS.map((f) => ({ ...f }));
}

export function saveFollowUps(items: FollowUpTask[]): void {
  try {
    window.localStorage.setItem(FOLLOWUPS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadAudit(): RecruitAuditEntry[] {
  try {
    const raw = window.localStorage.getItem(AUDIT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RecruitAuditEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_RECRUIT_AUDIT.map((a) => ({ ...a }));
}

export function saveAudit(items: RecruitAuditEntry[]): void {
  try {
    window.localStorage.setItem(AUDIT_KEY, JSON.stringify(items.slice(0, 80)));
  } catch {
    // ignore
  }
}

export function pushAuditEntry(
  entry: Omit<RecruitAuditEntry, "id" | "at" | "hmac">
): RecruitAuditEntry {
  const at = new Date().toISOString();
  const full: RecruitAuditEntry = {
    ...entry,
    id: `AUD-${Math.floor(3100 + Math.random() * 6899)}`,
    at,
    hmac: generateSimulatedHash(`${entry.action}-${entry.leadId ?? "all"}-${at}`),
  };
  const current = loadAudit();
  saveAudit([full, ...current]);
  return full;
}

export function resetRecruitsStore(): void {
  try {
    window.localStorage.removeItem(LEADS_KEY);
    window.localStorage.removeItem(FOLLOWUPS_KEY);
    window.localStorage.removeItem(AUDIT_KEY);
  } catch {
    // ignore
  }
}
