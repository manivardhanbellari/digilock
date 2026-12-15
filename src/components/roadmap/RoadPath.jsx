import { useMemo } from "react";
import { roadPath } from "./geometry";

// Repeatable pseudo-random number from 0 to 1, so sparkles don't move on re-render
function noise(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export default function RoadPath({ width, height }) {
  const d = roadPath(width);
  const sparkles = useMemo(
    () =>
      Array.from({ length: Math.ceil(width / 90) }, (_, i) => ({
        x: noise(i * 4) * width,
        y: noise(i * 4 + 1) * height,
        r: noise(i * 4 + 2) * 2 + 1,
        opacity: noise(i * 4 + 3) * 0.4 + 0.15,
      })),
    [width, height],
  );

  return (
    <svg width={width} height={height} className="pointer-events-none absolute left-0 top-0" aria-hidden="true">
      <defs>
        <filter id="roadGlow">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <linearGradient id="roadGradientLight" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c7d2fe" />
          <stop offset="35%" stopColor="#a7f3d0" />
          <stop offset="70%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#fbcfe8" />
        </linearGradient>
        <linearGradient id="roadGradientDark" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="35%" stopColor="#047857" />
          <stop offset="70%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#be185d" />
        </linearGradient>
      </defs>

      {sparkles.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="currentColor" opacity={s.opacity} className="text-indigo-300 dark:text-indigo-400" />
      ))}

      <path d={d} fill="none" stroke="url(#roadGradientLight)" strokeWidth="64" strokeLinecap="round" className="opacity-60 dark:hidden" filter="url(#roadGlow)" />
      <path d={d} fill="none" stroke="url(#roadGradientDark)" strokeWidth="64" strokeLinecap="round" className="hidden opacity-50 dark:block" filter="url(#roadGlow)" />
      <path d={d} fill="none" stroke="#ffffff" strokeWidth="40" strokeLinecap="round" className="dark:hidden" />
      <path d={d} fill="none" stroke="#0f172a" strokeWidth="40" strokeLinecap="round" className="hidden dark:block" />
      <path d={d} fill="none" stroke="url(#roadGradientLight)" strokeWidth="4" strokeLinecap="round" strokeDasharray="16 22" className="dark:hidden" />
      <path d={d} fill="none" stroke="url(#roadGradientDark)" strokeWidth="4" strokeLinecap="round" strokeDasharray="16 22" className="hidden dark:block" />
    </svg>
  );
}
