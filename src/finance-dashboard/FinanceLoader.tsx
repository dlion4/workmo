"use client";

import FinanceApp from "./FinanceApp";

// Render the finance workspace with the route instead of deferring the whole
// dashboard to a client-only dynamic import. This keeps its content visible in
// the preview's initial response while still hydrating the original controls.
export default function FinanceLoader() {
  return <FinanceApp />;
}
