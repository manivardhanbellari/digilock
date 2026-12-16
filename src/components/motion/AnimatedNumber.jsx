import { useEffect, useRef, useState } from "react";
import { useInView } from "./Reveal";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Counts up to `value` once it is on screen, and eases to new values after that.
 * @param {{ value: number, duration?: number, format?: (n: number) => string, className?: string }} props
 */
export default function AnimatedNumber({ value = 0, duration = 900, format = (n) => Math.round(n).toLocaleString(), className = "" }) {
  const [ref, inView] = useInView();
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (!inView) return undefined;
    const start = from.current;
    if (reducedMotion() || start === value) {
      from.current = value;
      const frame = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(frame);
    }
    const began = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - (1 - t) ** 3;
      const current = start + (value - start) * eased;
      from.current = current;
      setShown(current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {format(shown)}
    </span>
  );
}
