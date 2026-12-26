"use client";

/* A-2 Sign In — phone or email + password, show/hide, remember device, role-based
   landing. Phase 1 demo accounts are one tap away so the flow is testable. */

import { useEffect, useState } from "react";
import { demoAccount } from "@/lib/demo";
import { useRouter } from "@/compat/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "@/components/ui/wm-link";
import { useSignIn } from "@/services/hooks";
import { useToast } from "@/components/providers";
import { writeSession } from "@/lib/storage";
import { PHONE_PATTERN } from "@/data/counties";
import { DEMO_PASSWORD, MEMBERS, type Member } from "@/data/members";
import { DASHBOARDS, roleHome } from "@/data/onboarding";

const schema = z.object({
  identifier: z
    .string()
    .min(3, "Enter your phone or email")
    .refine((v) => v.includes("@") || PHONE_PATTERN.test(v.replace(/[\s-]/g, "")), "Enter a Kenyan number (07… or +254…) or an email"),
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean(),
});
type SigninValues = z.infer<typeof schema>;

export function SigninForm() {
  const router = useRouter();
  const toast = useToast();
  const mutation = useSignIn();
  const [show, setShow] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<SigninValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { identifier: "", password: "", remember: true },
  });

  // ?demo=worker|recruiter|staff pre-fills the demo credentials (never auto-submits)
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("demo");
    if (key !== "worker" && key !== "recruiter" && key !== "staff") return;
    const m = demoAccount(key);
    setValue("identifier", m.phone, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    toast.push({ variant: "sim", title: `Demo details filled — ${m.name}`, body: "Press Sign in to continue. Nothing leaves this browser." });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fillDemo = (m: Member) => {
    setValue("identifier", m.phone, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    toast.push({ variant: "sim", title: `Demo account filled — ${m.name}`, body: "Press Sign in. Demo accounts only; nothing leaves this browser." });
  };

  const onSubmit = handleSubmit((v) => {
    mutation.mutate(
      { identifier: v.identifier, password: v.password },
      {
        onSuccess: (r) => {
          if (!r.ok && r.reason === "not-found") {
            setError("identifier", { message: "No WORKMO account with that number or email. Create one — it's free." });
            return;
          }
          if (!r.ok) {
            setError("password", { message: "That password doesn't match this account." });
            return;
          }
          const m = r.member!;
          writeSession({ memberId: m.id, name: m.name, phone: m.phone, role: m.role, twoFactor: m.twoFactor }, v.remember);
          const dest = roleHome(m.role);
          toast.push({
            variant: "sim",
            title: `Signed in — SIMULATED (${r.ref})`,
            body: `${m.name} · ${m.id}${m.twoFactor ? " · 2FA required next" : ""}. Phase 1 keeps this session in your browser only.`,
          });
          router.push(
            m.twoFactor
              ? `/auth/verify-otp?to=${encodeURIComponent(m.phone)}&next=${encodeURIComponent("/auth/2fa")}&then=${encodeURIComponent(dest)}`
              : dest,
          );
        },
      },
    );
  });

  return (
    <div className="wm-card wm-signin d-flex flex-column gap-4">
      <form method="post" onSubmit={onSubmit} noValidate className="d-flex flex-column gap-3" aria-label="Sign in">
        <div>
          <label htmlFor="si-id" className="form-label fw-semibold">Phone or email</label>
          <input
            id="si-id"
            className={`form-control form-control-lg wm-num${errors.identifier ? " is-invalid" : ""}`}
            placeholder="0712 345 678 or you@example.co.ke"
            autoComplete="username"
            inputMode="email"
            {...register("identifier")}
          />
          {errors.identifier ? <div className="invalid-feedback">{errors.identifier.message}</div> : null}
        </div>

        <div>
          <div className="d-flex justify-content-between align-items-end">
            <label htmlFor="si-pass" className="form-label fw-semibold">Password</label>
            <Link href="/auth/forgot-password" className="wm-signin__forgot">Forgot? Reset it <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
          <div className="input-group input-group-lg">
            <input
              id="si-pass"
              type={show ? "text" : "password"}
              className={`form-control${errors.password ? " is-invalid" : ""}`}
              placeholder="Your password"
              autoComplete="current-password"
              {...register("password")}
            />
            <button
              type="button"
              className="btn btn-outline-secondary"
              aria-pressed={show}
              aria-controls="si-pass"
              onClick={() => setShow((v) => !v)}
            >
              <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
              <span className="visually-hidden">{show ? "Hide password" : "Show password"}</span>
            </button>
            {errors.password ? <div className="invalid-feedback d-block">{errors.password.message}</div> : null}
          </div>
        </div>

        {/* S3 remember device */}
        <label className="wm-toggle">
          <input type="checkbox" className="form-check-input" {...register("remember")} />
          <span>
            <span className="fw-semibold">Remember this device</span>
            <span className="d-block text-secondary" style={{ fontSize: "var(--fs-label)" }}>
              Off = the session ends when you close this browser tab.
            </span>
          </span>
        </label>

        {/* S5 submit */}
        <button type="submit" className="wm-btn wm-btn--primary wm-btn--lg w-100" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Signing you in…</>
          ) : (
            <>Sign in <i className="bi bi-arrow-right" aria-hidden="true" /></>
          )}
        </button>
      </form>

      {/* S4 dashboard reminder */}
      <div className="wm-signin__land">
        <span className="wm-label">You&apos;ll land on your dashboard</span>
        <div className="d-flex flex-wrap gap-1 mt-2">
          {DASHBOARDS.map((d) => (
            <span key={d.id} className="wm-chip"><i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}</span>
          ))}
        </div>
        <p className="text-secondary mb-0 mt-2" style={{ fontSize: "var(--fs-sm)" }}>
          Jobs &amp; Services for workers, Recruiter for recruiters, Admin for WORKMO staff. Accounts with 2FA confirm a code first.
        </p>
      </div>

      {/* Phase-1 demo accounts */}
      <section className="wm-demo" aria-labelledby="demo-heading">
        <h2 id="demo-heading" className="wm-label mb-2">Phase-1 demo accounts</h2>
        <div className="row row-cols-1 row-cols-sm-3 g-2">
          {MEMBERS.map((m) => (
            <div className="col" key={m.id}>
              <button type="button" className="wm-demo__btn" onClick={() => fillDemo(m)}>
                <span className="fw-semibold">{m.name}</span>
                <span className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>
                  {m.role === "staff" ? m.staffRole : m.role === "recruiter" ? "Recruiter" : "Worker"}
                  {m.twoFactor ? " · 2FA" : ""} · {m.county}
                </span>
              </button>
            </div>
          ))}
        </div>
        <p className="text-secondary mb-0 mt-2" style={{ fontSize: "var(--fs-label)" }}>
          Password for all demo accounts: <span className="wm-num fw-semibold">{DEMO_PASSWORD}</span>
        </p>
      </section>

      <p className="mb-0 text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
        New to WORKMO?{" "}
        <Link href="/auth/signup" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
          Create a free account <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
