"use client";

/* A-5 Forgot Password — identifier (phone or email) + channel (SMS · WhatsApp ·
   email, SIMULATED) → A-7 verify-otp with the demo code prefilled. */

import { useRouter } from "@/compat/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRequestReset } from "@/services/hooks";
import { useToast } from "@/components/providers";
import { PHONE_PATTERN } from "@/data/counties";

const CHANNELS = [
  { v: "sms", icon: "bi-chat-square-text", l: "SMS", b: "Code by text to your phone" },
  { v: "whatsapp", icon: "bi-whatsapp", l: "WhatsApp", b: "Code in your WhatsApp chat" },
  { v: "email", icon: "bi-envelope", l: "Email", b: "Code to your registered email" },
] as const;

const schema = z
  .object({
    identifier: z.string().min(3, "Enter your phone or email"),
    channel: z.enum(["sms", "whatsapp", "email"]),
  })
  .superRefine((d, ctx) => {
    const isEmail = d.identifier.includes("@");
    if (d.channel === "email" && !isEmail) ctx.addIssue({ code: "custom", path: ["identifier"], message: "Email codes need your email address" });
    if (d.channel !== "email" && isEmail) ctx.addIssue({ code: "custom", path: ["identifier"], message: "SMS and WhatsApp codes need your Kenyan phone number" });
    if (!isEmail && !PHONE_PATTERN.test(d.identifier.replace(/[\s-]/g, ""))) {
      ctx.addIssue({ code: "custom", path: ["identifier"], message: "Enter a Kenyan number, e.g. 0712 345 678" });
    }
  });
type ForgotValues = z.infer<typeof schema>;

export function ForgotForm() {
  const router = useRouter();
  const toast = useToast();
  const mutation = useRequestReset();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<ForgotValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { identifier: "", channel: "sms" },
  });
  const channel = watch("channel");

  const onSubmit = handleSubmit((v) => {
    mutation.mutate(
      { identifier: v.identifier, channel: v.channel },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setError("identifier", { message: "No account matches that number or email. Check it, or create one — it's free." });
            return;
          }
          toast.push({ variant: "sim", title: `Reset code sent — SIMULATED (${r.ref})`, body: r.note });
          router.push(`/auth/verify-otp?to=${encodeURIComponent(v.identifier)}&channel=${v.channel}&reset=1`);
        },
      },
    );
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="wm-card wm-forgot d-flex flex-column gap-4" aria-label="Reset your password">
      {/* S2 identifier */}
      <div>
        <label htmlFor="fp-id" className="form-label fw-semibold">Phone number or email</label>
        <input
          id="fp-id"
          className={`form-control form-control-lg wm-num${errors.identifier ? " is-invalid" : ""}`}
          placeholder="0712 345 678 or you@example.co.ke"
          autoComplete="username"
          inputMode="email"
          {...register("identifier")}
        />
        {errors.identifier ? <div className="invalid-feedback">{errors.identifier.message}</div> : <div className="form-text">The number or email you signed up with.</div>}
      </div>

      {/* S3 channel pick (SIMULATED) */}
      <fieldset className="wm-channels">
        <legend className="form-label fw-semibold mb-2">Send the code by</legend>
        <div className="row row-cols-1 row-cols-sm-3 g-2" role="radiogroup" aria-label="Code channel">
          {CHANNELS.map((c) => (
            <div className="col" key={c.v}>
              <label htmlFor={`fp-ch-${c.v}`} className={`wm-channel-pick${channel === c.v ? " is-on" : ""}`}>
                <input id={`fp-ch-${c.v}`} type="radio" className="visually-hidden" value={c.v} {...register("channel")} />
                <span className="wm-channel-pick__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                <span className="fw-semibold">{c.l}</span>
                <span className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>{c.b}</span>
              </label>
            </div>
          ))}
        </div>
        {errors.channel ? <div className="text-danger mt-1" style={{ fontSize: "var(--fs-sm)" }}>Pick a channel</div> : null}
      </fieldset>

      {/* S4 submit */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
          Phase 1: the code is prefilled as <span className="wm-num fw-semibold">123456</span>. Nothing is sent.
        </p>
        <button type="submit" className="wm-btn wm-btn--primary wm-btn--lg" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Sending code…</>
          ) : (
            <>Send reset code <i className="bi bi-arrow-right" aria-hidden="true" /></>
          )}
        </button>
      </div>
    </form>
  );
}
