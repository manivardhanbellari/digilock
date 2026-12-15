import { ChevronRight, FolderOpen, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { buildBranches } from "../data/mindmap";
import CategoryIcon from "./documents/CategoryIcon";
import { categoryMeta } from "./documents/categories";
import { Badge, buttonClass, Card, statusTone } from "./ui";

/** Documents grouped by category around a centre node. `selected` is a category name or "". */
export default function DocumentMindmap({ documents, selected, onSelect }) {
  const branches = buildBranches(documents);
  const branch = branches.find((item) => item.category === selected);
  const needsAttention = (doc) => doc.status === "Expired" || doc.status.startsWith("Expires");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="relative aspect-square max-h-[620px] w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgb(148_163_184/0.25)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden="true" />
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {branches.map((item) => (
            <line
              key={item.category}
              x1="50%" y1="50%" x2={`${item.x}%`} y2={`${item.y}%`}
              stroke={categoryMeta(item.category).stroke}
              strokeOpacity={!selected || selected === item.category ? 0.6 : 0.15}
              strokeWidth={selected === item.category ? 3 : 2}
              strokeDasharray={selected === item.category ? undefined : "6 6"}
            />
          ))}
        </svg>
        <button
          type="button"
          onClick={() => onSelect("")}
          className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-indigo-600 text-center text-white shadow-lg shadow-indigo-600/30 ring-8 ring-indigo-100 transition hover:bg-indigo-700 sm:h-24 sm:w-24 dark:ring-indigo-950"
        >
          <FolderOpen size={22} className="mx-auto" aria-hidden="true" />
          <span className="mt-1 text-[11px] font-bold leading-tight sm:text-xs">{documents.length} documents</span>
        </button>
        {branches.map((item) => {
          const active = selected === item.category;
          const alerts = item.documents.filter(needsAttention).length;
          return (
            <button
              key={item.category}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? "" : item.category)}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border bg-white p-2 shadow-sm transition hover:-translate-y-[55%] hover:shadow-md sm:p-3 dark:bg-slate-900 ${
                active ? "border-indigo-400 ring-4 ring-indigo-500/15 dark:border-indigo-500" : "border-slate-200 dark:border-slate-700"
              } ${selected && !active ? "opacity-60" : ""}`}
            >
              <CategoryIcon category={item.category} size="sm" />
              <span className="whitespace-nowrap text-[11px] font-semibold text-slate-800 sm:text-xs dark:text-slate-100">{item.category}</span>
              <span className="text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">{item.documents.length} doc{item.documents.length === 1 ? "" : "s"}</span>
              {alerts > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white" title={`${alerts} need attention`}>{alerts}</span>}
            </button>
          );
        })}
      </div>

      <Card
        title={branch ? branch.category : "All categories"}
        description={branch ? `${branch.documents.length} document${branch.documents.length === 1 ? "" : "s"}` : "Choose a category on the map to focus on it."}
        action={branch && <button type="button" onClick={() => onSelect("")} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Show all</button>}
        className="lg:max-h-[620px] lg:overflow-y-auto"
      >
        {branch ? (
          <ul className="space-y-2">
            {branch.documents.map((doc) => (
              <li key={doc.id}>
                <Link to={`/documents/${doc.id}`} className="group flex items-center gap-3 rounded-xl border border-slate-200/70 p-3 transition hover:border-indigo-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-slate-800/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{doc.title}</p>
                    <Badge tone={statusTone(doc.status)} className="mt-1">{doc.status}</Badge>
                  </div>
                  <ChevronRight size={17} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-2">
            {branches.map((item) => (
              <li key={item.category}>
                <button type="button" onClick={() => onSelect(item.category)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <CategoryIcon category={item.category} size="sm" />
                  <span className="flex-1 font-medium text-slate-900 dark:text-white">{item.category}</span>
                  <Badge>{item.documents.length}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
        {branch && (
          <Link to={`/documents?category=${encodeURIComponent(branch.category)}`} className={`${buttonClass("outline", "sm")} mt-4 w-full`}>Open in documents</Link>
        )}
        {!branch && <Link to="/documents/add" className={`${buttonClass("soft", "sm")} mt-4 w-full`}><Plus size={15} /> Add document</Link>}
      </Card>
    </div>
  );
}
