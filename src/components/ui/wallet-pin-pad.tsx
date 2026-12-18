"use client";

/* WalletPinPad — the §10 shared component: a 4-digit PIN entry with big buttons
   (for touch / low literacy) plus the split boxes. Masked by default with a
   reveal toggle. Validates: no all-same digits, no 0123/9876-style sequences. */

import { useState } from "react";
import { OTPInput } from "@/components/ui/otp-input";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "reveal", "0", "back"] as const;

export function walletPinError(pin: string): string | null {
  if (pin.length !== 4) return "Enter 4 digits";
  if (/^(\d)\1{3}$/.test(pin)) return "All four digits are the same — pick a less guessable PIN";
  const seq = ["0123", "1234", "2345", "3456", "4567", "5678", "6789", "9876", "8765", "7654", "6543", "5432", "4321", "3210"];
  if (seq.includes(pin)) return "That's a run of digits — pick a less guessable PIN";
  return null;
}

interface WalletPinPadProps {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  label?: string;
}

export function WalletPinPad({ id, value, onChange, invalid = false, disabled = false, label = "Wallet PIN" }: WalletPinPadProps) {
  const [show, setShow] = useState(false);
  const set = (v: string) => onChange(v.replace(/\D/g, "").slice(0, 4));

  const press = (k: (typeof KEYS)[number]) => {
    if (k === "reveal") { setShow((s) => !s); return; }
    if (k === "back") { set(value.slice(0, -1)); return; }
    if (value.length < 4) set(value + k);
  };

  return (
    <div className={`wm-pinpad${invalid ? " is-invalid" : ""}`}>
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <OTPInput id={id} length={4} value={value} onChange={set} masked={!show} invalid={invalid} disabled={disabled} label={label} />
        <button
          type="button"
          className="wm-btn wm-btn--outline wm-btn--sm"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          aria-label={show ? "Hide PIN" : "Show PIN"}
        >
          <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" /> {show ? "Hide" : "Show"}
        </button>
      </div>
      <div className="wm-pinpad__keys" role="group" aria-label={`${label} keypad`}>
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`wm-pinpad__key${k === "reveal" || k === "back" ? " wm-pinpad__key--fn" : ""}`}
            onClick={() => press(k)}
            disabled={disabled}
            aria-label={k === "reveal" ? (show ? "Hide PIN" : "Show PIN") : k === "back" ? "Delete last digit" : `Digit ${k}`}
          >
            {k === "reveal" ? <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" /> : k === "back" ? <i className="bi bi-backspace" aria-hidden="true" /> : k}
          </button>
        ))}
      </div>
    </div>
  );
}
