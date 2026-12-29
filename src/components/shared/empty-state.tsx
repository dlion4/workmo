/* F-09 · Empty states with a next-step CTA — never a dead end. */

import Link from "@/compat/link";

export function EmptyState({
  icon,
  title,
  body,
  href,
  cta,
}: {
  icon: string;
  title: string;
  body: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="wm-empty">
      <i className={`bi ${icon}`} aria-hidden="true" />
      <strong>{title}</strong>
      <p>{body}</p>
      {href && cta ? (
        <Link className="btn btn-sm btn-outline-primary" to={href}>
          {cta} <i className="bi bi-arrow-up-right" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
