export default function ProgressBar({ value, total, className = "", label }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <div
      className={`h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
      role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={label || `${value} of ${total} ready`}
    >
      <div className={`h-full rounded-full transition-all duration-500 ${percent === 100 ? "bg-emerald-500" : "bg-indigo-600 dark:bg-indigo-400"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
