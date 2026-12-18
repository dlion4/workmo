/* Phase-1 demo members for sign-in and role routing. Never real people's data
   beyond the demo; every demo password is DEMO_PASSWORD. */

import { normalizePhoneKE } from "@/data/counties";

export type Role = "worker" | "recruiter" | "staff";

export interface Member {
  id: string;
  name: string;
  phone: string;       // E.164
  email: string;
  role: Role;
  staffRole?: string;
  twoFactor: boolean;
  county: string;
}

export const DEMO_PASSWORD = "WorkmoDemo1";

export const MEMBERS: Member[] = [
  { id: "WM-MBR-00123", name: "Brian Otieno", phone: "+254722118402", email: "brian.otieno@gmail.com", role: "worker", twoFactor: false, county: "Bungoma" },
  { id: "WM-MBR-00456", name: "Hamza Hassan", phone: "+254711204956", email: "hamza.hassan@gmail.com", role: "recruiter", twoFactor: false, county: "Mombasa" },
  { id: "WM-MBR-00007", name: "Wanjiku Kamau", phone: "+254700555019", email: "wanjiku.kamau@workmo.co.ke", role: "staff", staffRole: "Super admin", twoFactor: true, county: "Nairobi" },
];

/** find by phone (any Kenyan format) or email (case-insensitive) */
export function findMember(identifier: string): Member | undefined {
  const v = identifier.trim().toLowerCase();
  if (v.includes("@")) return MEMBERS.find((m) => m.email.toLowerCase() === v);
  const phone = normalizePhoneKE(v.replace(/[\s-]/g, ""));
  return MEMBERS.find((m) => m.phone === phone);
}
