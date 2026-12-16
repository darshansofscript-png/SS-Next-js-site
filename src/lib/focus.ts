/* Keyboard focus helpers shared by the modal and the mobile drawer. */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** Visible, focusable descendants of `root`, in DOM order. */
export function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest('[inert]') && el.getClientRects().length > 0,
  );
}

/** Call from a Tab keydown: wraps focus from the last element to the first (and back with
    Shift+Tab) so it cannot leave `roots`. Several roots act as one ring, in the order given. */
export function trapFocus(e: KeyboardEvent, ...roots: (HTMLElement | null | undefined)[]) {
  const items = roots.flatMap((r) => (r ? focusables(r) : []));
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement as HTMLElement | null;
  const inside = !!active && items.includes(active);
  if (e.shiftKey && (active === first || !inside)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !inside)) {
    e.preventDefault();
    first.focus();
  }
}

/** Focus `target` as soon as it becomes focusable (elements that fade in are not focusable
    while still visibility:hidden). Returns a cancel function. */
export function focusWhenReady(getTarget: () => HTMLElement | null | undefined, maxFrames = 30) {
  let raf = 0;
  let tries = 0;
  const run = () => {
    const t = getTarget();
    if (!t) return;
    t.focus();
    if (document.activeElement !== t && tries++ < maxFrames) raf = requestAnimationFrame(run);
  };
  run();
  return () => cancelAnimationFrame(raf);
}
