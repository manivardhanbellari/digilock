import { ScanText } from "lucide-react";

/**
 * "Reading your document" overlay. Wrap a preview (image, PDF thumbnail or a placeholder) with it.
 * While `active`, a light sweeps down the preview and the status line pulses.
 * @param {{ active?: boolean, label?: string, className?: string, children?: React.ReactNode }} props
 */
export default function ScanLine({ active = true, label = "Reading your document…", className = "", children }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`} aria-busy={active || undefined}>
      {children || <DocumentPlaceholder />}
      {active && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-indigo-950/10 dark:bg-slate-950/30" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[10%]" aria-hidden="true">
            <div className="animate-scan h-full w-full">
              <div className="h-full w-full bg-gradient-to-b from-transparent via-sky-400/30 to-sky-400/60" />
              <div className="h-0.5 w-full bg-sky-400 shadow-[0_0_16px_4px_rgb(56_189_248/0.6)]" />
            </div>
          </div>
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 text-sm font-medium text-slate-800 shadow-lg backdrop-blur dark:bg-slate-900/90 dark:text-slate-100" role="status">
            <ScanText size={16} className="animate-pulse text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
            {label}
          </div>
        </>
      )}
    </div>
  );
}

/** A neutral card-shaped stand-in when there is no image to show. */
export function DocumentPlaceholder({ className = "" }) {
  return (
    <div className={`aspect-[3/2] w-full bg-gradient-to-br from-slate-50 to-indigo-50 p-5 dark:from-slate-900 dark:to-indigo-950/60 ${className}`} aria-hidden="true">
      <div className="flex h-full gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="h-full w-1/4 rounded-lg bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-2.5 pt-1">
          <div className="h-3 w-2/3 rounded bg-slate-300 dark:bg-slate-600" />
          <div className="h-2.5 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-2.5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-2.5 w-2/5 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
    </div>
  );
}
