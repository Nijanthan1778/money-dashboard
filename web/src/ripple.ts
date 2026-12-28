import type { PointerEvent } from "react";

/** A soft circle spreads from the exact spot the user pressed on a button. */
export function showRipple(event: PointerEvent) {
  const button = (event.target as Element).closest<HTMLElement>(".button, .pill, .switch a");
  if (!button || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top } = button.getBoundingClientRect();
  button.style.setProperty("--press-x", `${event.clientX - left}px`);
  button.style.setProperty("--press-y", `${event.clientY - top}px`);
  button.animate(
    [
      { transform: "translate(-50%, -50%) scale(0)", opacity: 0.22 },
      { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
    ],
    { duration: 600, easing: "cubic-bezier(0.2, 0, 0, 1)", pseudoElement: "::after" },
  );
}
