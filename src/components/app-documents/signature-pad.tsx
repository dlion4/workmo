"use client";

/* SignaturePad — drawn or typed signature capture for the e-sign studio.
   Canvas uses pointer events; typing works without a pointer device. */

import { useEffect, useRef, useState } from "react";

interface SignaturePadProps {
  value: string;
  onChange: (v: string) => void;
  signerName: string;
  onModeChange?: (mode: "drawn" | "typed") => void;
}

export function SignaturePad({ value, onChange, signerName, onModeChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [mode, setMode] = useState<"drawn" | "typed">("drawn");

  useEffect(() => { onModeChange?.(mode); }, [mode, onModeChange]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== "drawn") return;
    const c = canvasRef.current; if (!c) return;
    c.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = c.getContext("2d"); if (!ctx) return;
    const { x, y } = pos(e);
    ctx.beginPath(); ctx.moveTo(x, y);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || mode !== "drawn") return;
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    const { x, y } = pos(e);
    ctx.lineTo(x, y); ctx.stroke();
    onChange("drawn");
  };

  const end = () => { drawing.current = false; };

  const clear = () => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    onChange("");
  };

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--brand-navy") || "#0A2540";
  }, []);

  return (
    <div className="wm-sigpad">
      <div className="wm-seg mb-2" role="group" aria-label="Signature method">
        <button type="button" className={mode === "drawn" ? "is-active" : undefined} aria-pressed={mode === "drawn"} onClick={() => setMode("drawn")}>
          <i className="bi bi-pen" aria-hidden="true" /> Draw
        </button>
        <button type="button" className={mode === "typed" ? "is-active" : undefined} aria-pressed={mode === "typed"} onClick={() => setMode("typed")}>
          <i className="bi bi-keyboard" aria-hidden="true" /> Type
        </button>
      </div>

      {mode === "drawn" ? (
        <>
          <label htmlFor="sig-canvas" className="visually-hidden">Draw your signature</label>
          <canvas
            id="sig-canvas"
            ref={canvasRef}
            width={620}
            height={170}
            className={`wm-sigpad__canvas${value === "drawn" ? " is-signed" : ""}`}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerLeave={end}
            aria-label="Signature drawing area"
          />
          <div className="d-flex justify-content-between align-items-center mt-1">
            <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
              {value === "drawn" ? "Signature captured — you can sign below." : "Sign inside the box with a finger, stylus or mouse."}
            </span>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={clear}>Clear</button>
          </div>
        </>
      ) : (
        <div>
          <label htmlFor="sig-typed" className="form-label fw-semibold">Type your full legal name</label>
          <input
            id="sig-typed"
            className="form-control wm-sigpad__typed"
            value={value === "drawn" ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={signerName}
            autoComplete="name"
          />
          <div className="text-secondary mt-1" style={{ fontSize: "var(--fs-sm)" }}>
            Typed signatures are recorded with the same hash and timestamp as drawn ones.
          </div>
        </div>
      )}
    </div>
  );
}
