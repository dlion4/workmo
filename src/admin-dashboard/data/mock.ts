/**
 * WORKMO · AD-10 mock datasets — recruiters, recruits, commissions, payouts,
 * referrals, audit trail. All Kenyan records, EAT dates, cross-referenced.
 * Platform clock anchored at 18 Feb 2026, 09:42 EAT (see format.ts).
 */
import type {
  CommissionModel,
  CommissionStatus,
  LeadStatus,
  PayChannel,
  PayoutStatus,
  RecruiterStatus,
  Role,
} from "@/admin-dashboard/lib/types";
import { seeded } from "@/admin-dashboard/lib/format";

/* ---------------- Recruiters ---------------- */

export interface Recruiter {
  id: string;
  name: string;
  phone: string;
  county: string;
  region: string;
  model: CommissionModel;
  rateKes: number; // per-head: 500 KES on solid · recurring: KES / month / active abroad client
  recruits: number;
  recruitsThisMonth: number;
  solid: number;
  activeAbroad: number;
  payableKes: number;
  paidKes: number; // all-time settled
  referralCode: string;
  joinedAt: string;
  lastActivity: string;
  status: RecruiterStatus;
  statusNote?: string;
  paymentForm: "instant" | "monthly";
  payChannel: PayChannel;
  payDetail: string; // masked — locked, change via ChangeRequest
  solidRate: number; // %
  placementsThisMonth: number;
  responseHrs: number;
}

export const RECRUITERS: Recruiter[] = [
  {
    id: "WM-RCT-0001", name: "Oscar Kipkania", phone: "+254 712 334 501", county: "Kisumu", region: "Nyanza",
    model: "per-head", rateKes: 500, recruits: 34, recruitsThisMonth: 4, solid: 22, activeAbroad: 12,
    payableKes: 1100, paidKes: 61000, referralCode: "WM-REF-3412", joinedAt: "2024-08-12T10:00:00+03:00",
    lastActivity: "2026-02-18T08:10:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 4501", solidRate: 65, placementsThisMonth: 4, responseHrs: 2.1,
  },
  {
    id: "WM-RCT-0002", name: "Faith Chebet", phone: "+254 733 908 214", county: "Uasin Gishu", region: "Rift Valley",
    model: "recurring", rateKes: 300, recruits: 29, recruitsThisMonth: 3, solid: 18, activeAbroad: 14,
    payableKes: 450, paidKes: 48500, referralCode: "WM-REF-8827", joinedAt: "2024-11-03T09:00:00+03:00",
    lastActivity: "2026-02-17T18:40:00+03:00", status: "active", paymentForm: "monthly", payChannel: "bank",
    payDetail: "Equity Bank •••• 7890", solidRate: 62, placementsThisMonth: 3, responseHrs: 3.4,
  },
  {
    id: "WM-RCT-0003", name: "Rehema Milimo", phone: "+254 701 552 883", county: "Mombasa", region: "Coast",
    model: "per-head", rateKes: 500, recruits: 26, recruitsThisMonth: 3, solid: 15, activeAbroad: 9,
    payableKes: 500, paidKes: 39000, referralCode: "WM-REF-1290", joinedAt: "2025-01-20T11:30:00+03:00",
    lastActivity: "2026-02-18T07:55:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 2883", solidRate: 58, placementsThisMonth: 3, responseHrs: 1.8,
  },
  {
    id: "WM-RCT-0004", name: "Zawadi Mutua", phone: "+254 745 119 602", county: "Kitui", region: "Eastern",
    model: "per-head", rateKes: 500, recruits: 19, recruitsThisMonth: 2, solid: 11, activeAbroad: 6,
    payableKes: 0, paidKes: 24500, referralCode: "WM-REF-5518", joinedAt: "2025-03-08T14:00:00+03:00",
    lastActivity: "2026-02-17T12:20:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 9602", solidRate: 58, placementsThisMonth: 2, responseHrs: 4.2,
  },
  {
    id: "WM-RCT-0005", name: "Amani Wanjiku", phone: "+254 728 447 915", county: "Nairobi", region: "Nairobi",
    model: "recurring", rateKes: 450, recruits: 31, recruitsThisMonth: 5, solid: 20, activeAbroad: 17,
    payableKes: 450, paidKes: 55200, referralCode: "WM-REF-9034", joinedAt: "2024-06-30T09:00:00+03:00",
    lastActivity: "2026-02-18T09:05:00+03:00", status: "active", paymentForm: "monthly", payChannel: "wallet",
    payDetail: "Workmo wallet", solidRate: 65, placementsThisMonth: 5, responseHrs: 1.2,
  },
  {
    id: "WM-RCT-0006", name: "Collins Kiprop", phone: "+254 719 260 348", county: "Kakamega", region: "Western",
    model: "per-head", rateKes: 500, recruits: 24, recruitsThisMonth: 3, solid: 14, activeAbroad: 8,
    payableKes: 50, paidKes: 33000, referralCode: "WM-REF-2271", joinedAt: "2025-02-14T10:00:00+03:00",
    lastActivity: "2026-02-17T16:45:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 0348", solidRate: 58, placementsThisMonth: 3, responseHrs: 2.9,
  },
  {
    id: "WM-RCT-0007", name: "Mercy Akinyi", phone: "+254 704 773 129", county: "Bungoma", region: "Western",
    model: "recurring", rateKes: 300, recruits: 17, recruitsThisMonth: 0, solid: 9, activeAbroad: 5,
    payableKes: 0, paidKes: 19500, referralCode: "WM-REF-6645", joinedAt: "2025-04-22T09:30:00+03:00",
    lastActivity: "2026-02-09T11:00:00+03:00", status: "suspended",
    statusNote: "Compliance hold — duplicate national-ID flag on 2 recruits. Review due 21 Feb.",
    paymentForm: "monthly", payChannel: "bank", payDetail: "KCB •••• 2345", solidRate: 53,
    placementsThisMonth: 0, responseHrs: 6.5,
  },
  {
    id: "WM-RCT-0008", name: "Dennis Mwangi", phone: "+254 736 991 480", county: "Nyeri", region: "Central",
    model: "per-head", rateKes: 500, recruits: 15, recruitsThisMonth: 2, solid: 8, activeAbroad: 4,
    payableKes: 500, paidKes: 16000, referralCode: "WM-REF-3109", joinedAt: "2025-06-17T13:00:00+03:00",
    lastActivity: "2026-02-18T06:50:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 1480", solidRate: 53, placementsThisMonth: 2, responseHrs: 3.1,
  },
  {
    id: "WM-RCT-0009", name: "Halima Abdalla", phone: "+254 729 384 756", county: "Garissa", region: "Coast",
    model: "per-head", rateKes: 500, recruits: 0, recruitsThisMonth: 0, solid: 0, activeAbroad: 0,
    payableKes: 0, paidKes: 0, referralCode: "WM-REF-7782", joinedAt: "2026-02-15T10:20:00+03:00",
    lastActivity: "2026-02-16T09:00:00+03:00", status: "pending",
    statusNote: "Onboarded by Wanjiru Njoroge — awaiting super-admin approval (ID + vetting passed).",
    paymentForm: "instant", payChannel: "mpesa", payDetail: "M-Pesa •••• 4756", solidRate: 0,
    placementsThisMonth: 0, responseHrs: 0,
  },
  {
    id: "WM-RCT-0010", name: "Peter Njoroge", phone: "+254 741 605 233", county: "Nakuru", region: "Rift Valley",
    model: "recurring", rateKes: 300, recruits: 22, recruitsThisMonth: 2, solid: 13, activeAbroad: 10,
    payableKes: 300, paidKes: 30800, referralCode: "WM-REF-4456", joinedAt: "2025-01-05T09:00:00+03:00",
    lastActivity: "2026-02-17T20:15:00+03:00", status: "active", paymentForm: "monthly", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 5233", solidRate: 59, placementsThisMonth: 2, responseHrs: 2.4,
  },
  {
    id: "WM-RCT-0011", name: "Grace Atieno", phone: "+254 708 148 962", county: "Siaya", region: "Nyanza",
    model: "per-head", rateKes: 500, recruits: 13, recruitsThisMonth: 1, solid: 7, activeAbroad: 3,
    payableKes: 0, paidKes: 14000, referralCode: "WM-REF-8013", joinedAt: "2025-07-29T15:00:00+03:00",
    lastActivity: "2026-02-12T09:30:00+03:00", status: "frozen",
    statusNote: "Frozen — payout-channel dispute. Change Request CR-114 (bank → M-Pesa) pending admin approval.",
    paymentForm: "instant", payChannel: "bank", payDetail: "Co-op Bank •••• 6789", solidRate: 54,
    placementsThisMonth: 1, responseHrs: 5.0,
  },
  {
    id: "WM-RCT-0012", name: "Samuel Kipchoge", phone: "+254 738 227 594", county: "Trans-Nzoia", region: "Western",
    model: "per-head", rateKes: 500, recruits: 9, recruitsThisMonth: 2, solid: 5, activeAbroad: 2,
    payableKes: 500, paidKes: 7500, referralCode: "WM-REF-1958", joinedAt: "2026-01-12T10:00:00+03:00",
    lastActivity: "2026-02-18T08:35:00+03:00", status: "active", paymentForm: "instant", payChannel: "mpesa",
    payDetail: "M-Pesa •••• 7594", solidRate: 56, placementsThisMonth: 2, responseHrs: 2.2,
  },
  {
    id: "WM-RCT-0013", name: "Esther Nyambura", phone: "+254 723 810 447", county: "Murang'a", region: "Central",
    model: "per-head", rateKes: 500, recruits: 0, recruitsThisMonth: 0, solid: 0, activeAbroad: 0,
    payableKes: 0, paidKes: 0, referralCode: "WM-REF-6220", joinedAt: "2026-02-16T11:45:00+03:00",
    lastActivity: "2026-02-17T10:00:00+03:00", status: "pending",
    statusNote: "Referred by Amani Wanjiku (WM-REF-9034) — awaiting approval.",
    paymentForm: "monthly", payChannel: "bank", payDetail: "Co-op Bank •••• 0447", solidRate: 0,
    placementsThisMonth: 0, responseHrs: 0,
  },
];

/* ---------------- Recruits (leads) ---------------- */

export interface Recruit {
  id: string;
  recruiterId: string;
  name: string;
  phone: string;
  county: string;
  status: LeadStatus;
  recruitedAt: string;
  commissioned: boolean;
  commissionKes: number;
  targetJob: string;
}

export const RECRUITS: Recruit[] = [
  { id: "WM-LED-0101", recruiterId: "WM-RCT-0001", name: "Kevin Omondi", phone: "+254 715 220 841", county: "Kisumu", status: "solid", recruitedAt: "2026-01-14T10:00:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Housekeeping — Riyadh (SA)" },
  { id: "WM-LED-0102", recruiterId: "WM-RCT-0008", name: "Lucy Wambui", phone: "+254 739 480 112", county: "Nyeri", status: "solid", recruitedAt: "2026-01-22T09:30:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Construction — Doha (QA)" },
  { id: "WM-LED-0103", recruiterId: "WM-RCT-0003", name: "Rashid Salim", phone: "+254 707 993 456", county: "Mombasa", status: "solid", recruitedAt: "2026-01-28T14:00:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Driver — Dubai (AE)" },
  { id: "WM-LED-0104", recruiterId: "WM-RCT-0005", name: "Jane Njeri", phone: "+254 726 554 780", county: "Nairobi", status: "solid", recruitedAt: "2026-02-02T11:00:00+03:00", commissioned: true, commissionKes: 450, targetJob: "Caregiver — London (UK)" },
  { id: "WM-LED-0105", recruiterId: "WM-RCT-0006", name: "Emmanuel Barasa", phone: "+254 718 337 902", county: "Kakamega", status: "onboarded", recruitedAt: "2026-02-05T10:20:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Factory — Warsaw (PL)" },
  { id: "WM-LED-0106", recruiterId: "WM-RCT-0002", name: "Cynthia Chepkoech", phone: "+254 744 612 378", county: "Uasin Gishu", status: "onboarded", recruitedAt: "2026-02-06T13:45:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Hospitality — Dubai (AE)" },
  { id: "WM-LED-0107", recruiterId: "WM-RCT-0003", name: "Ali Juma", phone: "+254 702 845 119", county: "Mombasa", status: "active", recruitedAt: "2026-02-09T09:00:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Security — Jeddah (SA)" },
  { id: "WM-LED-0108", recruiterId: "WM-RCT-0004", name: "Dorcas Mueni", phone: "+254 748 209 663", county: "Kitui", status: "active", recruitedAt: "2026-02-10T15:30:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Domestic — Riyadh (SA)" },
  { id: "WM-LED-0109", recruiterId: "WM-RCT-0011", name: "Felix Odhiambo", phone: "+254 711 762 034", county: "Siaya", status: "solid", recruitedAt: "2026-01-08T10:00:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Driver — Abu Dhabi (AE)" },
  { id: "WM-LED-0110", recruiterId: "WM-RCT-0001", name: "Beatrice Achieng", phone: "+254 731 408 225", county: "Kisumu", status: "solid", recruitedAt: "2026-02-03T12:10:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Domestic — Doha (QA)" },
  { id: "WM-LED-0111", recruiterId: "WM-RCT-0003", name: "Hassan Yusuf", phone: "+254 727 950 411", county: "Garissa", status: "new", recruitedAt: "2026-02-17T16:00:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Construction — Jeddah (SA)" },
  { id: "WM-LED-0112", recruiterId: "WM-RCT-0008", name: "Naomi Wairimu", phone: "+254 746 318 570", county: "Murang'a", status: "new", recruitedAt: "2026-02-17T17:30:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Caregiver — Warsaw (PL)" },
  { id: "WM-LED-0113", recruiterId: "WM-RCT-0010", name: "George Mwalimu", phone: "+254 709 674 218", county: "Nakuru", status: "active", recruitedAt: "2026-02-11T10:40:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Factory — Osaka (JP)" },
  { id: "WM-LED-0114", recruiterId: "WM-RCT-0005", name: "Purity Nyokabi", phone: "+254 735 129 807", county: "Nairobi", status: "pending", recruitedAt: "2026-02-13T14:20:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Hospitality — Toronto (CA)" },
  { id: "WM-LED-0115", recruiterId: "WM-RCT-0003", name: "Ibrahim Abdi", phone: "+254 720 583 946", county: "Mombasa", status: "pending", recruitedAt: "2026-02-14T09:15:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Driver — Riyadh (SA)" },
  { id: "WM-LED-0116", recruiterId: "WM-RCT-0007", name: "Stellah Maraga", phone: "+254 742 701 385", county: "Bungoma", status: "active", recruitedAt: "2026-01-30T11:00:00+03:00", commissioned: false, commissionKes: 0, targetJob: "Domestic — Dubai (AE)" },
  { id: "WM-LED-0117", recruiterId: "WM-RCT-0012", name: "Oscar Kiptoo", phone: "+254 713 246 890", county: "Trans-Nzoia", status: "solid", recruitedAt: "2026-02-04T10:00:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Factory — Warsaw (PL)" },
  { id: "WM-LED-0118", recruiterId: "WM-RCT-0003", name: "Aisha Ramadhan", phone: "+254 700 415 732", county: "Mombasa", status: "solid", recruitedAt: "2026-01-19T13:00:00+03:00", commissioned: true, commissionKes: 500, targetJob: "Hospitality — Doha (QA)" },
];

/* ---------------- Commissions ---------------- */

export interface Commission {
  id: string;
  recruiterId: string;
  recruitName: string;
  trigger: "solid" | "recurring" | "referral";
  amountKes: number;
  date: string;
  status: CommissionStatus;
  ref: string;
  payoutId?: string;
  note?: string;
}

export const COMMISSIONS: Commission[] = [
  { id: "WM-COM-2026-0150", recruiterId: "WM-RCT-0006", recruitName: "Referral — 1 active client", trigger: "referral", amountKes: 50, date: "2026-02-13T10:00:00+03:00", status: "pending", ref: "WM-REF-2271" },
  { id: "WM-COM-2026-0149", recruiterId: "WM-RCT-0001", recruitName: "Referral — 2 active clients", trigger: "referral", amountKes: 100, date: "2026-02-14T09:00:00+03:00", status: "pending", ref: "WM-REF-3412" },
  { id: "WM-COM-2026-0148", recruiterId: "WM-RCT-0010", recruitName: "February recurring — 1 client (George Mwalimu)", trigger: "recurring", amountKes: 300, date: "2026-02-15T08:00:00+03:00", status: "pending", ref: "WM-REF-4456" },
  { id: "WM-COM-2026-0147", recruiterId: "WM-RCT-0005", recruitName: "February recurring — 1 client (Jane Njeri)", trigger: "recurring", amountKes: 450, date: "2026-02-15T08:00:00+03:00", status: "pending", ref: "WM-REF-9034" },
  { id: "WM-COM-2026-0146", recruiterId: "WM-RCT-0002", recruitName: "February recurring — 1.5 months (Cynthia Chepkoech)", trigger: "recurring", amountKes: 450, date: "2026-02-15T08:00:00+03:00", status: "pending", ref: "WM-REF-8827" },
  { id: "WM-COM-2026-0145", recruiterId: "WM-RCT-0001", recruitName: "Beatrice Achieng → solid (Domestic, Doha)", trigger: "solid", amountKes: 500, date: "2026-02-16T09:20:00+03:00", status: "pending", ref: "WM-LED-0110" },
  { id: "WM-COM-2026-0144", recruiterId: "WM-RCT-0001", recruitName: "Kevin Omondi → solid (Housekeeping, Riyadh)", trigger: "solid", amountKes: 500, date: "2026-02-16T09:20:00+03:00", status: "pending", ref: "WM-LED-0101" },
  { id: "WM-COM-2026-0143", recruiterId: "WM-RCT-0012", recruitName: "Oscar Kiptoo → solid (Factory, Warsaw)", trigger: "solid", amountKes: 500, date: "2026-02-12T11:00:00+03:00", status: "approved", ref: "WM-LED-0117" },
  { id: "WM-COM-2026-0142", recruiterId: "WM-RCT-0008", recruitName: "Lucy Wambui → solid (Construction, Doha)", trigger: "solid", amountKes: 500, date: "2026-02-11T15:30:00+03:00", status: "approved", ref: "WM-LED-0102" },
  { id: "WM-COM-2026-0141", recruiterId: "WM-RCT-0003", recruitName: "Rashid Salim → solid (Driver, Dubai)", trigger: "solid", amountKes: 500, date: "2026-02-12T10:10:00+03:00", status: "approved", ref: "WM-LED-0103" },
  { id: "WM-COM-2026-0136", recruiterId: "WM-RCT-0007", recruitName: "Recruit withdrawn — duplicate ID (clawback)", trigger: "solid", amountKes: 500, date: "2026-01-25T10:00:00+03:00", status: "clawed-back", ref: "WM-PAY-2026-0028", note: "Fraud — duplicate national ID. Clawed back 10 Feb, deducted from Feb cycle." },
  { id: "WM-COM-2026-0135", recruiterId: "WM-RCT-0005", recruitName: "Referral — 3 active clients", trigger: "referral", amountKes: 150, date: "2026-01-31T09:00:00+03:00", status: "paid", ref: "WM-PAY-2026-0030", payoutId: "WM-PAY-2026-0030" },
  { id: "WM-COM-2026-0134", recruiterId: "WM-RCT-0002", recruitName: "January recurring — Faith Chebet book", trigger: "recurring", amountKes: 300, date: "2026-01-31T08:00:00+03:00", status: "paid", ref: "WM-PAY-2026-0030", payoutId: "WM-PAY-2026-0030" },
  { id: "WM-COM-2026-0133", recruiterId: "WM-RCT-0006", recruitName: "Solid — Collins Kiprop placement", trigger: "solid", amountKes: 500, date: "2026-01-28T12:00:00+03:00", status: "paid", ref: "WM-PAY-2026-0028", payoutId: "WM-PAY-2026-0028" },
  { id: "WM-COM-2026-0132", recruiterId: "WM-RCT-0004", recruitName: "Solid — Zawadi Mutua placement", trigger: "solid", amountKes: 500, date: "2026-01-22T10:00:00+03:00", status: "paid", ref: "WM-PAY-2026-0027", payoutId: "WM-PAY-2026-0027" },
  { id: "WM-COM-2026-0131", recruiterId: "WM-RCT-0001", recruitName: "Solid — Oscar Kipkania placement", trigger: "solid", amountKes: 500, date: "2026-01-20T09:00:00+03:00", status: "paid", ref: "WM-PAY-2026-0027", payoutId: "WM-PAY-2026-0027" },
];

/* ---------------- Payout runs ---------------- */

export interface PayoutRecipient {
  recruiterId: string;
  name: string;
  channel: PayChannel;
  detail: string;
  amountKes: number;
}

export interface Payout {
  id: string;
  date: string;
  channel: PayChannel;
  recruiters: number;
  items: number;
  totalKes: number;
  status: PayoutStatus;
  ref: string;
  note?: string;
  recipients: PayoutRecipient[];
  commissionIds: string[];
}

export const PAYOUTS: Payout[] = [
  {
    id: "WM-PAY-2026-0031", date: "2026-02-14T16:00:00+03:00", channel: "wallet", recruiters: 3, items: 4,
    totalKes: 2100, status: "processing", ref: "WM-WAL-BATCH-121",
    recipients: [
      { recruiterId: "WM-RCT-0004", name: "Zawadi Mutua", channel: "wallet", detail: "Workmo wallet", amountKes: 1000 },
      { recruiterId: "WM-RCT-0008", name: "Dennis Mwangi", channel: "wallet", detail: "Workmo wallet", amountKes: 600 },
      { recruiterId: "WM-RCT-0012", name: "Samuel Kipchoge", channel: "wallet", detail: "Workmo wallet", amountKes: 500 },
    ],
    commissionIds: ["WM-COM-2026-0129", "WM-COM-2026-0130"],
  },
  {
    id: "WM-PAY-2026-0029", date: "2026-01-31T17:40:00+03:00", channel: "bank", recruiters: 2, items: 3,
    totalKes: 1300, status: "failed", ref: "EFT-88213",
    note: "KCB batch rejected — account name mismatch on WM-RCT-0007 (Mercy Akinyi). Commission reverted to queue; retry after CR-112 resolves.",
    recipients: [
      { recruiterId: "WM-RCT-0007", name: "Mercy Akinyi", channel: "bank", detail: "KCB •••• 2345", amountKes: 800 },
      { recruiterId: "WM-RCT-0010", name: "Peter Njoroge", channel: "bank", detail: "Equity •••• 1123", amountKes: 500 },
    ],
    commissionIds: ["WM-COM-2026-0127", "WM-COM-2026-0128"],
  },
  {
    id: "WM-PAY-2026-0030", date: "2026-01-31T16:10:00+03:00", channel: "mpesa", recruiters: 5, items: 7,
    totalKes: 3450, status: "settled", ref: "QJN4K8PW2R",
    recipients: [
      { recruiterId: "WM-RCT-0005", name: "Amani Wanjiku", channel: "mpesa", detail: "M-Pesa •••• 7915", amountKes: 150 },
      { recruiterId: "WM-RCT-0002", name: "Faith Chebet", channel: "mpesa", detail: "M-Pesa •••• 8214", amountKes: 300 },
      { recruiterId: "WM-RCT-0003", name: "Rehema Milimo", channel: "mpesa", detail: "M-Pesa •••• 2883", amountKes: 1000 },
    ],
    commissionIds: ["WM-COM-2026-0134", "WM-COM-2026-0135"],
  },
  {
    id: "WM-PAY-2026-0028", date: "2026-01-28T15:30:00+03:00", channel: "mpesa", recruiters: 4, items: 6,
    totalKes: 3000, status: "settled", ref: "QH72ZD5M9V",
    recipients: [
      { recruiterId: "WM-RCT-0006", name: "Collins Kiprop", channel: "mpesa", detail: "M-Pesa •••• 0348", amountKes: 500 },
      { recruiterId: "WM-RCT-0007", name: "Mercy Akinyi", channel: "mpesa", detail: "M-Pesa •••• 3129", amountKes: 500 },
      { recruiterId: "WM-RCT-0001", name: "Oscar Kipkania", channel: "mpesa", detail: "M-Pesa •••• 4501", amountKes: 1000 },
    ],
    commissionIds: ["WM-COM-2026-0133", "WM-COM-2026-0136"],
  },
  {
    id: "WM-PAY-2026-0027", date: "2026-01-20T14:00:00+03:00", channel: "wallet", recruiters: 6, items: 9,
    totalKes: 4800, status: "settled", ref: "WM-WAL-BATCH-117",
    recipients: [
      { recruiterId: "WM-RCT-0001", name: "Oscar Kipkania", channel: "wallet", detail: "Workmo wallet", amountKes: 500 },
      { recruiterId: "WM-RCT-0004", name: "Zawadi Mutua", channel: "wallet", detail: "Workmo wallet", amountKes: 500 },
      { recruiterId: "WM-RCT-0005", name: "Amani Wanjiku", channel: "wallet", detail: "Workmo wallet", amountKes: 1300 },
    ],
    commissionIds: ["WM-COM-2026-0131", "WM-COM-2026-0132"],
  },
  {
    id: "WM-PAY-2026-0026", date: "2025-12-31T12:00:00+03:00", channel: "bank", recruiters: 8, items: 12,
    totalKes: 6900, status: "settled", ref: "EFT-81104",
    recipients: [
      { recruiterId: "WM-RCT-0002", name: "Faith Chebet", channel: "bank", detail: "Equity •••• 7890", amountKes: 1800 },
      { recruiterId: "WM-RCT-0010", name: "Peter Njoroge", channel: "bank", detail: "Equity •••• 1123", amountKes: 1200 },
      { recruiterId: "WM-RCT-0011", name: "Grace Atieno", channel: "bank", detail: "Co-op •••• 6789", amountKes: 900 },
    ],
    commissionIds: ["WM-COM-2025-0118", "WM-COM-2025-0119", "WM-COM-2025-0120"],
  },
];

/* ---------------- Referrals ---------------- */

export interface Referral {
  id: string;
  referrerId: string;
  referredRecruiterId?: string;
  referredName: string;
  activeClients: number;
  earningsKes: number;
  status: "active" | "paused";
  since: string;
}

export const REFERRALS: Referral[] = [
  { id: "WM-RFR-026", referrerId: "WM-RCT-0001", referredRecruiterId: "WM-RCT-0008", referredName: "Dennis Mwangi", activeClients: 4, earningsKes: 200, status: "active", since: "2025-06-17T09:00:00+03:00" },
  { id: "WM-RFR-023", referrerId: "WM-RCT-0002", referredRecruiterId: "WM-RCT-0010", referredName: "Peter Njoroge", activeClients: 3, earningsKes: 150, status: "active", since: "2025-11-04T10:00:00+03:00" },
  { id: "WM-RFR-021", referrerId: "WM-RCT-0001", referredRecruiterId: "WM-RCT-0012", referredName: "Samuel Kipchoge", activeClients: 2, earningsKes: 100, status: "active", since: "2026-01-12T10:00:00+03:00" },
  { id: "WM-RFR-024", referrerId: "WM-RCT-0003", referredRecruiterId: "WM-RCT-0009", referredName: "Halima Abdalla", activeClients: 0, earningsKes: 0, status: "active", since: "2026-02-15T10:30:00+03:00" },
  { id: "WM-RFR-022", referrerId: "WM-RCT-0005", referredRecruiterId: "WM-RCT-0013", referredName: "Esther Nyambura", activeClients: 0, earningsKes: 0, status: "active", since: "2026-02-16T12:00:00+03:00" },
  { id: "WM-RFR-025", referrerId: "WM-RCT-0006", referredName: "Bonface Lusweti (left programme)", activeClients: 1, earningsKes: 50, status: "paused", since: "2025-09-03T09:00:00+03:00" },
];

/* ---------------- Audit trail ---------------- */

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  entityId?: string;
  before?: string;
  after?: string;
  reason?: string;
  ip: string;
  ua: string;
}

export const AUDIT: AuditEntry[] = [
  { id: "WM-AUD-5521", at: "2026-02-16T11:47:00+03:00", actor: "Wanjiru Njoroge", role: "Recruitment Admin", action: "recruiter.onboarded", entity: "Esther Nyambura", entityId: "WM-RCT-0013", after: "status: pending", reason: "Referred by Amani Wanjiku — vetting passed", ip: "197.232.48.21", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5520", at: "2026-02-15T10:22:00+03:00", actor: "Wanjiru Njoroge", role: "Recruitment Admin", action: "recruiter.onboarded", entity: "Halima Abdalla", entityId: "WM-RCT-0009", after: "status: pending", reason: "Garissa ground team expansion", ip: "197.232.48.21", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5519", at: "2026-02-14T16:05:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "rbac.grant", entity: "Wanjiru Njoroge", after: "scope: recruitment (recruiters, commissions, payouts, referrals)", reason: "Delegated recruitment-team admin", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5518", at: "2026-02-12T09:34:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "recruiter.frozen", entity: "Grace Atieno", entityId: "WM-RCT-0011", before: "status: active", after: "status: frozen", reason: "Payout-channel dispute — CR-114 pending (bank → M-Pesa)", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5517", at: "2026-02-12T09:31:00+03:00", actor: "Grace Atieno", role: "Recruiter", action: "paydetail.change-request", entity: "CR-114", entityId: "WM-RCT-0011", before: "Co-op Bank •••• 6789", after: "M-Pesa •••• 4962 (requested)", reason: "Bank agent too far — wants instant M-Pesa", ip: "105.163.22.88", ua: "Chrome Mobile · Android" },
  { id: "WM-AUD-5516", at: "2026-02-12T10:12:00+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "commission.approved", entity: "WM-COM-2026-0141", entityId: "WM-COM-2026-0141", before: "pending", after: "approved", reason: "Rashid Salim confirmed solid — offer letter verified", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5515", at: "2026-02-10T11:20:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "commission.clawback", entity: "WM-COM-2026-0136", entityId: "WM-COM-2026-0136", before: "paid · KES 500", after: "clawed-back", reason: "Fraud — duplicate national ID on recruit. 4-eyes: Daniel Korir.", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5514", at: "2026-02-09T11:02:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "recruiter.suspended", entity: "Mercy Akinyi", entityId: "WM-RCT-0007", before: "status: active", after: "status: suspended", reason: "Duplicate-ID flag on 2 recruits — compliance hold, review 21 Feb", ip: "41.90.64.90", ua: "Safari 18 · macOS" },
  { id: "WM-AUD-5513", at: "2026-01-31T17:42:00+03:00", actor: "system", role: "Payout Engine", action: "payout.failed", entity: "WM-PAY-2026-0029", entityId: "WM-PAY-2026-0029", before: "processing", after: "failed", reason: "KCB batch rejected — account name mismatch (WM-RCT-0007)", ip: "—", ua: "BullMQ worker" },
  { id: "WM-AUD-5512", at: "2026-01-31T16:12:00+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "payout.settled", entity: "WM-PAY-2026-0030", entityId: "WM-PAY-2026-0030", after: "7 items · KES 3,450 · M-Pesa B2C QJN4K8PW2R", reason: "January closing run. 4-eyes: Achieng' Kamau.", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5511", at: "2026-01-05T09:40:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "recruiter.model-changed", entity: "Peter Njoroge", entityId: "WM-RCT-0010", before: "per-head · KES 500", after: "recurring · KES 300/mo", reason: "Recruiter election — monthly recurring on 10 active abroad clients", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5510", at: "2026-02-01T08:15:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "audit.export", entity: "audit-trail · Jan 2026", after: "HMAC 9f2c…b41e · 48 entries · CSV", reason: "Regulator-ready monthly export (DPA 2019)", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
];

/* ---------------- Notifications + SOS + accounts ---------------- */

export interface Noti {
  id: string;
  at: string;
  icon: string;
  tone: "info" | "gold" | "green" | "red";
  text: string;
  target: string; // "wizard:payout" | "payout:ID" | "recruiter:ID" | "commission:ID"
  read: boolean;
}

export const NOTIS: Noti[] = [
  { id: "WM-NTF-301", at: "2026-02-18T07:30:00+03:00", icon: "bi-cash-coin", tone: "gold", text: "7 commissions awaiting settlement — KES 3,800 in the payout queue", target: "wizard:payout", read: false },
  { id: "WM-NTF-302", at: "2026-01-31T17:45:00+03:00", icon: "bi-exclamation-triangle", tone: "red", text: "Payout WM-PAY-2026-0029 failed — KCB batch rejected (account name mismatch)", target: "payout:WM-PAY-2026-0029", read: false },
  { id: "WM-NTF-303", at: "2026-02-16T09:05:00+03:00", icon: "bi-person-plus", tone: "info", text: "Halima Abdalla (Garissa) awaiting approval — vetting passed", target: "recruiter:WM-RCT-0009", read: false },
  { id: "WM-NTF-304", at: "2026-02-12T10:13:00+03:00", icon: "bi-check-circle", tone: "green", text: "Commission WM-COM-2026-0141 approved — Rashid Salim solid (Driver, Dubai)", target: "commission:WM-COM-2026-0141", read: false },
  { id: "WM-NTF-305", at: "2026-02-09T11:05:00+03:00", icon: "bi-shield-exclamation", tone: "info", text: "Mercy Akinyi suspension review due 21 Feb — compliance hold", target: "recruiter:WM-RCT-0007", read: true },
];

export interface SosIncident {
  id: string;
  severity: "critical" | "high";
  country: string;
  summary: string;
  agent: string;
  status: string;
  eta: string;
}

export const SOS_INCIDENTS: SosIncident[] = [
  { id: "WM-SOS-2026-0093", severity: "critical", country: "Saudi Arabia · Riyadh", summary: "Medical repatriation — worker hospitalised, employer unresponsive", agent: "Farah Noor", status: "Agent dispatched", eta: "Charter seat 21 Feb" },
  { id: "WM-SOS-2026-0094", severity: "high", country: "UAE · Dubai", summary: "Wage withholding — 4 workers, 3 months unpaid", agent: "Farah Noor", status: "Consulate engaged", eta: "Consulate meeting 19 Feb" },
];

export interface Account {
  role: Role;
  label: string;
  name: string;
  email: string;
  password: string;
}

export const ACCOUNTS: Account[] = [
  { role: "super", label: "Super Admin", name: "Daniel Milimo", email: "admin@workmo.co.ke", password: "WM-Super@2025" },
  { role: "recruitment", label: "Recruitment Admin", name: "Wanjiru Njoroge", email: "recruitment@workmo.co.ke", password: "WM-Recruit@2025" },
  { role: "finance", label: "Finance Admin", name: "Daniel Korir", email: "finance@workmo.co.ke", password: "WM-Finance@2025" },
  { role: "jobs", label: "Jobs Admin", name: "Kevin Ochieng", email: "jobs@workmo.co.ke", password: "WM-Jobs@2025" },
  { role: "verification", label: "Verification Admin", name: "Sylvia Muthoni", email: "verification@workmo.co.ke", password: "WM-Verify@2025" },
  { role: "sos", label: "SOS Ops", name: "Farah Noor", email: "sos@workmo.co.ke", password: "WM-SOS@2025" },
  { role: "compliance", label: "Compliance Admin", name: "Susan Wafula", email: "compliance@workmo.co.ke", password: "WM-Compliance@2025" },
];

export const COSIGNERS = [
  { id: "super", name: "Achieng' Kamau", role: "Super Admin" },
  { id: "finance", name: "Daniel Korir", role: "Finance Admin" },
  { id: "compliance", name: "Susan Wafula", role: "Compliance Admin" },
];

export const DEMO_2FA = "493021";

export const COUNTIES = [
  "Nairobi", "Mombasa", "Kisumu", "Kakamega", "Bungoma", "Siaya", "Uasin Gishu", "Trans-Nzoia",
  "Nakuru", "Nyeri", "Murang'a", "Kitui", "Garissa", "Machakos", "Kisii", "Meru", "Kilifi", "Kwale", "Busia", "Vihiga",
];

export const REGIONS = ["Nairobi", "Coast", "Western", "Rift Valley", "Nyanza", "Central", "Eastern"];

export const CHANNEL_META: Record<PayChannel, { label: string; icon: string; fee: string; eta: string }> = {
  wallet: { label: "Recruiter wallet (R-4)", icon: "bi-wallet2", fee: "No fee", eta: "Instant" },
  mpesa: { label: "M-Pesa B2C · Paybill 400200", icon: "bi-phone", fee: "No fee", eta: "~2 minutes" },
  bank: { label: "Bank EFT (same-day)", icon: "bi-bank", fee: "KES 35 / recipient", eta: "17:00 EAT cut-off" },
};

/* ---------------- Derived series ---------------- */

export interface WeekPoint {
  week: string;
  projected: number;
  actual: number;
}

const WEEK_LABELS = ["05 Jan", "12 Jan", "19 Jan", "26 Jan", "02 Feb", "09 Feb", "16 Feb"];

/** Deterministic projected-vs-actual weekly earnings per recruiter. */
export function earningsSeries(r: Recruiter): WeekPoint[] {
  const rand = seeded(r.id);
  const base = Math.max(650, Math.round(r.paidKes / 26));
  return WEEK_LABELS.map((week, i) => {
    const projected = Math.round((base * (1 + i * 0.055)) / 10) * 10;
    const actual = Math.round((projected * (0.68 + rand() * 0.52)) / 10) * 10;
    return { week, projected, actual };
  });
}
