/* WORKMO — auth services (Phase-1 local mock). Phase-2 signatures:
   POST /api/auth/signup · /api/auth/otp/send · /api/auth/otp/verify
   POST /api/auth/signin · /api/auth/reset/request · /api/onboarding/complete
   Nothing here performs a real network call or stores anything server-side. */

import type { SimResult } from "@/types";
import { fakeLatency, maskPhone, normalizePhoneKE, simRef } from "@/data/format";
import { DEMO_PASSWORD, findMember, type Member } from "@/data/members";

/* ------------------------------ A-1 sign up ------------------------------- */

export interface SignupInput {
  fullName: string;
  preferredName?: string;
  phone: string;          // already normalized to E.164 by the schema
  email?: string;
  password: string;
  county: string;
  subCounty?: string;
  homeTown?: string;
  intent: "worker" | "recruiter" | "staff";
  inviteCode?: string;
  heardAbout: string;
  referralCode?: string;
  consent: { terms: boolean; privacy: boolean; conduct?: boolean };
  context: { job?: string; contract?: string; service?: string; serviceLevel?: string; next?: string };
}

export interface SignupResult extends SimResult {
  memberId: string;
  phoneMasked: string;
}

/** Phase 1: drafts a member locally. Phase 2: creates the member, hashes the password, texts an OTP. */
export async function signup(input: SignupInput): Promise<SignupResult> {
  await fakeLatency();
  const phone = normalizePhoneKE(input.phone);
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("MBR"),
    memberId: simRef("MBR"),
    phoneMasked: maskPhone(phone),
    note: `SIMULATED — a member record for ${input.fullName} (${input.county}) was drafted locally with intent "${input.intent}". No account was created and no SMS was sent. In Phase 2 this returns a real member id and texts an OTP to ${phone}.`,
  };
}

/* ------------------------------ OTP (A-1 / A-5 / A-2) ---------------------- */

export interface OtpResult extends SimResult {
  demoCode: string;
}

/** Phase 1: the OTP is the prefilled demo code 123456. Phase 2: a real SMS OTP. */
export async function sendOtp(phoneE164: string): Promise<OtpResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("OTP"),
    demoCode: "123456",
    note: `SIMULATED — an OTP would be sent to ${phoneE164} by SMS (Africa's Talking) in Phase 2. In this build the code is prefilled: 123456.`,
  };
}

export interface OtpVerifyResult extends SimResult {
  /** the verdict — never infer it from the note text */
  valid: boolean;
}

export async function verifyOtp(phoneE164: string, code: string): Promise<OtpVerifyResult> {
  await fakeLatency();
  const ok = code === "123456";
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("OTP"),
    valid: ok,
    note: ok
      ? "SIMULATED — the demo code 123456 is accepted locally. Phase 2 verifies the real SMS code."
      : "SIMULATED — wrong code. In this build the only accepted demo code is 123456.",
  };
}

/* ------------------------------ A-2 sign in -------------------------------- */

export interface SignInResult {
  ok: boolean;
  ref: string;
  member?: Member;
  reason?: "not-found" | "bad-password";
}

/** Phase 1: looks the identifier up in the demo member list. Phase 2: real credentials + JWT. */
export async function signIn(identifier: string, password: string): Promise<SignInResult> {
  await fakeLatency();
  const ref = simRef("LOG");
  const member = findMember(identifier);
  if (!member) return { ok: false, ref, reason: "not-found" };
  if (password !== DEMO_PASSWORD) return { ok: false, ref, reason: "bad-password" };
  return { ok: true, ref, member };
}

/* ------------------------------ A-5 forgot --------------------------------- */

export type ResetChannel = "sms" | "whatsapp" | "email";

export interface ResetResult {
  ok: boolean;
  ref: string;
  mode: "simulated";
  channel: ResetChannel;
  demoCode: string;
  note: string;
}

/** Phase 1: finds the demo member and drafts a reset code. Phase 2: sends a real code. */
export async function requestReset(identifier: string, channel: ResetChannel): Promise<ResetResult> {
  await fakeLatency();
  const ref = simRef("RST");
  const member = findMember(identifier);
  if (!member) {
    return { ok: false, ref, mode: "simulated", channel, demoCode: "", note: "No account matches that number or email." };
  }
  const to = channel === "email" ? member.email : maskPhone(member.phone);
  const via = channel === "whatsapp" ? "WhatsApp" : channel === "email" ? "email" : "SMS";
  return {
    ok: true,
    ref,
    mode: "simulated",
    channel,
    demoCode: "123456",
    note: `SIMULATED — a 6-digit reset code would be sent by ${via} to ${to}. Demo code: 123456. Nothing was sent.`,
  };
}


/* ------------------------------ A-7 resend ---------------------------------- */

export async function resendOtp(phoneE164: string, channel: "sms" | "whatsapp" | "email"): Promise<OtpResult> {
  await fakeLatency();
  const via = channel === "whatsapp" ? "WhatsApp" : channel === "email" ? "email" : "SMS";
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("OTP"),
    demoCode: "123456",
    note: `SIMULATED — a new code would be resent by ${via} to ${maskPhone(phoneE164)}. Demo code stays 123456. Nothing was sent.`,
  };
}

/* ------------------------------ A-6 reset ----------------------------------- */

export async function resetPassword(logoutOthers: boolean): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("PWD"),
    note: logoutOthers
      ? "SIMULATED — the new password would be saved and every other session signed out. Nothing was stored."
      : "SIMULATED — the new password would be saved. Nothing was stored.",
  };
}

/* ------------------------------ A-8 2FA + wallet PIN ------------------------ */

export interface TotpEnrollResult extends SimResult {
  secret: string;
  otpauth: string;
  recoveryCodes: string[];
}

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function rand(n: number, alphabet = ALPHA): string {
  let out = "";
  for (let i = 0; i < n; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

/** Phase 1: generates a real TOTP secret locally (RFC 6238) — nothing is sent.
 *  The QR is a real otpauth:// URI rendered as SVG, so an authenticator app works. */
export async function enrollTotp(account: string): Promise<TotpEnrollResult> {
  await fakeLatency();
  const secret = rand(20).match(/.{4}/g)!.join("");
  const clean = secret.replace(/\s/g, "");
  const otpauth = `otpauth://totp/WORKMO:${encodeURIComponent(account)}?secret=${clean}&issuer=WORKMO&algorithm=SHA1&digits=6&period=30`;
  const recoveryCodes = Array.from({ length: 8 }, () => `${rand(4, "0123456789")}-${rand(4, "0123456789")}`);
  return {
    ok: true, mode: "simulated", ref: simRef("2FA"),
    secret, otpauth, recoveryCodes,
    note: "SIMULATED — the secret was generated in your browser and is not stored on a server yet. Scan the QR with Google Authenticator, 1Password or Authy.",
  };
}

/** RFC 6238 TOTP — computed locally so a real authenticator app's code verifies. */
export async function verifyTotp(secret: string, code: string): Promise<SimResult> {
  await fakeLatency();
  const clean = secret.replace(/\s/g, "");
  const [cur, prev] = await Promise.all([totpNow(clean, 30, 6, 0), totpNow(clean, 30, 6, -1)]);
  const ok = cur === code || prev === code;
  return {
    ok: true, mode: "simulated", ref: simRef("2FA"),
    note: ok
      ? "SIMULATED — your authenticator code matched locally. 2FA would be switched on for this account in Phase 2."
      : "That code doesn't match. Check the phone's clock, or wait for the next 30-second code.",
  };
}

const sha1 = (bytes: number[]) => crypto.subtle.digest("SHA-1", new Uint8Array(new Uint8Array(bytes).buffer));

async function hmacSha1(key: number[], msg: number[]): Promise<Uint8Array> {
  const k = new Uint8Array(64);
  k.set(key.length > 64 ? new Uint8Array(await sha1(key)) : key);
  const innerHash = new Uint8Array(await sha1([...Array.from(k, (b) => b ^ 0x36), ...msg]));
  return new Uint8Array(await sha1([...Array.from(k, (b) => b ^ 0x5c), ...innerHash]));
}

function base32Decode(s: string): Uint8Array {
  const bits: number[] = [];
  for (const ch of s.toUpperCase()) {
    const v = ALPHA.indexOf(ch);
    if (v < 0) continue;
    for (let i = 4; i >= 0; i -= 1) bits.push((v >> i) & 1);
  }
  const out = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < out.length; i += 1) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i * 8 + j];
    out[i] = b;
  }
  return out;
}

async function totpNow(secret: string, period: number, digits: number, offsetSteps: number): Promise<string> {
  const counter = Math.floor(Date.now() / 1000 / period) + offsetSteps;
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setBigUint64(0, BigInt(counter));
  const h = await hmacSha1(Array.from(base32Decode(secret)), Array.from(msg));
  const o = h[h.length - 1] & 0xf;
  const code = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(code % 10 ** digits).padStart(digits, "0");
}

export interface PinResult extends SimResult {
  valid: boolean;
}

export async function setWalletPin(pin: string): Promise<PinResult> {
  await fakeLatency();
  const weak = /^(\d)\1{3}$/.test(pin) || ["0123", "1234", "2345", "3456", "4567", "5678", "6789", "9876", "8765", "7654", "6543", "5432", "4321", "3210"].includes(pin);
  return {
    ok: true, mode: "simulated", ref: simRef("PIN"), valid: !weak,
    note: weak
      ? "That PIN is too easy to guess. Pick four digits that aren't a run or all the same."
      : "SIMULATED — your wallet PIN would be stored hashed and never shown again. Nothing was stored.",
  };
}

export async function testWalletPin(pin: string, expected: string): Promise<PinResult> {
  await fakeLatency();
  return {
    ok: true, mode: "simulated", ref: simRef("PIN"), valid: pin === expected,
    note: pin === expected
      ? "SIMULATED — a KES 100 test authorisation would be approved and reversed. No money moved."
      : "That PIN doesn't match. Try again — 3 wrong tries lock the wallet until an admin resets it.",
  };
}

export async function requestPinReset(reason: string): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true, mode: "simulated", ref: simRef("PIN"),
    note: `SIMULATED — a PIN reset request ("${reason.slice(0, 60)}") would go to the finance team, who verify you by OTP and log the change in the audit trail. Nothing was sent.`,
  };
}

/* ------------------------------ A-3 onboarding ----------------------------- */

export async function completeOnboarding(summary: { completeness: number; name: string }): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("ONB"),
    note: `SIMULATED — profile for ${summary.name} (${summary.completeness}% complete) was saved locally. Nothing was sent to a server.`,
  };
}
