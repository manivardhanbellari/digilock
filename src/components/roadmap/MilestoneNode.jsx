import { FileText, Sparkles } from "lucide-react";
import { lifeCategory } from "../life/categories";

const POLE = 56;

export default function MilestoneNode({ milestone, x, y, selected, onSelect, onHover }) {
  const { icon: Icon, chip, dot } = lifeCategory(milestone.category);
  const isMajor = milestone.importance === "major";
  const isDocument = milestone.source === "document";

  return (
    <button
      type="button"
      className="no-drag group absolute flex flex-col items-center justify-end rounded-2xl outline-none"
      style={{ left: x, top: y, transform: "translate(-50%, -100%)", height: POLE + 64, zIndex: selected ? 30 : 10 }}
      onClick={() => onSelect(milestone)}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      aria-label={`${milestone.title}, ${milestone.year}`}
      aria-pressed={selected}
    >
      <div className="relative flex flex-col items-center animate-float transition-transform duration-300 group-hover:-translate-y-1.5" style={{ animationDelay: `${(x % 7) * 0.3}s` }}>
        {isMajor && <div className={`absolute top-0 h-14 w-14 rounded-full opacity-40 blur-md ${dot}`} />}
        <div
          className={`relative z-10 grid h-14 w-14 place-items-center ring-2 shadow-md transition duration-300 group-hover:scale-110 group-hover:shadow-lg group-focus-visible:ring-4 group-focus-visible:ring-indigo-500 ${chip} ${isDocument ? "rounded-2xl" : "rounded-full"} ${selected ? "scale-110 ring-4 ring-indigo-500 dark:ring-indigo-400" : ""}`}
        >
          <Icon size={24} />
          {isMajor && <Sparkles className="absolute -right-1 -top-1 h-4 w-4 text-amber-500 animate-slow-spin" />}
          {isDocument && (
            <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white text-slate-600 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
              <FileText size={11} />
            </span>
          )}
        </div>
        <div className={`w-0.5 opacity-70 ${dot}`} style={{ height: POLE }} />
      </div>
      <div className={`absolute bottom-0 z-0 h-3.5 w-3.5 translate-y-1/2 rounded-full border-2 border-white shadow-sm transition-transform group-hover:scale-125 dark:border-slate-900 ${dot}`} />
      <div className="absolute top-full w-40 pt-3 text-center text-xs font-semibold text-slate-700 dark:text-slate-300">
        <span className="rounded-full bg-white/80 px-2 py-0.5 font-bold text-slate-900 shadow-sm dark:bg-slate-900/80 dark:text-white">{milestone.year}</span>
        <span className="mt-1 block truncate">{milestone.title}</span>
      </div>
    </button>
  );
}
