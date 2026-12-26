import { Link } from "@tanstack/react-router";

export function NotFound() {
  return (
    <div className="wm-page" style={{ padding: "6rem 1rem", textAlign: "center" }}>
      <div style={{ fontSize: "4rem", fontWeight: 800, color: "var(--brand, #1565D8)" }}>404</div>
      <h1 style={{ fontSize: "1.5rem", margin: "0.5rem 0" }}>Page not found</h1>
      <p style={{ color: "var(--text-muted, #666)", marginBottom: "1.5rem" }}>
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="wm-btn wm-btn--primary">
        Back to home
      </Link>
    </div>
  );
}
