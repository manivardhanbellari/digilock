import { Badge } from "../ui";
import { formatLifeDate, lifeCategory } from "../life/categories";
import { MID } from "./geometry";

// Shown above low milestones and below high ones, so it stays on the canvas
export default function MilestoneTooltip({ milestone, x, y }) {
  const above = y >= MID + 20;
  const category = lifeCategory(milestone.category);
  const count = milestone.documents?.length || 0;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-40 w-64 rounded-2xl border border-slate-200/70 bg-white/95 p-4 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
      style={{ left: x, top: above ? y - 136 : y + 60, transform: `translate(-50%, ${above ? "-100%" : "0"})` }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">{formatLifeDate(milestone.date)}</span>
        <Badge tone={milestone.source === "document" ? "blue" : "indigo"}>{milestone.source === "document" ? "Document" : "Life event"}</Badge>
      </div>
      <p className="font-semibold leading-snug text-slate-900 dark:text-white">{milestone.title}</p>
      {milestone.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{milestone.description}</p>}
      <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>{category.label}</span>
        <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        <span>{count ? `${count} document${count === 1 ? "" : "s"}` : "No documents"}</span>
      </div>
    </div>
  );
}
