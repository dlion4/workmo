/* Only the topmost dialog reacts to Escape. Dialogs are appended to <body> in
   open order, so the last [role="dialog"] in the document is the topmost. */

export function isTopmostDialog(el: HTMLElement | null): boolean {
  if (!el || typeof document === "undefined") return true;
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'));
  if (!dialogs.length) return true;
  return dialogs[dialogs.length - 1] === el || el.contains(dialogs[dialogs.length - 1]);
}
