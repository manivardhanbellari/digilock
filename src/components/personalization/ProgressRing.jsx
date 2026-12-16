/** Circular progress with the percentage in the middle. */
export default function ProgressRing({ percent = 0, size = 64, stroke = 6, label }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.max(0, Math.min(100, percent));
  const done = value === 100;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label || `${value}% ready`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)}
          className={`transition-all duration-700 ${done ? "stroke-emerald-500" : "stroke-indigo-600 dark:stroke-indigo-400"}`}
        />
      </svg>
      <span className="absolute text-sm font-bold text-slate-900 dark:text-white">{value}%</span>
    </span>
  );
}
