/* A-3 onboarding — one Zod schema for all 8 steps (+ review), per-step field
   lists for step-by-step validation, and a completeness score for the ring. */

import { z } from "zod";
import type { FieldPath } from "react-hook-form";
import { COUNTIES, PHONE_PATTERN } from "@/data/counties";

const clean = (s: string) => s.replace(/[\s-]/g, "");
const isPhone = (s: string) => PHONE_PATTERN.test(clean(s));
const optPhone = (s: string) => s === "" || isPhone(s);

export const onboardSchema = z
  .object({
    // 1 identity & KYC
    legalName: z.string().min(3, "Enter your legal name as on your ID"),
    dob: z.string(),
    gender: z.string().min(1, "Choose one"),
    marital: z.string().min(1, "Choose one"),
    idType: z.string().min(1),
    idNumber: z.string().min(1, "Enter your ID or passport number"),
    nokName: z.string().min(3, "Enter a name"),
    nokPhone: z.string().refine(isPhone, "Enter a valid Kenyan number"),
    nokRelation: z.string().min(1, "Choose a relation"),
    photoUploaded: z.boolean(),
    // 2 contact & region
    phone: z.string().refine(isPhone, "Enter a valid Kenyan number, e.g. 0712 345 678"),
    altPhone: z.string().refine(optPhone, "Enter a valid Kenyan number"),
    email: z.string().refine((s) => s === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s), "Enter a valid email"),
    whatsapp: z.boolean(),
    county: z.string().min(1, "Pick your home county"),
    subCounty: z.string(),
    ward: z.string().min(2, "Enter your ward"),
    address: z.string().min(5, "Enter your current address"),
    // 3 job preferences
    targetRegions: z.array(z.string()).min(1, "Pick at least one region"),
    sectors: z.array(z.string()).min(1, "Pick at least one sector"),
    minSalary: z.string().min(1, "Choose a minimum"),
    relocate: z.boolean(),
    earliestDate: z.string().min(1, "Pick a date"),
    localOnly: z.boolean(),
    // 4 skills
    experience: z.array(z.string()),
    years: z.string().min(1, "Choose one"),
    licences: z.array(z.string()),
    languages: z.array(z.string()).min(1, "Pick at least one language"),
    literacy: z.string().min(1, "Rate yourself"),
    numeracy: z.string().min(1, "Rate yourself"),
    certificatesUploaded: z.boolean(),
    // 5 documents (flags only — nothing blocks)
    docs: z.object({
      id: z.boolean(), photo: z.boolean(), certificate: z.boolean(),
      medical: z.boolean(), conduct: z.boolean(), cv: z.boolean(),
    }),
    // 6 contract preference
    contract: z.string().min(1, "Choose the contract that interests you most"),
    sponsorName: z.string(),
    sponsorPhone: z.string(),
    motivation: z.string(),
    // 7 repayment & finance
    repayment: z.string().min(1, "Choose a repayment model"),
    salaryBand: z.string().min(1, "Choose a band"),
    obligations: z.string(),
    channel: z.string().min(1),
    sosOptIn: z.boolean(),
    sosTier: z.string(),
    virtualAccount: z.boolean(),
    // 8 references & emergency
    ref1Name: z.string().min(3, "Enter a referee's name"),
    ref1Phone: z.string().refine(isPhone, "Enter a valid Kenyan number"),
    ref1Relation: z.string().min(1, "Choose a relation"),
    ref2Name: z.string().min(3, "Enter a referee's name"),
    ref2Phone: z.string().refine(isPhone, "Enter a valid Kenyan number"),
    ref2Relation: z.string().min(1, "Choose a relation"),
    abroadName: z.string(),
    abroadPhone: z.string(),
    abroadRelation: z.string(),
    abroadCountry: z.string(),
    consulateAware: z.boolean(),
  })
  .superRefine((d, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const age = (Date.now() - Date.parse(d.dob)) / 31_557_600_000;
    if (!d.dob || Number.isNaN(age) || age < 18) add("dob", "You must be 18 or older to join");
    const idOk = d.idType === "passport" ? /^[A-Z]{1,2}\d{6,7}$/i.test(d.idNumber) : /^\d{8}$/.test(d.idNumber);
    if (!idOk) add("idNumber", d.idType === "passport" ? "Passport format: letter + 7 digits, e.g. A1234567" : "National ID is 8 digits");
    const subs = COUNTIES.find((c) => c.name === d.county)?.subcounties;
    if (subs && !d.subCounty) add("subCounty", "Choose your sub-county");
    if (d.contract === "sponsored") {
      if (d.sponsorName.trim().length < 3) add("sponsorName", "Enter your sponsor's name");
      if (!isPhone(d.sponsorPhone)) add("sponsorPhone", "Enter the sponsor's Kenyan number");
    }
    if (d.contract === "endowment" && d.motivation.trim().length < 40) {
      add("motivation", "Write at least 40 characters — tell us why this matters to you");
    }
    if (d.sosOptIn && !d.sosTier) add("sosTier", "Choose a tier");
    if (!d.localOnly) {
      if (d.abroadName.trim().length < 3) add("abroadName", "Enter your contact abroad");
      if (!isPhone(d.abroadPhone)) add("abroadPhone", "Enter a valid Kenyan number");
      if (!d.abroadRelation) add("abroadRelation", "Choose a relation");
      if (d.abroadCountry.trim().length < 2) add("abroadCountry", "Enter the country they live in");
    }
  });

export type OnboardValues = z.infer<typeof onboardSchema>;

export const onboardDefaults: OnboardValues = {
  legalName: "", dob: "", gender: "", marital: "", idType: "national", idNumber: "",
  nokName: "", nokPhone: "", nokRelation: "", photoUploaded: false,
  phone: "", altPhone: "", email: "", whatsapp: true, county: "", subCounty: "", ward: "", address: "",
  targetRegions: [], sectors: [], minSalary: "", relocate: false, earliestDate: "", localOnly: false,
  experience: [], years: "", licences: [], languages: [], literacy: "", numeracy: "", certificatesUploaded: false,
  docs: { id: false, photo: false, certificate: false, medical: false, conduct: false, cv: false },
  contract: "", sponsorName: "", sponsorPhone: "", motivation: "",
  repayment: "", salaryBand: "", obligations: "", channel: "mpesa", sosOptIn: false, sosTier: "tier-standard", virtualAccount: true,
  ref1Name: "", ref1Phone: "", ref1Relation: "", ref2Name: "", ref2Phone: "", ref2Relation: "",
  abroadName: "", abroadPhone: "", abroadRelation: "", abroadCountry: "", consulateAware: false,
};

/** the fields each step validates (step index 0–7; the review step has none) */
export const STEP_FIELDS: FieldPath<OnboardValues>[][] = [
  ["legalName", "dob", "gender", "marital", "idType", "idNumber", "nokName", "nokPhone", "nokRelation", "photoUploaded"],
  ["phone", "altPhone", "email", "whatsapp", "county", "subCounty", "ward", "address"],
  ["targetRegions", "sectors", "minSalary", "relocate", "earliestDate", "localOnly"],
  ["experience", "years", "licences", "languages", "literacy", "numeracy", "certificatesUploaded"],
  ["docs.id", "docs.photo", "docs.certificate", "docs.medical", "docs.conduct", "docs.cv"],
  ["contract", "sponsorName", "sponsorPhone", "motivation"],
  ["repayment", "salaryBand", "obligations", "channel", "sosOptIn", "sosTier", "virtualAccount"],
  ["ref1Name", "ref1Phone", "ref1Relation", "ref2Name", "ref2Phone", "ref2Relation", "abroadName", "abroadPhone", "abroadRelation", "abroadCountry", "consulateAware"],
  [],
];

/* fields that may stay empty — everything else counts toward completeness */
const OPTIONAL = new Set<string>([
  "photoUploaded", "altPhone", "email", "whatsapp", "subCounty", "relocate", "localOnly", "experience", "licences",
  "certificatesUploaded", "docs.id", "docs.photo", "docs.certificate", "docs.medical", "docs.conduct", "docs.cv",
  "sponsorName", "sponsorPhone", "motivation", "obligations", "channel", "sosOptIn", "sosTier", "virtualAccount",
  "abroadName", "abroadPhone", "abroadRelation", "abroadCountry", "consulateAware",
]);

export const REQUIRED_FIELDS: string[] = STEP_FIELDS.flat().map(String).filter((f) => !OPTIONAL.has(f));

/** 0–100: share of required fields that currently validate */
export function completeness(values: object): number {
  const parsed = onboardSchema.safeParse({ ...onboardDefaults, ...values });
  const bad = new Set(parsed.success ? [] : parsed.error.issues.map((i) => i.path.join(".")));
  const ok = REQUIRED_FIELDS.filter((f) => !bad.has(f)).length;
  return Math.round((ok / REQUIRED_FIELDS.length) * 100);
}
