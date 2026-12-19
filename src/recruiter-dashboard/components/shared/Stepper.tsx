// src/components/shared/Stepper.tsx — Responsive Stepper (horizontal md+, vertical sm)
import React from "react";

export interface StepDefinition {
  number: number;
  label: string;
  shortLabel: string;
  icon: string;
}

export function Stepper({
  steps,
  currentStep,
  completedSteps,
  errorStep,
  onSelectStep,
  allowJumpAll = false,
}: {
  steps: StepDefinition[];
  currentStep: number;
  completedSteps: number[];
  errorStep?: number | null;
  onSelectStep: (step: number) => void;
  allowJumpAll?: boolean;
}) {
  const [mobileExpanded, setMobileExpanded] = React.useState(false);
  const activeDef = steps.find((s) => s.number === currentStep) ?? steps[0];

  const canClick = (num: number) => {
    if (allowJumpAll) return true;
    return num <= currentStep || completedSteps.includes(num) || completedSteps.includes(num - 1);
  };

  return (
    <nav aria-label="Onboarding progress">
      {/* Desktop horizontal stepper (md+) */}
      <div className="wm-stepper-desktop">
        {steps.map((step) => {
          const isActive = step.number === currentStep;
          const isCompleted = completedSteps.includes(step.number) && !isActive;
          const hasError = errorStep === step.number;
          const clickable = canClick(step.number);
          return (
            <button
              key={step.number}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onSelectStep(step.number)}
              className={`wm-step-item ${isActive ? "is-active" : ""} ${
                isCompleted ? "is-completed" : ""
              } ${hasError ? "has-error" : ""}`}
              aria-current={isActive ? "step" : undefined}
            >
              <span className="wm-step-circle">
                {isCompleted ? (
                  <i className="bi bi-check-lg" />
                ) : hasError ? (
                  <i className="bi bi-exclamation-lg" />
                ) : (
                  step.number
                )}
              </span>
              <span className="wm-step-label">{step.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile vertical collapsible stepper (< md) */}
      <div className="wm-stepper-mobile">
        <button
          type="button"
          className="w-100 wm-card-muted px-3 py-2 d-flex align-items-center justify-content-between border-0"
          onClick={() => setMobileExpanded((v) => !v)}
          aria-expanded={mobileExpanded}
        >
          <div className="d-flex align-items-center gap-2">
            <span
              className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white"
              style={{ width: 28, height: 28, background: "var(--brand-primary)", fontSize: "0.78rem" }}
            >
              {activeDef.number}
            </span>
            <div className="text-start">
              <div className="fw-bold small lh-sm">
                Step {activeDef.number} of {steps.length}: {activeDef.label}
              </div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                {completedSteps.length} completed · Tap to view all steps
              </div>
            </div>
          </div>
          <i className={`bi ${mobileExpanded ? "bi-chevron-up" : "bi-chevron-down"} text-secondary`} />
        </button>

        {mobileExpanded && (
          <div className="mt-2 d-flex flex-column gap-1">
            {steps.map((step) => {
              const isActive = step.number === currentStep;
              const isCompleted = completedSteps.includes(step.number);
              const clickable = canClick(step.number);
              return (
                <button
                  key={step.number}
                  type="button"
                  disabled={!clickable}
                  onClick={() => {
                    if (clickable) {
                      onSelectStep(step.number);
                      setMobileExpanded(false);
                    }
                  }}
                  className={`wm-step-v-item ${isActive ? "is-active" : ""}`}
                >
                  <span
                    className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                    style={{
                      width: 26,
                      height: 26,
                      fontSize: "0.75rem",
                      background: isCompleted
                        ? "var(--brand-secondary)"
                        : isActive
                        ? "var(--brand-primary)"
                        : "var(--surface-3)",
                      color: isCompleted || isActive ? "#FFFFFF" : "var(--text-secondary)",
                    }}
                  >
                    {isCompleted ? <i className="bi bi-check-lg" /> : step.number}
                  </span>
                  <span className={`small ${isActive ? "fw-bold text-primary" : "fw-medium"}`}>
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
