"use client";

/* A-3 onboarding — the eight step bodies + the review summary. Option pills are
   CSS-driven (:has(input:checked)), so no extra state is needed for selection. */

import { useEffect, useRef, type ReactNode } from "react";
import type { FieldPath, UseFormReturn } from "react-hook-form";
import { useToast } from "@/components/providers";
import { COUNTIES } from "@/data/counties";
import { CONTRACTS } from "@/data/contracts";
import { FUND_TIERS } from "@/data/sos";
import { REGION_LABEL, SECTOR_LABEL, kes } from "@/data/format";
import type { Region, Sector } from "@/types";
import {
  DOCS, GENDERS, LANGUAGES, LICENCES, MARITAL, MIN_SALARY, NOK_RELATIONS, REFEREE_RELATIONS, REPAY,
  SALARY_BANDS, SECTOR_IDS, SKILL_LEVELS, TARGET_REGIONS, YEARS, dashboardsFor, type DocId,
} from "@/data/onboarding";
import type { OnboardValues } from "@/components/auth/onboard-schema";

type F = UseFormReturn<OnboardValues>;
type Name = FieldPath<OnboardValues>;

const cls = (base: string, err?: unknown) => (err ? `${base} is-invalid` : base);
const slug = (s: string) => s.replace(/\W+/g, "-");

function Field({ id, label, error, hint, span = 6, children }: {
  id: string; label: ReactNode; error?: string; hint?: string; span?: number; children: ReactNode;
}) {
  return (
    <div className={`col-12 col-md-${span}`}>
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {error ? <div className="invalid-feedback d-block">{error}</div> : hint ? <div className="form-text">{hint}</div> : null}
    </div>
  );
}

function Err({ msg }: { msg?: string }) {
  return msg ? <div className="text-danger mt-1" style={{ fontSize: "var(--fs-sm)" }}>{msg}</div> : null;
}

/** pill-style checkbox or radio; selection is shown with :has() in CSS */
function Pick({ form, name, value, type, label, icon, sub }: {
  form: F; name: Name; value: string; type: "checkbox" | "radio"; label: string; icon?: string; sub?: string;
}) {
  const id = `pk-${slug(name)}-${slug(value)}`;
  return (
    <label htmlFor={id} className={`wm-pick${sub ? " wm-pick--card" : ""}`}>
      <input id={id} type={type} className="visually-hidden" value={value} {...form.register(name)} />
      {icon ? <span className="wm-pick__icon" aria-hidden="true"><i className={`bi ${icon}`} /></span> : null}
      <span className="wm-pick__text">
        <span className="fw-semibold">{label}</span>
        {sub ? <span className="wm-pick__sub">{sub}</span> : null}
      </span>
    </label>
  );
}

/** on/off switch for a boolean field (no value attribute → boolean) */
function Toggle({ form, name, label, sub }: { form: F; name: Name; label: string; sub?: string }) {
  return (
    <label className="wm-toggle">
      <input type="checkbox" className="form-check-input" {...form.register(name)} />
      <span>
        <span className="fw-semibold">{label}</span>
        {sub ? <span className="d-block text-secondary" style={{ fontSize: "var(--fs-label)" }}>{sub}</span> : null}
      </span>
    </label>
  );
}

/* ----------------------------- 1 identity -------------------------------- */

function StepIdentity({ form }: { form: F }) {
  const { register, formState: { errors: e }, watch, setValue } = form;
  const toast = useToast();
  const idType = watch("idType");
  const photo = watch("photoUploaded");
  return (
    <div className="row g-3">
      <Field id="ob-legal" label="Legal full name (as on your ID)" error={e.legalName?.message} span={12}>
        <input id="ob-legal" className={cls("form-control", e.legalName)} autoComplete="name" {...register("legalName")} />
      </Field>
      <Field id="ob-dob" label="Date of birth" error={e.dob?.message}>
        <input id="ob-dob" type="date" className={cls("form-control", e.dob)} {...register("dob")} />
      </Field>
      <Field id="ob-gender" label="Gender" error={e.gender?.message}>
        <select id="ob-gender" className={cls("form-select", e.gender)} {...register("gender")}>
          <option value="">Choose…</option>
          {GENDERS.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
        </select>
      </Field>
      <Field id="ob-marital" label="Marital status" error={e.marital?.message}>
        <select id="ob-marital" className={cls("form-select", e.marital)} {...register("marital")}>
          <option value="">Choose…</option>
          {MARITAL.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
        </select>
      </Field>
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Identity document</span>
        <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Identity document">
          <Pick form={form} name="idType" type="radio" value="national" label="National ID" sub="8 digits" icon="bi-person-vcard" />
          <Pick form={form} name="idType" type="radio" value="passport" label="Passport" sub="Letter + 7 digits" icon="bi-file-earmark-person" />
        </div>
      </div>
      <Field
        id="ob-idno"
        label={idType === "passport" ? "Passport number" : "National ID number"}
        error={e.idNumber?.message}
        hint={idType === "passport" ? "e.g. A1234567" : "e.g. 24681357"}
      >
        <input id="ob-idno" className={cls("form-control wm-num", e.idNumber)} {...register("idNumber")} />
      </Field>
      <Field id="ob-photo" label="Profile photo" hint="Stored encrypted in your vault (Phase 2).">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button
            id="ob-photo"
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              const next = !photo;
              setValue("photoUploaded", next, { shouldDirty: true });
              toast.push(
                next
                  ? { variant: "sim", title: "Photo queued — SIMULATED", body: "Nothing was uploaded in this build." }
                  : { variant: "info", title: "Photo removed" },
              );
            }}
          >
            <i className={`bi ${photo ? "bi-trash" : "bi-camera"}`} aria-hidden="true" /> {photo ? "Remove photo" : "Upload photo (SIMULATED)"}
          </button>
          {photo ? <span className="wm-chip wm-chip--ok">Queued</span> : null}
        </div>
      </Field>
      <Field id="ob-nok" label="Next of kin — full name" error={e.nokName?.message} span={4}>
        <input id="ob-nok" className={cls("form-control", e.nokName)} {...register("nokName")} />
      </Field>
      <Field id="ob-nokp" label="Next of kin — phone" error={e.nokPhone?.message} span={4}>
        <input id="ob-nokp" inputMode="tel" className={cls("form-control wm-num", e.nokPhone)} {...register("nokPhone")} />
      </Field>
      <Field id="ob-nokr" label="Relation" error={e.nokRelation?.message} span={4}>
        <select id="ob-nokr" className={cls("form-select", e.nokRelation)} {...register("nokRelation")}>
          <option value="">Choose…</option>
          {NOK_RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </Field>
    </div>
  );
}

/* ----------------------------- 2 contact --------------------------------- */

function StepContact({ form }: { form: F }) {
  const { register, formState: { errors: e }, watch, setValue } = form;
  const county = watch("county");
  const subs = COUNTIES.find((c) => c.name === county)?.subcounties;
  // clear a stale sub-county only when the user actually changes the county
  const prev = useRef(county);
  useEffect(() => {
    if (prev.current !== county) {
      prev.current = county;
      setValue("subCounty", "");
    }
  }, [county, setValue]);
  return (
    <div className="row g-3">
      <Field id="ob-phone" label="Primary phone (M-Pesa)" error={e.phone?.message}>
        <input id="ob-phone" inputMode="tel" autoComplete="tel" className={cls("form-control wm-num", e.phone)} {...register("phone")} />
      </Field>
      <Field id="ob-alt" label="Alternative phone (optional)" error={e.altPhone?.message}>
        <input id="ob-alt" inputMode="tel" className={cls("form-control wm-num", e.altPhone)} {...register("altPhone")} />
      </Field>
      <Field id="ob-email" label="Email (optional)" error={e.email?.message}>
        <input id="ob-email" type="email" autoComplete="email" className={cls("form-control", e.email)} {...register("email")} />
      </Field>
      <div className="col-12 col-md-6 d-flex align-items-end">
        <Toggle form={form} name="whatsapp" label="This number is on WhatsApp" sub="We send reminders and SOS check-ins there." />
      </div>
      <Field id="ob-county" label="Home county" error={e.county?.message}>
        <select id="ob-county" className={cls("form-select", e.county)} {...register("county")}>
          <option value="">Choose one of 47 counties…</option>
          {COUNTIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
      </Field>
      <Field id="ob-sub" label={subs ? "Sub-county" : "Sub-county (optional)"} error={e.subCounty?.message}>
        {subs ? (
          <select id="ob-sub" className={cls("form-select", e.subCounty)} {...register("subCounty")}>
            <option value="">Choose…</option>
            {subs.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        ) : (
          <input id="ob-sub" className="form-control" placeholder="e.g. Kitale town" {...register("subCounty")} />
        )}
      </Field>
      <Field id="ob-ward" label="Ward" error={e.ward?.message}>
        <input id="ob-ward" className={cls("form-control", e.ward)} {...register("ward")} />
      </Field>
      <Field id="ob-address" label="Current address" error={e.address?.message} span={12}>
        <textarea id="ob-address" rows={2} className={cls("form-control", e.address)} {...register("address")} />
      </Field>
    </div>
  );
}

/* ----------------------------- 3 job prefs -------------------------------- */

function StepJobs({ form }: { form: F }) {
  const { formState: { errors: e }, register } = form;
  return (
    <div className="row g-4">
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Regions you would work in</span>
        <div className="d-flex flex-wrap gap-2">
          {TARGET_REGIONS.map((r) => (
            <Pick key={r} form={form} name="targetRegions" type="checkbox" value={r} label={REGION_LABEL[r as Region]} />
          ))}
        </div>
        <Err msg={e.targetRegions?.message} />
      </div>
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Sectors you want</span>
        <div className="d-flex flex-wrap gap-2">
          {SECTOR_IDS.map((s) => (
            <Pick key={s} form={form} name="sectors" type="checkbox" value={s} label={SECTOR_LABEL[s as Sector]} />
          ))}
        </div>
        <Err msg={e.sectors?.message} />
      </div>
      <Field id="ob-min" label="Minimum monthly salary" error={e.minSalary?.message}>
        <select id="ob-min" className={cls("form-select", e.minSalary)} {...register("minSalary")}>
          <option value="">Choose…</option>
          {MIN_SALARY.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
        </select>
      </Field>
      <Field id="ob-early" label="Earliest date you can start" error={e.earliestDate?.message}>
        <input id="ob-early" type="date" className={cls("form-control", e.earliestDate)} {...register("earliestDate")} />
      </Field>
      <div className="col-12 d-flex flex-wrap gap-3">
        <Toggle form={form} name="relocate" label="Willing to relocate" sub="Within Kenya, or abroad where the job requires it." />
        <Toggle form={form} name="localOnly" label="Local jobs only (Kenya)" sub="Skips abroad requirements and the abroad contact in step 8." />
      </div>
    </div>
  );
}

/* ----------------------------- 4 skills ----------------------------------- */

function StepSkills({ form }: { form: F }) {
  const { formState: { errors: e }, register, setValue, watch } = form;
  const toast = useToast();
  const uploaded = watch("certificatesUploaded");
  return (
    <div className="row g-4">
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Sectors you have worked in</span>
        <div className="d-flex flex-wrap gap-2">
          {SECTOR_IDS.map((s) => (
            <Pick key={s} form={form} name="experience" type="checkbox" value={s} label={SECTOR_LABEL[s as Sector]} />
          ))}
        </div>
      </div>
      <Field id="ob-years" label="Years of experience" error={e.years?.message}>
        <select id="ob-years" className={cls("form-select", e.years)} {...register("years")}>
          <option value="">Choose…</option>
          {YEARS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}
        </select>
      </Field>
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Licences you hold</span>
        <div className="d-flex flex-wrap gap-2">
          {LICENCES.map((l) => <Pick key={l} form={form} name="licences" type="checkbox" value={l} label={l} />)}
        </div>
      </div>
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Languages you speak</span>
        <div className="d-flex flex-wrap gap-2">
          {LANGUAGES.map((l) => <Pick key={l} form={form} name="languages" type="checkbox" value={l} label={l} />)}
        </div>
        <Err msg={e.languages?.message} />
      </div>
      <Field id="ob-lit" label="Reading & writing (self-assessment)" error={e.literacy?.message}>
        <select id="ob-lit" className={cls("form-select", e.literacy)} {...register("literacy")}>
          <option value="">Rate yourself…</option>
          {SKILL_LEVELS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
        </select>
      </Field>
      <Field id="ob-num" label="Numbers & calculation (self-assessment)" error={e.numeracy?.message}>
        <select id="ob-num" className={cls("form-select", e.numeracy)} {...register("numeracy")}>
          <option value="">Rate yourself…</option>
          {SKILL_LEVELS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
        </select>
      </Field>
      <div className="col-12 d-flex flex-wrap align-items-center gap-2">
        <button
          type="button"
          className="wm-btn wm-btn--outline wm-btn--sm"
          onClick={() => {
            const next = !uploaded;
            setValue("certificatesUploaded", next, { shouldDirty: true });
            toast.push(
              next
                ? { variant: "sim", title: "Training certificates queued — SIMULATED", body: "Phase 2 reads them with OCR. Nothing was uploaded." }
                : { variant: "info", title: "Certificates removed" },
            );
          }}
        >
          <i className="bi bi-upload" aria-hidden="true" /> {uploaded ? "Remove training certificates" : "Upload training certificates (SIMULATED)"}
        </button>
        {uploaded ? <span className="wm-chip wm-chip--ok">Queued</span> : null}
      </div>
    </div>
  );
}

/* ----------------------------- 5 documents -------------------------------- */

function StepDocuments({ form }: { form: F }) {
  const { setValue, watch } = form;
  const toast = useToast();
  const docs = watch("docs");
  const missing = DOCS.filter((d) => !docs[d.id]).length;
  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="wm-chip wm-num">{DOCS.length - missing} of {DOCS.length} uploaded</span>
        <span className={`wm-chip ${missing ? "wm-chip--warn" : "wm-chip--ok"}`}>
          {missing ? `${missing} missing — we remind you before you apply` : "All set"}
        </span>
      </div>
      {DOCS.map((d) => {
        const on = docs[d.id as DocId];
        return (
          <div className="wm-doc" key={d.id}>
            <span className="wm-doc__icon" aria-hidden="true"><i className={`bi ${d.icon}`} /></span>
            <div className="flex-grow-1 min-w-0">
              <div className="fw-semibold">{d.label}</div>
              {on ? (
                <div className="wm-doc__ocr">OCR preview (SIMULATED): name, ID number and dates are extracted in Phase 2 — you confirm them.</div>
              ) : null}
            </div>
            <span className={`wm-chip ${on ? "wm-chip--ok" : "wm-chip--warn"}`}>{on ? "Uploaded" : "Missing"}</span>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => {
                const v = !on;
                setValue(`docs.${d.id}` as `docs.${DocId}`, v, { shouldDirty: true });
                toast.push(
                  v
                    ? { variant: "sim", title: `${d.label} — uploaded (SIMULATED)`, body: "Nothing was uploaded in this build." }
                    : { variant: "info", title: `${d.label} removed` },
                );
              }}
            >
              {on ? "Remove" : "Upload"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ----------------------------- 6 contract --------------------------------- */

function StepContract({ form }: { form: F }) {
  const { formState: { errors: e }, register, watch } = form;
  const contract = watch("contract");
  return (
    <div className="row g-4">
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Which contract interests you most?</span>
        <div className="row row-cols-1 row-cols-md-2 g-2" role="radiogroup" aria-label="Contract">
          {CONTRACTS.map((c) => (
            <div className="col" key={c.type}>
              <Pick form={form} name="contract" type="radio" value={c.type} label={c.label} sub={c.tagline} icon={c.icon} />
            </div>
          ))}
        </div>
        <Err msg={e.contract?.message} />
      </div>
      {contract === "sponsored" ? (
        <>
          <Field id="ob-spn" label="Sponsor's full name" error={e.sponsorName?.message}>
            <input id="ob-spn" className={cls("form-control", e.sponsorName)} {...register("sponsorName")} />
          </Field>
          <Field id="ob-spp" label="Sponsor's phone" error={e.sponsorPhone?.message}>
            <input id="ob-spp" inputMode="tel" className={cls("form-control wm-num", e.sponsorPhone)} {...register("sponsorPhone")} />
          </Field>
        </>
      ) : null}
      {contract === "endowment" ? (
        <Field id="ob-mot" label="Why this matters to you" error={e.motivation?.message} span={12} hint="At least 40 characters. Reviewed with your county, household income and an interview.">
          <textarea id="ob-mot" rows={4} className={cls("form-control", e.motivation)} {...register("motivation")} />
        </Field>
      ) : null}
    </div>
  );
}

/* ----------------------------- 7 finance ---------------------------------- */

function StepFinance({ form }: { form: F }) {
  const { formState: { errors: e }, register, watch } = form;
  const sos = watch("sosOptIn");
  return (
    <div className="row g-4">
      <div className="col-12">
        <span className="form-label fw-semibold d-block">Preferred repayment model</span>
        <div className="row row-cols-1 row-cols-md-3 g-2" role="radiogroup" aria-label="Repayment model">
          {REPAY.map((r) => (
            <div className="col" key={r.v}>
              <Pick form={form} name="repayment" type="radio" value={r.v} label={r.l} sub={r.b} icon={r.icon} />
            </div>
          ))}
        </div>
        <Err msg={e.repayment?.message} />
      </div>
      <Field id="ob-band" label="Expected monthly salary" error={e.salaryBand?.message}>
        <select id="ob-band" className={cls("form-select", e.salaryBand)} {...register("salaryBand")}>
          <option value="">Choose…</option>
          {SALARY_BANDS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
        </select>
      </Field>
      <Field id="ob-obl" label="Existing loans or obligations (optional)" hint="Mobile loans, chama, rent arrears — sizes your instalment.">
        <input id="ob-obl" className="form-control" {...register("obligations")} />
      </Field>
      <div className="col-12 col-md-6">
        <span className="form-label fw-semibold d-block">Default channel for payouts and repayments</span>
        <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Default channel">
          <Pick form={form} name="channel" type="radio" value="mpesa" label="M-Pesa" icon="bi-phone" />
          <Pick form={form} name="channel" type="radio" value="bank" label="Bank account" icon="bi-bank" />
        </div>
      </div>
      <div className="col-12 col-md-6 d-flex flex-column gap-2">
        <Toggle form={form} name="virtualAccount" label="Open a WORKMO virtual account" sub="Receives salary and collects repayments — partner bank, SIMULATED in Phase 1." />
        <Toggle form={form} name="sosOptIn" label="Join the SOS fund" sub="Emergency repatriation and medical cover while abroad." />
      </div>
      {sos ? (
        <Field id="ob-tier" label="SOS fund tier" error={e.sosTier?.message} span={12}
          hint="You can change tier or cadence later in the Finance dashboard.">
          <select id="ob-tier" className={cls("form-select", e.sosTier)} {...register("sosTier")}>
            {FUND_TIERS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} · {kes(t.contributionKes)} {t.cadence === "monthly" ? "/month" : "every 2 weeks"} · cover up to {kes(t.coverKes)}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
    </div>
  );
}

/* ----------------------------- 8 references ------------------------------- */

function RefRow({ form, title, nameF, phoneF, relF }: {
  form: F; title: string; nameF: Name; phoneF: Name; relF: Name;
}) {
  const { register, formState: { errors: e } } = form;
  const get = (n: Name) => (e as Record<string, { message?: string } | undefined>)[n as string]?.message;
  return (
    <div className="col-12">
      <div className="wm-label mb-2">{title}</div>
      <div className="row g-3">
        <Field id={`ob-${nameF}`} label="Full name" error={get(nameF)} span={4}>
          <input id={`ob-${nameF}`} className={cls("form-control", e[nameF as keyof typeof e])} {...register(nameF)} />
        </Field>
        <Field id={`ob-${phoneF}`} label="Phone" error={get(phoneF)} span={4}>
          <input id={`ob-${phoneF}`} inputMode="tel" className={cls("form-control wm-num", e[phoneF as keyof typeof e])} {...register(phoneF)} />
        </Field>
        <Field id={`ob-${relF}`} label="Relation" error={get(relF)} span={4}>
          <select id={`ob-${relF}`} className={cls("form-select", e[relF as keyof typeof e])} {...register(relF)}>
            <option value="">Choose…</option>
            {REFEREE_RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </Field>
      </div>
    </div>
  );
}

function StepReferences({ form }: { form: F }) {
  const { formState: { errors: e }, register, watch } = form;
  const localOnly = watch("localOnly");
  return (
    <div className="row g-4">
      <RefRow form={form} title="Referee 1" nameF="ref1Name" phoneF="ref1Phone" relF="ref1Relation" />
      <RefRow form={form} title="Referee 2" nameF="ref2Name" phoneF="ref2Phone" relF="ref2Relation" />
      <div className="col-12">
        <div className="wm-label mb-2">Emergency contact abroad</div>
        {localOnly ? (
          <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>
            Not needed while &ldquo;Local jobs only&rdquo; is ticked in step 3. Add one any time from your profile.
          </p>
        ) : null}
        <div className="row g-3">
          <Field id="ob-abn" label="Full name" error={e.abroadName?.message} span={4}>
            <input id="ob-abn" className={cls("form-control", e.abroadName)} {...register("abroadName")} />
          </Field>
          <Field id="ob-abp" label="Phone" error={e.abroadPhone?.message} span={4}>
            <input id="ob-abp" inputMode="tel" className={cls("form-control wm-num", e.abroadPhone)} {...register("abroadPhone")} />
          </Field>
          <Field id="ob-abr" label="Relation" error={e.abroadRelation?.message} span={4}>
            <select id="ob-abr" className={cls("form-select", e.abroadRelation)} {...register("abroadRelation")}>
              <option value="">Choose…</option>
              {NOK_RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field id="ob-abc" label="Country they live in" error={e.abroadCountry?.message} span={6}>
            <input id="ob-abc" className={cls("form-control", e.abroadCountry)} placeholder="e.g. Kenya, Uganda, South Africa" {...register("abroadCountry")} />
          </Field>
        </div>
      </div>
      <div className="col-12">
        <Toggle form={form} name="consulateAware" label="Register me with the Kenyan mission where I work" sub="WORKMO tells the embassy or consulate you are there, so they can help in an emergency." />
      </div>
    </div>
  );
}

/* ----------------------------- 9 review ----------------------------------- */

function StepReview({ form, onEdit }: { form: F; onEdit: (i: number) => void }) {
  const v = form.watch();
  const regionNames = v.targetRegions.map((r) => REGION_LABEL[r as Region] ?? r).join(", ") || "—";
  const sectorNames = v.sectors.map((s) => SECTOR_LABEL[s as Sector] ?? s).join(", ") || "—";
  const docsUp = DOCS.filter((d) => v.docs[d.id]).length;
  const contractLabel = CONTRACTS.find((c) => c.type === v.contract)?.label ?? "—";
  const repayLabel = REPAY.find((r) => r.v === v.repayment)?.l ?? "—";
  const rows: { step: number; title: string; lines: string[] }[] = [
    { step: 0, title: "Identity", lines: [v.legalName || "—", `${v.idType === "passport" ? "Passport" : "National ID"} ${v.idNumber || "—"}`, `Next of kin: ${v.nokName || "—"} (${v.nokRelation || "—"})`] },
    { step: 1, title: "Contact & region", lines: [`${v.phone || "—"}${v.altPhone ? ` · ${v.altPhone}` : ""}`, `${v.county || "—"}${v.subCounty ? ` · ${v.subCounty}` : ""} · ${v.ward || "—"}`] },
    { step: 2, title: "Job preferences", lines: [regionNames, `${sectorNames}${v.minSalary ? ` · from ${kes(Number(v.minSalary))}` : ""}`] },
    { step: 3, title: "Skills", lines: [v.licences.join(", ") || "No licences listed", `Languages: ${v.languages.join(", ") || "—"}`] },
    { step: 4, title: "Documents", lines: [`${docsUp} of ${DOCS.length} uploaded`] },
    { step: 5, title: "Contract", lines: [contractLabel, v.contract === "sponsored" ? `Sponsor: ${v.sponsorName || "—"}` : "Sponsor not required"] },
    { step: 6, title: "Repayment & finance", lines: [repayLabel, `Channel: ${v.channel === "bank" ? "Bank" : "M-Pesa"}${v.virtualAccount ? " · virtual account" : ""}`, v.sosOptIn ? `SOS fund: ${FUND_TIERS.find((t) => t.id === v.sosTier)?.label ?? "—"}` : "SOS fund: not joined"] },
    { step: 7, title: "References", lines: [`${v.ref1Name || "—"} · ${v.ref2Name || "—"}`, v.localOnly ? "Local jobs only" : `Abroad: ${v.abroadName || "—"} (${v.abroadCountry || "—"})`] },
  ];
  const dashboards = dashboardsFor("worker");
  return (
    <div className="d-flex flex-column gap-4">
      <div className="row row-cols-1 row-cols-md-2 g-3">
        {rows.map((r) => (
          <div className="col" key={r.step}>
            <div className="wm-review h-100">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                <span className="fw-semibold">{r.title}</span>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onEdit(r.step)}>
                  <i className="bi bi-pencil" aria-hidden="true" /> Edit
                </button>
              </div>
              {r.lines.map((l, i) => (
                <div key={i} className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{l}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="wm-review-preview">
        <span className="wm-label">Your dashboard preview</span>
        <div className="d-flex flex-wrap gap-2 mt-2">
          {dashboards.map((d) => (
            <span key={d.id} className="wm-chip wm-chip--info"><i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}</span>
          ))}
        </div>
        <p className="text-secondary mb-0 mt-2" style={{ fontSize: "var(--fs-sm)" }}>
          Finish to pick where you start. You can switch dashboards any time from the top bar.
        </p>
      </div>
    </div>
  );
}

/* ----------------------------- dispatcher --------------------------------- */

export function StepBody({ step, form, onEdit }: { step: number; form: F; onEdit: (i: number) => void }) {
  switch (step) {
    case 0: return <StepIdentity form={form} />;
    case 1: return <StepContact form={form} />;
    case 2: return <StepJobs form={form} />;
    case 3: return <StepSkills form={form} />;
    case 4: return <StepDocuments form={form} />;
    case 5: return <StepContract form={form} />;
    case 6: return <StepFinance form={form} />;
    case 7: return <StepReferences form={form} />;
    default: return <StepReview form={form} onEdit={onEdit} />;
  }
}
