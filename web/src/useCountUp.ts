import { useReducedMotion } from "@mantine/hooks";
import { useEffect, useRef, useState } from "react";

const COUNT_MS = 900;

/** Counts from the old number to the new one, and always ends on exactly the new one. */
export function useCountUp(target: number): number {
  const isReduced = useReducedMotion(undefined, { getInitialValueInEffect: false });
  const [shown, setShown] = useState(isReduced ? target : 0);
  const current = useRef(shown);

  useEffect(() => {
    const from = current.current;
    const start = performance.now();
    let frame = 0;

    function show(value: number) {
      current.current = value;
      setShown(value);
    }

    function step(now: number) {
      const part = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      const eased = 1 - (1 - part) ** 3; // fast at first, slow at the end
      show(part === 1 ? target : Math.round(from + (target - from) * eased));
      if (part < 1) frame = requestAnimationFrame(step);
    }

    if (isReduced) show(target);
    else frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, isReduced]);

  return shown;
}
