import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/finance-dashboard/styles/pages/fin-salary.css";
import { FinanceSalaryPage } from "@/finance-dashboard/pages/FinanceSalaryPage";

export const Route = createFileRoute("/finance/salary")({
  head: () => ({
    meta: [
      { title: "Salary & remittances — WORKMO Finance" },
      {
        name: "description",
        content: "Payslips, remittances home, family beneficiaries and loan instalment alignment — the loop that drives your loan.",
      },
    ],
  }),
  component: FinanceSalaryRoute,
});

function FinanceSalaryRoute() {
  return (
    <FinanceFrame>
      <FinanceSalaryPage />
    </FinanceFrame>
  );
}
