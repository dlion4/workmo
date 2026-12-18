"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { FinanceShell } from "@/finance-dashboard/components/FinanceShell";
import { ToastProvider } from "@/finance-dashboard/components/ToastProvider";
import { ToastProvider as ImportedToastProvider } from "@/job-dashboard/components/ui/toast";
import "@/finance-dashboard/styles/shared.css";
import "@/job-dashboard/styles/shared.css";

export function FinanceFrame({ children }: { children: ReactNode }) {
  useEffect(() => {
    const scope = document.querySelector<HTMLElement>(".wm-finance-scope");
    if (scope) scope.dataset.bsTheme = localStorage.getItem("wm-theme") === "dark" ? "dark" : "light";
  }, []);
  return <Suspense fallback={null}><div className="wm-finance-scope" data-bs-theme="light"><ToastProvider><FinanceShell>
    <div className="wm-imported-dashboard"><ImportedToastProvider>{children}</ImportedToastProvider></div>
  </FinanceShell></ToastProvider></div></Suspense>;
}
