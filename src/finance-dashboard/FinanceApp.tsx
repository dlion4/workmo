"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { FinanceShell } from "@/finance-dashboard/components/FinanceShell";
import { ToastProvider } from "@/finance-dashboard/components/ToastProvider";
import { FinanceWithdrawalsPage } from "@/finance-dashboard/pages/FinanceWithdrawalsPage";
import { FinancePayPage } from "@/finance-dashboard/pages/FinancePayPage";
import { FinanceStatementsPage } from "@/finance-dashboard/pages/FinanceStatementsPage";
import { FinanceSosFundPage } from "@/finance-dashboard/pages/FinanceSosFundPage";
import { FinanceLinkedPage } from "@/finance-dashboard/pages/FinanceLinkedPage";
import { FinanceCommunicationsPage } from "@/finance-dashboard/pages/FinanceCommunicationsPage";
import { FinanceNotificationsPage } from "@/finance-dashboard/pages/FinanceNotificationsPage";
import { FinanceSettingsPage } from "@/finance-dashboard/pages/FinanceSettingsPage";
import { FinanceSupportPage } from "@/finance-dashboard/pages/FinanceSupportPage";
import { ModulePreviewPage } from "@/finance-dashboard/pages/ModulePreviewPage";
import previewStyles from "@/finance-dashboard/styles/pages/fin-withdrawals.css-text";
import "@/finance-dashboard/styles/shared.css";

const pages = {
  withdrawals: FinanceWithdrawalsPage, pay: FinancePayPage, statements: FinanceStatementsPage,
  "sos-fund": FinanceSosFundPage, linked: FinanceLinkedPage, communications: FinanceCommunicationsPage,
  notifications: FinanceNotificationsPage, settings: FinanceSettingsPage, support: FinanceSupportPage,
};
const previews: Record<string, { title: string; code: string; description: string }> = {
  "": { title: "Finance center", code: "F-1", description: "A full view of wallet balances, loans, repayment and financial activity." },
  transactions: { title: "Transactions", code: "F-2", description: "Search and review ledger-backed deposits, repayments, transfers and payouts." },
  repayment: { title: "Repayment", code: "F-3", description: "Review instalments, repayment models and the next amount due." },
  account: { title: "Virtual account", code: "F-4", description: "View Equity Virtual Account details, incoming salary credits and linked account activity." },
  advances: { title: "Advances", code: "F-5", description: "Review eligible salary advances, terms and payout channels." },
  wallet: { title: "Wallet", code: "F-6", description: "Manage your WORKMO wallet, balance and savings goals." },
  deposits: { title: "Deposits", code: "F-7", description: "Track M-Pesa, bank and salary deposits into your WORKMO wallet." },
};

export default function FinanceApp() {
  const path = usePathname().replace(/^\/finance\/?/, "").replace(/\/$/, "");
  const Page = (pages as Partial<Record<string, (typeof pages)[keyof typeof pages]>>)[path];
  const preview = previews[path];
  useEffect(() => {
    const scope = document.querySelector<HTMLElement>(".wm-finance-scope");
    if (scope) scope.dataset.bsTheme = localStorage.getItem("wm-theme") === "dark" ? "dark" : "light";
    document.querySelector(".wm-finance-scope .wm-app-shell")?.classList.toggle("wm-density-compact", localStorage.getItem("wm-density") === "compact");
  }, []);
  useEffect(() => {
    if (Page) return;
    const style = document.createElement("style");
    style.textContent = previewStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, [Page]);
  return <div className="wm-finance-scope" data-bs-theme="light"><ToastProvider><FinanceShell>
    {Page ? <Page /> : <ModulePreviewPage {...(preview ?? { title: "Page not found", code: "Finance", description: "This finance page is not available in this preview." })} />}
  </FinanceShell></ToastProvider></div>;
}
