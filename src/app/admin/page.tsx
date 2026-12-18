import type { Metadata } from "next";
import { Suspense } from "react";
import AdminLoader from "@/admin-dashboard/AdminLoader";

export const metadata: Metadata = { title: "Admin Command Center" };
export default function AdminDashboardPage() { return <Suspense fallback={<div className="admin-loading">Loading Admin…</div>}><AdminLoader /></Suspense>; }
