"use client";

/* Real, network-free page actions — each fires exactly ONE toast:
   • copy-to-clipboard (Clipboard API with execCommand fallback)
   • local text downloads (Blob + object URL, generated in the browser) */

import { useCallback } from "react";
import { useToast } from "@/components/providers";

function legacyCopy(text: string): boolean {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export function useCopyToClipboard() {
  const toast = useToast();
  return useCallback(
    async (text: string, what: string) => {
      let ok = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        } else {
          ok = legacyCopy(text);
        }
      } catch {
        ok = legacyCopy(text);
      }
      if (ok) {
        toast.push({ variant: "ok", title: `${what} copied`, body: text.length > 120 ? `${text.slice(0, 120)}…` : text });
      } else {
        toast.push({
          variant: "warn",
          title: "Couldn't copy automatically",
          body: "Your browser blocked clipboard access — select the text and copy it manually.",
        });
      }
    },
    [toast],
  );
}

export function useDownloadText() {
  const toast = useToast();
  return useCallback(
    (filename: string, content: string, what: string) => {
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.push({
        variant: "ok",
        title: `${what} downloaded`,
        body: `${filename} · ${Math.max(1, Math.round(blob.size / 1024))} KB, generated in your browser — no network request.`,
      });
    },
    [toast],
  );
}
