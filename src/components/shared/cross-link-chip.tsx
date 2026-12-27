/* S-2 · Cross-dashboard link chips — "same loan, one record".
   Jobs shows the placement, Finance shows the money; these chips deep-link
   between the two so either dashboard reaches the other side of the story. */

import Link from "@/compat/link";
import "@/styles/cross-link.css";

export function CrossLinkChip({
  href,
  icon,
  label,
  title,
  solid = false,
}: {
  href: string;
  icon: string;
  label: string;
  title?: string;
  solid?: boolean;
}) {
  return (
    <Link href={href} className={`wm-xchip${solid ? " wm-xchip--solid" : ""}`} title={title}>
      <i className={`bi ${icon}`} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
