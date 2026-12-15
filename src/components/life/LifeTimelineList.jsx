import { FileText, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, IconButton } from "../ui";
import { formatLifeDate, importanceLabel, lifeCategory } from "./categories";

// Looks like the ghost IconButton next to it
const iconLinkClass = "grid place-items-center rounded-full text-slate-400 outline-none transition hover:bg-slate-100 hover:text-indigo-600 focus-visible:ring-4 focus-visible:ring-slate-400/40 dark:hover:bg-slate-800 dark:hover:text-indigo-300";

// Vertical timeline grouped by year, newest first
export default function LifeTimelineList({ milestones, onRemove, removingId }) {
  const years = [];
  for (const item of [...milestones].reverse()) {
    const last = years.at(-1);
    if (last?.year === item.year) last.items.push(item);
    else years.push({ year: item.year, items: [item] });
  }

  return (
    <div className="space-y-8">
      {years.map(({ year, items }) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <div className="mb-3 flex items-center gap-3">
            <h2 id={`year-${year}`} className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">{year}</h2>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{items.length} item{items.length === 1 ? "" : "s"}</span>
          </div>
          <ol className="relative space-y-3 border-l-2 border-slate-200 pl-6 sm:ml-5 dark:border-slate-800">
            {items.map((item) => {
              const category = lifeCategory(item.category);
              const Icon = category.icon;
              const isEvent = item.source === "user";
              return (
                <li key={`${item.source}-${item.id}`} className="relative">
                  <span className={`absolute -left-[2.44rem] top-4 grid h-7 w-7 place-items-center rounded-full ring-4 ring-slate-50 dark:ring-slate-950 ${category.chip}`}>
                    <Icon size={14} />
                  </span>
                  <article className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">{formatLifeDate(item.date)}</span>
                          <Badge tone={category.badge}>{category.label}</Badge>
                          {isEvent ? (
                            item.importance !== "small" && <Badge tone={item.importance === "major" ? "amber" : "slate"} icon={item.importance === "major" ? Sparkles : undefined}>{importanceLabel(item.importance)}</Badge>
                          ) : (
                            <Badge tone="blue" icon={FileText}>Document</Badge>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-semibold text-slate-950 dark:text-white">
                          {isEvent ? item.title : <Link to={`/documents/${item.id}`} className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-300">{item.title}</Link>}
                        </h3>
                        {item.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-400">{item.description}</p>}
                        {isEvent && item.documents.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {item.documents.map((doc) => (
                              <Link key={doc.id} to={`/documents/${doc.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200">
                                <FileText size={12} /> {doc.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                      {isEvent && (
                        <div className="flex shrink-0 items-center gap-1">
                          <Link to={`/life-events/${item.id}/edit`} aria-label={`Edit ${item.title}`} title={`Edit ${item.title}`} className={`h-9 w-9 shrink-0 ${iconLinkClass}`}>
                            <Pencil size={16} />
                          </Link>
                          <IconButton label={`Delete ${item.title}`} tone="ghost" disabled={removingId === item.id} onClick={() => onRemove(item)} className="text-slate-400 hover:text-red-600 dark:hover:text-red-400">
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
