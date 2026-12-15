import { Calendar, FileText, Pencil, Tag, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, Button, buttonClass, IconButton } from "../ui";
import { formatLifeDate, importanceLabel, lifeCategory } from "../life/categories";

export default function MilestoneDetailPanel({ milestone, onClose, onRemove, removing }) {
  if (!milestone) return null;
  const category = lifeCategory(milestone.category);
  const Icon = category.icon;
  const isEvent = milestone.source === "user";

  return (
    <aside
      aria-label={`Details for ${milestone.title}`}
      className="no-drag absolute bottom-3 right-3 top-3 z-50 flex w-96 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white/95 shadow-2xl backdrop-blur-xl animate-page-in dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ${category.chip}`}><Icon size={20} /></div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap gap-1.5">
            <Badge tone={isEvent ? "indigo" : "blue"}>{isEvent ? "Life event" : "Document"}</Badge>
            {isEvent && <Badge tone={milestone.importance === "major" ? "amber" : "slate"}>{importanceLabel(milestone.importance)}</Badge>}
          </div>
          <h2 className="text-lg font-bold leading-tight text-slate-950 dark:text-white">{milestone.title}</h2>
        </div>
        <IconButton label="Close details" onClick={onClose}><X size={18} /></IconButton>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400"><Calendar size={13} /> Date</span>
            <span className="font-semibold text-slate-900 dark:text-white">{formatLifeDate(milestone.date)}</span>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400"><Tag size={13} /> Category</span>
            <span className="font-semibold text-slate-900 dark:text-white">{category.label}</span>
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-sm font-semibold text-slate-900 dark:text-white">Description</h3>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">{milestone.description || "No description added."}</p>
        </div>

        {milestone.documents?.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">{isEvent ? "Linked documents" : "Open document"}</h3>
            <div className="space-y-2">
              {milestone.documents.map((doc) => (
                <Link key={doc.id} to={`/documents/${doc.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200/70 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/40">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><FileText size={16} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{doc.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{doc.type}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {isEvent && (
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <Link to={`/life-events/${milestone.id}/edit`} className={buttonClass("outline")}><Pencil size={16} /> Edit</Link>
          <Button tone="danger" loading={removing} onClick={() => onRemove(milestone)}><Trash2 size={16} /> Delete</Button>
        </div>
      )}
    </aside>
  );
}
