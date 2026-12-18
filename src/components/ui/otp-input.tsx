"use client";

/* OTPInput — the §10 shared component: n split digit boxes, auto-advance,
   backspace-to-previous, full-code paste, keyboard digits only. Fully
   controlled (value + onChange) so A-7, A-8 and wallet confirms reuse it. */

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

interface OTPInputProps {
  id: string;
  length?: number;
  value: string;
  onChange: (v: string) => void;
  /** hide digits (used for the wallet PIN) */
  masked?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  label: string;
}

export function OTPInput({ id, length = 6, value, onChange, masked = false, invalid = false, disabled = false, autoFocus = true, label }: OTPInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const set = (v: string) => onChange(v.replace(/\D/g, "").slice(0, length));

  const focusAt = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[i]) set(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) {
        set(value.slice(0, i - 1) + value.slice(i));
        focusAt(i - 1);
      }
      return;
    }
    if (e.key === "ArrowLeft") { e.preventDefault(); focusAt(i - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); focusAt(i + 1); }
    if (e.key.length === 1 && /\d/.test(e.key)) {
      // let the native value update land, then re-render from state
      e.preventDefault();
      set(value.slice(0, i) + e.key + value.slice(i + 1));
      if (i < length - 1) focusAt(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    set(text);
    focusAt(Math.min(length - 1, text.length));
  };

  return (
    <div className={`wm-otp${invalid ? " is-invalid" : ""}`} role="group" aria-label={label} data-invalid={invalid || undefined}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          id={i === 0 ? id : `${id}-${i + 1}`}
          type={masked ? "password" : "text"}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={masked ? "off" : "one-time-code"}
          maxLength={1}
          className="wm-otp__box"
          value={d}
          aria-label={`${label} digit ${i + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(-1);
            set(value.slice(0, i) + v + value.slice(i + 1));
            if (v && i < length - 1) focusAt(i + 1);
          }}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
