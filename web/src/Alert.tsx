import { IconCircleCheckFilled } from "@tabler/icons-react";
import { useEffect, type CSSProperties } from "react";

const SHOW_MS = 3000;

type Props = { text: string; onClose: () => void };

/** A message at the bottom of the page. Its line shows how long it stays. */
export function Alert({ text, onClose }: Props) {
  useEffect(() => {
    const timer = setTimeout(onClose, SHOW_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="alert" style={{ "--show": `${SHOW_MS}ms` } as CSSProperties}>
      <IconCircleCheckFilled size={20} aria-hidden />
      <span>{text}</span>
    </div>
  );
}
