import { Link, useRouter } from "@tanstack/react-router";

export function DefaultCatchBoundary({ error }: { error: unknown }) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : "An unexpected error occurred.";
  return (
    <div className="wm-page" style={{ padding: "4rem 1rem", textAlign: "center" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Something went wrong</h1>
      <p style={{ color: "var(--text-muted, #666)", marginBottom: "1.5rem" }}>
        {message}
      </p>
      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
        <button type="button" className="wm-btn wm-btn--primary" onClick={() => router.invalidate()}>
          Try again
        </button>
        <Link to="/" className="wm-btn wm-btn--ghost">
          Go home
        </Link>
      </div>
    </div>
  );
}
