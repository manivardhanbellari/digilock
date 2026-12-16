// Animated "done" mark: the circle and tick draw in, then a few dots burst outwards.
// Re-mount it (change its `key`) to play again.

const dots = Array.from({ length: 8 }, (_, index) => index * 45);

/** @param {{ size?: number, label?: string, className?: string }} props */
export default function SuccessCheck({ size = 64, label = "Done", className = "" }) {
  return (
    <span role="img" aria-label={label} className={`relative inline-grid place-items-center ${className}`} style={{ width: size, height: size }}>
      {dots.map((angle, index) => (
        <span
          key={angle}
          aria-hidden="true"
          className={`animate-burst absolute h-1.5 w-1.5 rounded-full ${index % 2 ? "bg-emerald-400" : "bg-indigo-400"}`}
          style={{ "--a": `${angle}deg`, "--r": `${size * 0.75}px` }}
        />
      ))}
      <span className="animate-pop-in absolute inset-0 rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/20" aria-hidden="true" />
      <svg viewBox="0 0 52 52" width={size} height={size} className="relative text-emerald-600 dark:text-emerald-400" aria-hidden="true">
        <circle cx="26" cy="26" r="23" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="145" strokeDashoffset="145" className="animate-draw" />
        <path d="M16 27 l7 7 l14 -15" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="36" strokeDashoffset="36" className="animate-draw" style={{ animationDelay: "0.35s" }} />
      </svg>
    </span>
  );
}
