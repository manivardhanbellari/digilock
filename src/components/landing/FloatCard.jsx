import { useRef } from "react";

/**
 * Container that tracks the pointer and exposes it as --px / --py (-1..1) for FloatCards inside.
 * Touch screens and reduced-motion users simply get static cards.
 */
export function Parallax({ className = "", children }) {
  const ref = useRef(null);
  const frame = useRef(0);
  const move = (event) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { left, top, width, height } = ref.current.getBoundingClientRect();
    const x = ((event.clientX - left) / width) * 2 - 1;
    const y = ((event.clientY - top) / height) * 2 - 1;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      ref.current?.style.setProperty("--px", x.toFixed(3));
      ref.current?.style.setProperty("--py", y.toFixed(3));
    });
  };
  const leave = () => {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={className}>
      {children}
    </div>
  );
}

/**
 * Small glassy card that floats gently and shifts with the pointer inside a Parallax.
 * @param {{ depth?: number, delay?: number, className?: string, cardClassName?: string, children: React.ReactNode }} props
 */
export function FloatCard({ depth = 1, delay = 0, className = "", cardClassName = "", children }) {
  const shift = depth * 14;
  return (
    <div
      aria-hidden="true"
      className={`absolute z-10 transition-transform duration-500 ease-out motion-reduce:transition-none ${className}`}
      style={{ transform: `translate3d(calc(var(--px, 0) * ${shift}px), calc(var(--py, 0) * ${shift}px), 0)` }}
    >
      <div className={`glass animate-float-soft rounded-2xl p-3 text-slate-900 dark:text-white ${cardClassName}`} style={{ animationDelay: `${delay}s` }}>
        {children}
      </div>
    </div>
  );
}
