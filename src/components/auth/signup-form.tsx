"use client";

/* A-1 Sign Up form — S2 basic details (Zod: E.164 phone, password ≥8 mixed),
   S3 region (47 counties + hub sub-counties), S4 dashboard intent (prefilled
   from the URL), S5 how you heard, S6 consent, S7 submit → spinner → A-7. */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/compat/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "@/components/ui/wm-link";
import { COUNTIES, PHONE_PATTERN, normalizePhoneKE } from "@/data/counties";
import { HEARD_OPTIONS, INTENTS, contextChips, intentFromCtx, type SignupContext } from "@/data/auth";
import { useSignup } from "@/services/hooks";
import { useToast } from "@/components/providers";

const schema = z
  .object({
    fullName: z.string().min(3, "Enter your full name as on your ID").max(80),
    preferredName: z.string().max(40).optional().or(z.literal("")),
    phone: z
      .string()
      .transform((s) => s.replace(/[\s-]/g, "")) // users type "0722 345 678"
      .pipe(z.string().regex(PHONE_PATTERN, "Enter a valid Kenyan number, e.g. 0712 345 678 or +254 712 345 678"))
      .transform(normalizePhoneKE),
    email: z.string().email("Enter a valid email").optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[a-z]/, "Add a lowercase letter")
      .regex(/[A-Z]/, "Add an uppercase letter")
      .regex(/\d/, "Add a number"),
    confirm: z.string(),
    county: z.string().min(1, "Pick your home county"),
    subCounty: z.string().optional().or(z.literal("")),
    homeTown: z.string().max(60).optional().or(z.literal("")),
    intent: z.enum(["worker", "recruiter", "staff"]),
    inviteCode: z.string().optional().or(z.literal("")),
    heardAbout: z.string().min(1, "Choose one"),
    referralCode: z.string().optional().or(z.literal("")),
    consentTerms: z.boolean().refine((v) => v, "You must accept the Terms of Service"),
    consentPrivacy: z.boolean().refine((v) => v, "You must accept the Privacy policy (DPA 2019)"),
    consentConduct: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" })
  .refine((d) => d.intent !== "staff" || /^WM-ADM-[A-Z0-9]{6}$/i.test(d.inviteCode ?? ""), {
    path: ["inviteCode"],
    message: "Staff accounts need a valid admin invite code (WM-ADM-XXXXXX)",
  })
  .refine((d) => d.intent !== "recruiter" || !d.inviteCode || /^WM-INV-\d{4}$/i.test(d.inviteCode), {
    path: ["inviteCode"],
    message: "Invite codes look like WM-INV-0000",
  })
  .refine((d) => d.heardAbout !== "referral" || /^WM-REF-\d{4}$/i.test(d.referralCode ?? ""), {
    path: ["referralCode"],
    message: "Referral codes look like WM-REF-0001",
  })
  .refine((d) => d.intent !== "recruiter" || d.consentConduct === true, {
    path: ["consentConduct"],
    message: "Recruiters must accept the recruiter code of conduct",
  });

export type SignupFormValues = z.infer<typeof schema>;

interface SignupFormProps {
  ctx: SignupContext;
}

const PW_RULES = [
  { re: /.{8,}/, label: "8+ characters" },
  { re: /[a-z]/, label: "lowercase" },
  { re: /[A-Z]/, label: "uppercase" },
  { re: /\d/, label: "number" },
];

export function SignupForm({ ctx }: SignupFormProps) {
  const router = useRouter();
  const toast = useToast();
  const mutation = useSignup();
  const [submitted, setSubmitted] = useState(false);

  const initialIntent = intentFromCtx(ctx) ?? "worker";

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      fullName: "", preferredName: "", phone: "", email: "", password: "", confirm: "",
      county: "", subCounty: "", homeTown: "",
      intent: initialIntent, inviteCode: "", heardAbout: "", referralCode: "",
      consentTerms: Boolean(ctx.terms), consentPrivacy: false, consentConduct: false,
    },
  });

  const password = watch("password");
  const intent = watch("intent");
  const heardAbout = watch("heardAbout");
  const county = watch("county");
  const countyObj = useMemo(() => COUNTIES.find((c) => c.name === county), [county]);
  const chips = useMemo(() => contextChips(ctx), [ctx]);

  // when the county changes, clear a stale sub-county
  useEffect(() => {
    setValue("subCounty", "");
  }, [county, setValue]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        fullName: values.fullName.trim(),
        preferredName: values.preferredName?.trim() || undefined,
        phone: values.phone,
        email: values.email?.trim() || undefined,
        password: values.password,
        county: values.county,
        subCounty: values.subCounty || undefined,
        homeTown: values.homeTown?.trim() || undefined,
        intent: values.intent,
        inviteCode: values.inviteCode?.trim() || undefined,
        heardAbout: values.heardAbout,
        referralCode: values.referralCode?.trim() || undefined,
        consent: { terms: values.consentTerms, privacy: values.consentPrivacy, conduct: values.consentConduct },
        context: { job: ctx.job, contract: ctx.contract, service: ctx.service, serviceLevel: ctx.serviceLevel, next: ctx.next },
      },
      {
        onSuccess: (r) => {
          setSubmitted(true);
          toast.push({ variant: "sim", title: `Account drafted — SIMULATED (${r.memberId})`, body: r.note });
          // carry the URL context into A-7 so verify-otp → onboard keeps it
          const q = new URLSearchParams({ phone: normalizePhoneKE(values.phone) });
          if (ctx.next) q.set("next", ctx.next);
          if (ctx.job) q.set("job", ctx.job);
          if (ctx.contract) q.set("contract", ctx.contract);
          if (values.intent !== "worker") q.set("intent", values.intent);
          if (ctx.terms) q.set("terms", ctx.terms);
          window.setTimeout(() => router.push(`/auth/verify-otp?${q.toString()}`), 700);
        },
      },
    );
  });

  const busy = mutation.isPending || isSubmitting || submitted;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="wm-card wm-signup-form d-flex flex-column gap-4">
      {/* URL-prefilled context */}
      {chips.length ? (
        <div className="wm-signup-ctx">
          <span className="wm-label">Carried from the page you came from</span>
          <div className="d-flex flex-wrap gap-1 mt-1">
            {chips.map((c, i) => (
              <span key={i} className="wm-chip wm-chip--info"><i className={`bi ${c.icon}`} aria-hidden="true" /> {c.label}</span>
            ))}
          </div>
        </div>
      ) : null}

      {/* S2 basic details */}
      <fieldset>
        <legend className="wm-legend"><span className="wm-legend__num">1</span> Your details</legend>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="su-name" className="form-label fw-semibold">Full name <span className="text-danger" aria-hidden="true">*</span></label>
            <input id="su-name" className={`form-control${errors.fullName ? " is-invalid" : ""}`} placeholder="As on your national ID, e.g. Oscar Kipkania" autoComplete="name" {...register("fullName")} />
            {errors.fullName ? <div className="invalid-feedback">{errors.fullName.message}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-pref" className="form-label fw-semibold">Preferred name <span className="text-tertiary fw-normal">(optional)</span></label>
            <input id="su-pref" className="form-control" placeholder="e.g. Oscar" autoComplete="nickname" {...register("preferredName")} />
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-phone" className="form-label fw-semibold">Phone (M-Pesa number) <span className="text-danger" aria-hidden="true">*</span></label>
            <input id="su-phone" className={`form-control wm-num${errors.phone ? " is-invalid" : ""}`} placeholder="0712 345 678" inputMode="tel" autoComplete="tel" {...register("phone")} />
            {errors.phone ? <div className="invalid-feedback">{errors.phone.message}</div> : <div className="form-text">We text your sign-in code here. Normalised to +254…</div>}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-email" className="form-label fw-semibold">Email <span className="text-tertiary fw-normal">(optional)</span></label>
            <input id="su-email" type="email" className={`form-control${errors.email ? " is-invalid" : ""}`} placeholder="you@example.co.ke" autoComplete="email" {...register("email")} />
            {errors.email ? <div className="invalid-feedback">{errors.email.message}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-pass" className="form-label fw-semibold">Password <span className="text-danger" aria-hidden="true">*</span></label>
            <input id="su-pass" type="password" className={`form-control${errors.password ? " is-invalid" : ""}`} placeholder="Create a password" autoComplete="new-password" {...register("password")} />
            {errors.password ? <div className="invalid-feedback">{errors.password.message}</div> : null}
            <ul className="wm-pw-rules" aria-label="Password requirements">
              {PW_RULES.map((r) => {
                const ok = r.re.test(password ?? "");
                return (
                  <li key={r.label} className={ok ? "is-ok" : ""}>
                    <i className={`bi ${ok ? "bi-check-circle-fill" : "bi-circle"}`} aria-hidden="true" /> {r.label}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-confirm" className="form-label fw-semibold">Confirm password <span className="text-danger" aria-hidden="true">*</span></label>
            <input id="su-confirm" type="password" className={`form-control${errors.confirm ? " is-invalid" : ""}`} placeholder="Repeat the password" autoComplete="new-password" {...register("confirm")} />
            {errors.confirm ? <div className="invalid-feedback">{errors.confirm.message}</div> : null}
          </div>
        </div>
      </fieldset>

      {/* S3 region */}
      <fieldset>
        <legend className="wm-legend"><span className="wm-legend__num">2</span> Where you're from</legend>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="su-county" className="form-label fw-semibold">Home county <span className="text-danger" aria-hidden="true">*</span></label>
            <select id="su-county" className={`form-select${errors.county ? " is-invalid" : ""}`} {...register("county")}>
              <option value="">Choose one of 47 counties…</option>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
            {errors.county ? <div className="invalid-feedback">{errors.county.message}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-sub" className="form-label fw-semibold">Sub-county {countyObj?.subcounties ? <span className="text-danger" aria-hidden="true">*</span> : <span className="text-tertiary fw-normal">(optional)</span>}</label>
            {countyObj?.subcounties ? (
              <select id="su-sub" className={`form-select${errors.subCounty ? " is-invalid" : ""}`} {...register("subCounty")}>
                <option value="">Choose your sub-county…</option>
                {countyObj.subcounties.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ) : (
              <input id="su-sub" className="form-control" placeholder="e.g. Eldoret town, Kitale" {...register("subCounty")} />
            )}
            {errors.subCounty ? <div className="invalid-feedback">{errors.subCounty.message}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="su-town" className="form-label fw-semibold">Home town <span className="text-tertiary fw-normal">(optional)</span></label>
            <input id="su-town" className="form-control" placeholder="e.g. Kitale, Kisii town" autoComplete="address-level2" {...register("homeTown")} />
          </div>
        </div>
      </fieldset>

      {/* S4 dashboard intent */}
      <fieldset>
        <legend className="wm-legend"><span className="wm-legend__num">3</span> What will you do on WORKMO?</legend>
        <Controller
          control={control}
          name="intent"
          render={({ field }) => (
            <div className="row row-cols-1 row-cols-md-3 g-2" role="radiogroup" aria-label="Dashboard intent">
              {INTENTS.map((opt) => {
                const on = field.value === opt.id;
                return (
                  <div className="col" key={opt.id}>
                    <label className={`wm-intent${on ? " is-on" : ""}`}>
                      <input type="radio" className="visually-hidden" value={opt.id} checked={on} onChange={() => field.onChange(opt.id)} />
                      <span className="wm-intent__icon" aria-hidden="true"><i className={`bi ${opt.icon}`} /></span>
                      <span className="fw-semibold">{opt.title}</span>
                      <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{opt.body}</span>
                    </label>
                  </div>
                );
              })}
            </div>
          )}
        />
        {intent !== "worker" ? (
          <div className="mt-3">
            <label htmlFor="su-code" className="form-label fw-semibold">{INTENTS.find((i) => i.id === intent)?.codeLabel}</label>
            <input
              id="su-code"
              className={`form-control wm-num${errors.inviteCode ? " is-invalid" : ""}`}
              placeholder={INTENTS.find((i) => i.id === intent)?.codePlaceholder}
              {...register("inviteCode")}
            />
            {errors.inviteCode ? <div className="invalid-feedback">{errors.inviteCode.message}</div> : null}
          </div>
        ) : null}
      </fieldset>

      {/* S5 how you heard */}
      <fieldset>
        <legend className="wm-legend"><span className="wm-legend__num">4</span> How did you hear about us?</legend>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="su-heard" className="form-label fw-semibold">Source <span className="text-danger" aria-hidden="true">*</span></label>
            <select id="su-heard" className={`form-select${errors.heardAbout ? " is-invalid" : ""}`} {...register("heardAbout")}>
              <option value="">Choose one…</option>
              {HEARD_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            {errors.heardAbout ? <div className="invalid-feedback">{errors.heardAbout.message}</div> : null}
          </div>
          {heardAbout === "referral" ? (
            <div className="col-12 col-md-6">
              <label htmlFor="su-ref" className="form-label fw-semibold">Recruiter referral code <span className="text-danger" aria-hidden="true">*</span></label>
              <input id="su-ref" className={`form-control wm-num${errors.referralCode ? " is-invalid" : ""}`} placeholder="WM-REF-0001" {...register("referralCode")} />
              {errors.referralCode ? <div className="invalid-feedback">{errors.referralCode.message}</div> : <div className="form-text">Seeds a referral so the recruiter earns KES 50/month while your placement is active.</div>}
            </div>
          ) : null}
        </div>
      </fieldset>

      {/* S6 consent */}
      <fieldset>
        <legend className="wm-legend"><span className="wm-legend__num">5</span> Your consent</legend>
        <div className="d-flex flex-column gap-2">
          <label className="wm-consent">
            <input type="checkbox" className="form-check-input" {...register("consentTerms")} />
            <span>
              I accept the <Link href="/terms" target="_blank">Terms of Service</Link>
              {ctx.terms ? <span className="wm-chip wm-chip--ok ms-1 wm-num">pre-accepted {ctx.terms}</span> : null}
            </span>
          </label>
          {errors.consentTerms ? <div className="text-danger" style={{ fontSize: "var(--fs-sm)" }}>{errors.consentTerms.message}</div> : null}
          <label className="wm-consent">
            <input type="checkbox" className="form-check-input" {...register("consentPrivacy")} />
            <span>
              I accept the <Link href="/policies" target="_blank">Privacy policy</Link> and consent to WORKMO processing my
              data in Kenya under the Data Protection Act, 2019.
            </span>
          </label>
          {errors.consentPrivacy ? <div className="text-danger" style={{ fontSize: "var(--fs-sm)" }}>{errors.consentPrivacy.message}</div> : null}
          {intent === "recruiter" ? (
            <>
              <label className="wm-consent">
                <input type="checkbox" className="form-check-input" {...register("consentConduct")} />
                <span>
                  I accept the <Link href="/terms#recruiter" target="_blank">recruiter code of conduct</Link> — no fees to
                  workers, no passport holding, honest job descriptions.
                </span>
              </label>
              {errors.consentConduct ? <div className="text-danger" style={{ fontSize: "var(--fs-sm)" }}>{errors.consentConduct.message}</div> : null}
            </>
          ) : null}
        </div>
      </fieldset>

      {/* S7 submit */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
          Free forever to browse. Phase 1: the account is drafted locally — nothing is stored or sent.
        </p>
        <button type="submit" className="wm-btn wm-btn--primary wm-btn--lg" disabled={busy}>
          {busy ? (
            <>
              <span className="spinner-border spinner-border-sm" aria-hidden="true" /> Creating your account…
            </>
          ) : (
            <>Create account <i className="bi bi-arrow-right" aria-hidden="true" /></>
          )}
        </button>
      </div>
    </form>
  );
}
