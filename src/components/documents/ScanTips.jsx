import { Crop, Layers, Sun } from "lucide-react";
import Photo from "../landing/Photo";

const TIPS = [
  [Sun, "Good light", "Daylight works best. Avoid flash glare."],
  [Layers, "Lay it flat", "Put it on a plain, darker surface."],
  [Crop, "All four corners", "Keep the whole page inside the frame."],
];

/** Photo plus three quick tips for a clear scan. A panel on wide screens, a compact banner on phones. */
export default function ScanTips() {
  return (
    <aside aria-label="Tips for a clear scan">
      {/* Phones: compact banner */}
      <div className="flex items-center gap-3 rounded-2xl bg-indigo-50/70 p-3 ring-1 ring-indigo-100 md:hidden dark:bg-indigo-500/10 dark:ring-indigo-400/20">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
          <Photo name="scan-phone" alt="" sizes="64px" />
        </div>
        <ul className="min-w-0 space-y-0.5 text-xs text-slate-700 dark:text-slate-300">
          {TIPS.map(([Icon, title]) => (
            <li key={title} className="flex items-center gap-1.5"><Icon size={13} className="shrink-0 text-indigo-600 dark:text-indigo-300" /> {title}</li>
          ))}
        </ul>
      </div>

      {/* Tablets and up: photo panel */}
      <div className="hidden h-full overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200/70 md:flex md:flex-col dark:bg-slate-950/40 dark:ring-white/10">
        <div className="relative h-32 shrink-0">
          <Photo name="scan-phone" alt="Hands photographing a printed page with a phone" sizes="240px" position="50% 40%" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
          <p className="absolute bottom-2 left-3 text-xs font-semibold uppercase tracking-wider text-white">For a sharp scan</p>
        </div>
        <ul className="flex flex-1 flex-col justify-center gap-2.5 p-3.5">
          {TIPS.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-2.5">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"><Icon size={14} /></span>
              <span className="text-xs leading-snug text-slate-500 dark:text-slate-400"><b className="block text-sm text-slate-900 dark:text-white">{title}</b>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
