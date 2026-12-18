/* A-7 verify-otp — decides where a verified code sends the user. Read on the
   client from the URL (?to= · ?next= · ?then= · ?reset= · ?channel= · signup
   context carried from A-1: ?job= ?contract= ?intent= ?terms=). */

import { readContext, readSession } from "@/lib/storage";
import { roleHome } from "@/data/onboarding";

export type FlowKind = "signup" | "signin-2fa" | "forgot" | "wallet";

export interface OtpFlow {
  kind: FlowKind;
  /** human label for the masked destination, e.g. "•••• 402 via SMS" */
  destination: string;
  channel: "sms" | "whatsapp" | "email";
  /** route taken once the code verifies */
  next: string;
  /** context chips carried through (signup) */
  chips: { icon: string; label: string }[];
}

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, "");
  if (d.includes("@") || v.includes("@")) return `${v.slice(0, 2)}•••@${v.split("@")[1] ?? ""}`;
  return d.length >= 4 ? `•••• ${d.slice(-4)}` : "your phone";
};

/** only same-origin absolute paths are honoured — never an external redirect */
function safePath(p: string | null | undefined, fallback: string): string {
  if (!p) return fallback;
  try {
    const u = new URL(p, "http://local");
    return u.origin === "http://local" ? `${u.pathname}${u.search}${u.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export function buildFlow(params: URLSearchParams): OtpFlow {
  const to = params.get("to") ?? "";
  const channel = (params.get("channel") as OtpFlow["channel"]) || "sms";
  const reset = params.get("reset") === "1";
  const nextParam = params.get("next");
  const thenParam = params.get("then");

  // signup context (from A-1): job / contract / intent / terms
  const chips: OtpFlow["chips"] = [];
  const job = params.get("job");
  const contract = params.get("contract");
  const intent = params.get("intent");
  const terms = params.get("terms");
  if (job) chips.push({ icon: "bi-briefcase", label: `Job ${job}` });
  if (contract) chips.push({ icon: "bi-ui-checks-grid", label: `Contract ${contract}` });
  if (intent) chips.push({ icon: "bi-people", label: `Intent ${intent}` });
  if (terms) chips.push({ icon: "bi-file-text", label: `Terms ${terms}` });

  const session = typeof window === "undefined" ? null : readSession();
  const destination = to ? `${maskPhone(to)} via ${channel === "sms" ? "SMS" : channel === "whatsapp" ? "WhatsApp" : "email"}` : "your phone via SMS";

  // wallet action confirmations come with ?action= and release to ?next=
  if (params.get("action")) {
    // Phase 1: only the Finance dashboard exists; a deep link to a sub-page that
    // isn't built yet would 404, so release to /finance and carry the action along.
    const target = safePath(nextParam, "/finance");
    const known = ["/finance", "/app", "/recruiter", "/admin"];
    const release = known.includes(target.split("?")[0]) ? target : "/finance";
    return { kind: "wallet", destination: "the wallet channel on file", channel: "sms", next: release, chips: [{ icon: "bi-wallet2", label: params.get("action") ?? "" }] };
  }

  if (reset) {
    const q = new URLSearchParams({ to, channel });
    if (nextParam) q.set("next", nextParam);
    return { kind: "forgot", destination, channel, next: `/auth/reset-password?${q.toString()}`, chips };
  }

  if (nextParam === "/auth/2fa" || session?.twoFactor) {
    const then = safePath(thenParam, session ? roleHome(session.role) : "/app");
    return { kind: "signin-2fa", destination, channel, next: then, chips };
  }

  // default: signup → onboarding, carrying context
  const q = new URLSearchParams();
  if (job) q.set("job", job);
  if (contract) q.set("contract", contract);
  if (intent) q.set("intent", intent);
  if (terms) q.set("terms", terms);
  if (nextParam) q.set("next", nextParam);
  const qs = q.toString();
  return { kind: "signup", destination, channel, next: `/auth/onboard${qs ? `?${qs}` : ""}`, chips };
}

/** A-8 finish → chosen dashboard (default /app) */
export function finishDestination(): string {
  const ctx = typeof window === "undefined" ? null : readContext();
  const session = typeof window === "undefined" ? null : readSession();
  if (ctx) {
    const map: Record<string, string> = { jobs: "/app", financial: "/finance", recruiter: "/recruiter", admin: "/admin" };
    if (map[ctx.defaultDashboard]) return map[ctx.defaultDashboard];
  }
  if (session) return roleHome(session.role);
  return "/app";
}
