"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@/job-dashboard/components/ui/toast";
import "@/job-dashboard/styles/shared.css";

export function ImportedDashboard({ children }: { children: ReactNode }) {
  return <div className="wm-imported-dashboard"><ToastProvider>{children}</ToastProvider></div>;
}
