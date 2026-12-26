"use client";

/* A-3 Onboarding wizard — page-level (no modal). Nine steps (eight + review),
   horizontal stepper on md+ and a vertical list on phones, per-step Zod
   validation, a completeness ring, draft autosave to this browser, and
   "Save and continue later" that is always safe to press. */

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@/compat/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/components/providers";
import { useCompleteOnboarding } from "@/services/hooks";
import { clearDraft, readDraft, writeDraft } from "@/lib/storage";
import { STEPS } from "@/data/onboarding";
import { fmtDateTime } from "@/data/format";
import { STEP_FIELDS, completeness, onboardDefaults, onboardSchema, type OnboardValues } from "@/components/auth/onboard-schema";
import { StepBody } from "@/components/auth/onboard-steps";

const LAST = STEPS.length - 1;

function CompletenessRing({ pct }: { pct: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <svg className="wm-ob-ring" width="76" height="76" viewBox="0 0 76 76" role="img" aria-label={`Profile ${pct}% complete`}>
      <circle cx="38" cy="38" r={r} className="wm-ob-ring__track" />
      <circle
        cx="38" cy="38" r={r} className="wm-ob-ring__bar"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 38 38)"
      />
      <text x="38" y="43" textAnchor="middle" className="wm-ob-ring__num">{pct}%</text>
    </svg>
  );
}

export function OnboardWizard() {
  const router = useRouter();
  const toast = useToast();
  const complete = useCompleteOnboarding();
  const form = useForm<OnboardValues>({
    resolver: zodResolver(onboardSchema),
    defaultValues: onboardDefaults,
    mode: "onTouched",
  });

  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // restore the draft (if any) once on the client
  useEffect(() => {
    const d = readDraft();
    if (d) {
      const s = Math.min(Math.max(d.step, 0), LAST);
      form.reset({ ...onboardDefaults, ...(d.values as Partial<OnboardValues>) });
      setStep(s);
      setMaxStep(s);
      setSavedAt(d.savedAt);
    }
    setReady(true);
  }, [form]);

  const persist = useCallback(() => {
    const at = new Date().toISOString();
    writeDraft({ step, values: form.getValues() as unknown as Record<string, unknown>, savedAt: at });
    setSavedAt(at);
  }, [form, step]);

  // autosave: debounced on every edit, and immediately when the step changes
  useEffect(() => {
    if (!ready) return;
    let t: number | undefined;
    const sub = form.watch(() => {
      window.clearTimeout(t);
      t = window.setTimeout(persist, 400);
    });
    return () => {
      sub.unsubscribe();
      window.clearTimeout(t);
    };
  }, [ready, form, persist]);

  useEffect(() => {
    if (ready) persist();
  }, [step, ready, persist]);

  const values = form.watch();
  const pct = completeness(values);
  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const goTo = (to: number) => {
    setStep(to);
    setMaxStep((m) => Math.max(m, to));
    window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
  };

  const next = async () => {
    const ok = await form.trigger(STEP_FIELDS[step]);
    if (!ok) {
      toast.push({ variant: "warn", title: `Step ${step + 1}: a few details need fixing`, body: "The highlighted fields explain what is missing." });
      return;
    }
    goTo(step + 1);
  };

  const back = () => goTo(Math.max(0, step - 1));

  const saveLater = () => {
    persist();
    toast.push({ variant: "ok", title: "Progress saved on this device", body: "Come back any time — the wizard resumes at this step. Nothing was sent." });
    router.push("/");
  };

  const finish = form.handleSubmit(
    (v) =>
      complete.mutate(
        { completeness: 100, name: v.legalName },
        {
          onSuccess: (r) => {
            clearDraft();
            toast.push({ variant: "sim", title: `Profile saved — SIMULATED (${r.ref})`, body: r.note });
            router.push("/auth/choose-dashboard");
          },
        },
      ),
    (errs) => {
      const keys = Object.keys(errs);
      const idx = STEP_FIELDS.findIndex((fields) => fields.some((f) => keys.includes(String(f).split(".")[0])));
      if (idx >= 0) goTo(idx);
      toast.push({ variant: "warn", title: "Some steps need attention", body: `We opened step ${idx + 1} so you can fix it.` });
    },
  );

  if (!ready) {
    return <div className="wm-skeleton" style={{ height: 520 }} aria-busy="true" aria-label="Loading your profile" />;
  }

  const current = STEPS[step];

  return (
    <div className="wm-ob">
      {/* progress + stepper */}
      <section className="wm-card wm-ob-head" aria-label="Your progress">
        <div className="d-flex align-items-center gap-3">
          <CompletenessRing pct={pct} />
          <div className="flex-grow-1 min-w-0">
            <div className="wm-label">Profile completeness</div>
            <div className="fw-bold">Step {step + 1} of {STEPS.length} · {current.title}</div>
            <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
              {savedAt ? <>Saved on this device · <span className="wm-num">{fmtDateTime(savedAt)}</span></> : "Saves as you type"}
            </div>
          </div>
        </div>
        <ol className="wm-ob-stepper" aria-label="Onboarding steps">
          {STEPS.map((s, i) => (
            <li key={s.num}>
              <button
                type="button"
                className={`wm-ob-stepper__btn${i === step ? " is-current" : i < step ? " is-done" : ""}`}
                disabled={i > maxStep}
                aria-current={i === step ? "step" : undefined}
                onClick={() => goTo(i)}
              >
                <span className="wm-ob-stepper__dot" aria-hidden="true">
                  {i < step ? <i className="bi bi-check-lg" /> : s.num}
                </span>
                <span className="wm-ob-stepper__label">{s.short}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* step body */}
      <form method="post" className="wm-card wm-ob-body" noValidate onSubmit={(e) => e.preventDefault()} aria-labelledby="ob-step-title">
        <div className="d-flex align-items-center gap-2 mb-1">
          <i className={`bi ${current.icon} wm-ob-body__icon`} aria-hidden="true" />
          <h2 id="ob-step-title" className="h4 mb-0">{current.title}</h2>
        </div>
        <p className="text-secondary mb-4" style={{ fontSize: "var(--fs-sm)" }}>{current.hint}</p>
        <StepBody step={step} form={form} onEdit={goTo} />
      </form>

      {/* footer actions */}
      <div className="wm-ob-foot">
        <div className="d-flex flex-wrap gap-2">
          {step > 0 ? (
            <button type="button" className="wm-btn wm-btn--outline" onClick={back}>
              <i className="bi bi-arrow-left" aria-hidden="true" /> Back
            </button>
          ) : null}
          <button type="button" className="wm-btn wm-btn--ghost" onClick={saveLater}>
            <i className="bi bi-bookmark" aria-hidden="true" /> Save and continue later
          </button>
        </div>
        {step < LAST ? (
          <button type="button" className="wm-btn wm-btn--primary" onClick={next}>
            Continue <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="wm-btn wm-btn--accent" onClick={finish} disabled={complete.isPending}>
            {complete.isPending ? (
              <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Saving…</>
            ) : (
              <>Finish <i className="bi bi-check2" aria-hidden="true" /></>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
