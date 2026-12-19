// src/components/shared/SecurityInputs.tsx — OTPInput, WalletPinPad, ESignPad, PhoneInput, BankPicker
import React, { useEffect, useRef, useState } from "react";
import { KENYA_BANKS } from "../../data/mockRecruiter";
import { detectKenyanCarrier, generateSimulatedHash, normalizeKenyanPhone } from "../../data/format";

export function OTPInput({
  value,
  onChange,
  length = 6,
  disabled = false,
}: {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  disabled?: boolean;
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  const updateAt = (idx: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === idx ? "" : d)).join("");
      onChange(next);
      return;
    }
    const chars = digits.slice();
    for (let i = 0; i < clean.length && idx + i < length; i += 1) {
      chars[idx + i] = clean[i];
    }
    onChange(chars.join(""));
    const nextIdx = Math.min(length - 1, idx + clean.length);
    inputsRef.current[nextIdx]?.focus();
  };

  return (
    <div className="wm-otp-row" role="group" aria-label="6-digit OTP verification code">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          className="wm-otp-box"
          value={digit}
          aria-label={`Digit ${idx + 1}`}
          onChange={(e) => updateAt(idx, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digit && idx > 0) {
              inputsRef.current[idx - 1]?.focus();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            updateAt(0, e.clipboardData.getData("text"));
          }}
        />
      ))}
    </div>
  );
}

export function WalletPinPad({
  value,
  onChange,
  onComplete,
  label = "Enter 4-digit PIN",
}: {
  value: string;
  onChange: (val: string) => void;
  onComplete?: (pin: string) => void;
  label?: string;
}) {
  const pushDigit = (d: string) => {
    if (value.length >= 4) return;
    const next = `${value}${d}`;
    onChange(next);
    if (next.length === 4 && onComplete) onComplete(next);
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="text-center">
      <div className="small fw-semibold text-secondary mb-3">{label}</div>
      <div className="wm-pin-dots" aria-label={`${value.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((idx) => (
          <span key={idx} className={`wm-pin-dot ${idx < value.length ? "is-filled" : ""}`} />
        ))}
      </div>
      <div className="wm-pin-grid">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            className="wm-pin-key"
            onClick={() => pushDigit(k)}
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          className="wm-pin-key text-secondary"
          style={{ fontSize: "0.85rem" }}
          onClick={() => onChange("")}
          aria-label="Clear PIN"
        >
          Clear
        </button>
        <button type="button" className="wm-pin-key" onClick={() => pushDigit("0")}>
          0
        </button>
        <button
          type="button"
          className="wm-pin-key"
          onClick={() => onChange(value.slice(0, -1))}
          aria-label="Delete last digit"
        >
          <i className="bi bi-backspace" />
        </button>
      </div>
    </div>
  );
}

export function ESignPad({
  signatureDataUrl,
  signatureHash,
  signerName,
  onSign,
  onClear,
}: {
  signatureDataUrl: string;
  signatureHash: string;
  signerName: string;
  onSign: (dataUrl: string, hash: string, signedAt: string) => void;
  onClear: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(Boolean(signatureDataUrl));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (signatureDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = signatureDataUrl;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setHasStroke(true);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasStroke(false);
    }
  }, [signatureDataUrl]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const handleStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPos(e);
    ctx.strokeStyle = "#0A2540";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const handleEnd = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const signedAt = new Date().toISOString();
    const hash = generateSimulatedHash(`${signerName}-${signedAt}-${dataUrl.length}`);
    onSign(dataUrl, hash, signedAt);
  };

  const applyQuickTypedSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0A2540";
    ctx.font = "italic 600 32px Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.fillText(signerName || "Authorized Recruiter", 24, canvas.height / 2);
    const dataUrl = canvas.toDataURL("image/png");
    const signedAt = new Date().toISOString();
    const hash = generateSimulatedHash(`${signerName}-${signedAt}-typed`);
    setHasStroke(true);
    onSign(dataUrl, hash, signedAt);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={620}
        height={150}
        className="wm-esign-canvas"
        onPointerDown={handleStart}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
      />
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-2">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="wm-btn wm-btn-secondary wm-btn-sm"
            onClick={applyQuickTypedSignature}
          >
            <i className="bi bi-pen" />
            Adopt Typed Signature
          </button>
          <button
            type="button"
            className="wm-btn wm-btn-ghost wm-btn-sm"
            onClick={() => {
              setHasStroke(false);
              onClear();
            }}
            disabled={!hasStroke}
          >
            Clear Pad
          </button>
        </div>
        {signatureHash && (
          <code
            className="px-2 py-1 rounded small"
            style={{ background: "var(--surface-2)", color: "var(--brand-secondary)", fontSize: "0.72rem" }}
          >
            <i className="bi bi-shield-check me-1" />
            {signatureHash}
          </code>
        )}
      </div>
    </div>
  );
}

export function PhoneInput({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  required = false,
  rightSlot,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  rightSlot?: React.ReactNode;
}) {
  const carrier = detectKenyanCarrier(value);
  const norm = normalizeKenyanPhone(value);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-1">
        <label className="wm-form-label mb-0" htmlFor={id}>
          {label} {required && <span className="text-danger">*</span>}
        </label>
        {carrier !== "Unknown" && (
          <span
            className="badge rounded-pill"
            style={{
              background: carrier === "Safaricom" ? "var(--brand-success-soft)" : "var(--brand-info-soft)",
              color: carrier === "Safaricom" ? "var(--brand-success)" : "var(--brand-info)",
              fontSize: "0.68rem",
            }}
          >
            {carrier} · E.164
          </span>
        )}
      </div>
      <div className="d-flex gap-2 align-items-stretch">
        <div className="position-relative flex-grow-1">
          <input
            id={id}
            type="tel"
            className={`wm-input wm-tabular ${error ? "is-invalid" : ""}`}
            placeholder="+254712345678"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => {
              if (/^\+254[17]\d{8}$/.test(norm)) onChange(norm);
            }}
          />
        </div>
        {rightSlot}
      </div>
      {error ? (
        <div className="wm-form-error">
          <i className="bi bi-exclamation-circle" />
          {error}
        </div>
      ) : (
        hint && <div className="wm-form-hint">{hint}</div>
      )}
    </div>
  );
}

export function BankPicker({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: string;
  onChange: (bankId: string) => void;
  error?: string;
}) {
  const selected = KENYA_BANKS.find((b) => b.id === value);
  return (
    <div>
      <label className="wm-form-label" htmlFor={id}>
        Kenyan Settlement Bank (Secondary Rail) <span className="text-danger">*</span>
      </label>
      <select
        id={id}
        className={`wm-select ${error ? "is-invalid" : ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Choose bank…</option>
        {KENYA_BANKS.map((bank) => (
          <option key={bank.id} value={bank.id}>
            {bank.name} — Paybill {bank.paybill}
          </option>
        ))}
      </select>
      {error ? (
        <div className="wm-form-error">
          <i className="bi bi-exclamation-circle" />
          {error}
        </div>
      ) : (
        selected && (
          <div className="wm-form-hint">
            Known M-Pesa Paybill: <strong>{selected.paybill}</strong> · SWIFT: {selected.swift}
          </div>
        )
      )}
    </div>
  );
}
