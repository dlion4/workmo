"use client";

/* A-6 Reset Password — after OTP success. New password + confirm with a strength
   meter, log-out-other-sessions toggle, submit → sign-in. */

import { useState } from "react";
import { useRouter, useSearchParams } from "@/compat/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "@/components/ui/wm-link";
import { AuthShell, AuthLegalLinks } from "@/components/auth/auth-shell";
import { useToast } from "@/components/providers";
import { useResetPassword } from "@/services/hooks";

const schema = z
  .object({
    password: z.string().min(8, "At least 8 characters").regex(/[a-z]/, "Add a lowercase letter").regex(/[A-Z]/, "Add an uppercase letter").regex(/\d/, "Add a number"),
    confirm: z.string(),
    logoutOthers: z.boolean(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" });
type Values = z.infer<typeof schema>;

function strength(pw: string): { score: number; label: string; cls: string } {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 1;
  if (/\d/.test(pw)) s += 1;
  if (/[^A-Za-z0-9]/.test(pw)) s += 1;
  const label = ["Too short", "Weak", "Fair", "Good", "Strong", "Very strong"][s] ?? "Too short";
  const cls = ["is-0", "is-1", "is-1", "is-2", "is-3", "is-3"][s] ?? "is-0";
  return { score: s, label, cls };
}

export function ResetPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const reset = useResetPassword();
  const [verified] = useState(params.get("verified") === "1" || params.get("to") !== null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { password: "", confirm: "", logoutOthers: true } });
  const pw = watch("password");
  const st = strength(pw);

  const onSubmit = handleSubmit((v) =>
    reset.mutate(v.logoutOthers, {
      onSuccess: (r) => {
        toast.push({ variant: "sim", title: `Password changed — SIMULATED (${r.ref})`, body: r.note });
        window.setTimeout(() => router.push("/auth/signin"), 900);
      },
    }),
  );

  return (
    <AuthShell
      step={1}
      pageClass="page-auth-reset"
      title="Choose a new password"
      sub={verified ? "Your code is verified. Pick a new password you haven't used on WORKMO before." : "Verify your code first, then choose a new password."}
      topRight={
        <Link href="/auth/signin" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
          Back to sign in
        </Link>
      }
      footer={<AuthLegalLinks />}
    >
      {!verified ? (
        <div className="wm-card wm-forgot">
          <p className="mb-3">We couldn't find a verified reset on this device. Start the reset again to get a fresh code.</p>
          <Link href="/auth/forgot-password" className="wm-btn wm-btn--primary">Start password reset <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
      ) : (
        <form method="post" onSubmit={onSubmit} noValidate className="wm-card wm-reset d-flex flex-column gap-4" aria-label="Set a new password">
          <div>
            <label htmlFor="rs-pass" className="form-label fw-semibold">New password</label>
            <input id="rs-pass" type="password" className={`form-control form-control-lg${errors.password ? " is-invalid" : ""}`} autoComplete="new-password" {...register("password")} />
            {errors.password ? <div className="invalid-feedback">{errors.password.message}</div> : null}
            <div className="wm-strength" role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={5} aria-valuenow={st.score}>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`wm-strength__seg${pw && i < st.score ? ` ${st.cls}` : ""}`} />
              ))}
              <span className={`wm-strength__label ${st.cls}`}>{pw ? st.label : " "}</span>
            </div>
          </div>
          <div>
            <label htmlFor="rs-confirm" className="form-label fw-semibold">Confirm new password</label>
            <input id="rs-confirm" type="password" className={`form-control form-control-lg${errors.confirm ? " is-invalid" : ""}`} autoComplete="new-password" {...register("confirm")} />
            {errors.confirm ? <div className="invalid-feedback">{errors.confirm.message}</div> : null}
          </div>
          <label className="wm-toggle">
            <input type="checkbox" className="form-check-input" {...register("logoutOthers")} />
            <span>
              <span className="fw-semibold">Sign out other devices</span>
              <span className="d-block text-secondary" style={{ fontSize: "var(--fs-label)" }}>Recommended after a reset — any other open session is closed.</span>
            </span>
          </label>
          <button type="submit" className="wm-btn wm-btn--primary wm-btn--lg" disabled={reset.isPending}>
            {reset.isPending ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Saving…</> : <>Set new password <i className="bi bi-check2" aria-hidden="true" /></>}
          </button>
          <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>After this you sign in again with the new password.</p>
        </form>
      )}
    </AuthShell>
  );
}
