"use client";
import dynamic from "next/dynamic";
const FinanceApp = dynamic(() => import("./FinanceApp"), { ssr: false });
export default function FinanceLoader() { return <FinanceApp />; }
