import { ArrowsClockwiseIcon } from "@phosphor-icons/react";
import { useState } from "react";

type Props = { isBusy: boolean; onReload: () => void };

/**
 * The words stay the same, so the button never changes its size. The icon always makes a full
 * turn, because an answer can be here in a few milliseconds and would look like a flicker.
 */
export function ReloadButton({ isBusy, onReload }: Props) {
  const [isSpinning, setIsSpinning] = useState(false);
  return (
    <button
      className="button"
      disabled={isBusy}
      onClick={() => {
        setIsSpinning(true);
        onReload();
      }}
    >
      <ArrowsClockwiseIcon
        size={16}
        className={isSpinning ? "spin" : undefined}
        onAnimationIteration={() => !isBusy && setIsSpinning(false)} // after each full turn
        aria-hidden
      />
      Reload
    </button>
  );
}
