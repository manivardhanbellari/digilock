import { BarChart3, CalendarRange, FileText, Milestone, Plus, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatLifeDate, LIFE_CATEGORIES, lifeCategory } from "../components/life/categories";
import LoadState from "../components/LoadState";
import StatCard from "../components/StatCard";
import { Badge, buttonClass, Card, EmptyState, PageHeader } from "../components/ui";
import { usePreferences } from "../context/PreferencesContext";
import { countByYear } from "../data/timeline";
import { useTimeline } from "../hooks/useTimeline";

// Two series, checked for colour-blind separation on both surfaces
const COLORS = {
  light: { documents: "#4f46e5", events: "#d97706", grid: "#e2e8f0", axis: "#64748b" },
  dark: { documents: "#818cf8", events: "#d97706", grid: "#1e293b", axis: "#94a3b8" },
};

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-white">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-0.5 flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: entry.color }} />
          {entry.name}: <span className="font-semibold text-slate-900 dark:text-white">{entry.value}</span>
        </p>
      ))}
      <p className="mt-1 text-xs text-slate-400">Click to see this year</p>
    </div>
  );
}

export default function LifeGraph() {
  const { timeline, loading, error, reload } = useTimeline();
  const { isDark } = usePreferences();
  const colors = COLORS[isDark ? "dark" : "light"];
  const [filter, setFilter] = useState("all");
  const [year, setYear] = useState(null);

  const years = useMemo(() => countByYear(timeline.filter((item) => filter === "all" || item.category === filter)), [timeline, filter]);
  const selected = years.find((item) => item.year === year) || years.at(-1);
  const busiest = years.reduce((best, item) => (!best || item.count > best.count ? item : best), null);
  const usedCategories = new Set(timeline.map((item) => item.category));

  const header = (
    <PageHeader icon={BarChart3} title="Life graph" description="How your documents and life events spread across the years.">
      <Link to="/life-events" className={buttonClass("outline")}><Milestone size={16} /> Open roadmap</Link>
    </PageHeader>
  );
  if (loading || error) return <div className="space-y-6">{header}<LoadState error={error} onRetry={reload} rows={4} /></div>;
  if (timeline.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState icon={BarChart3} title="Nothing to chart yet" description="Upload documents or add life events, and they will appear here by year." action={<Link to="/life-events/add" className={buttonClass("primary")}><Plus size={16} /> Add a life event</Link>} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Items on your timeline" value={timeline.length} icon={FileText} tone="indigo" hint={`${timeline.filter((item) => item.source === "user").length} life events`} />
        <StatCard title="Years covered" value={years.length} icon={CalendarRange} tone="emerald" hint={years.length ? `${years[0].year} – ${years.at(-1).year}` : "—"} />
        <StatCard title="Busiest year" value={busiest?.year ?? "—"} icon={Trophy} tone="amber" hint={busiest ? `${busiest.count} item${busiest.count === 1 ? "" : "s"}` : "Nothing in this filter"} />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by category">
        {[{ id: "all", label: "All" }, ...LIFE_CATEGORIES.filter(({ id }) => usedCategories.has(id))].map(({ id, label, dot }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => { setFilter(id); setYear(null); }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
              filter === id ? "border-indigo-600 bg-indigo-600 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
            {label}
          </button>
        ))}
      </div>

      {!selected ? (
        <EmptyState icon={BarChart3} title="Nothing in this category" description="Pick another category to see it on the graph." />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_360px]">
          <Card
            title="Items per year"
            description="Select a bar to see what happened that year."
            action={
              <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors.documents }} /> Documents</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors.events }} /> Life events</span>
              </div>
            }
          >
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 480, height: 240 }}>
                <BarChart data={years} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} onClick={(state) => state?.activeLabel != null && setYear(Number(state.activeLabel))} className="cursor-pointer">
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="year" tickLine={false} axisLine={{ stroke: colors.grid }} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? "rgba(148,163,184,0.12)" : "rgba(99,102,241,0.08)" }} />
                  <Bar dataKey="documents" name="Documents" stackId="year" fill={colors.documents} maxBarSize={44} stroke={isDark ? "#0f172a" : "#ffffff"} strokeWidth={2}>
                    {years.map((item) => <Cell key={item.year} fillOpacity={item.year === selected.year ? 1 : 0.55} />)}
                  </Bar>
                  <Bar dataKey="events" name="Life events" stackId="year" fill={colors.events} maxBarSize={44} radius={[4, 4, 0, 0]} stroke={isDark ? "#0f172a" : "#ffffff"} strokeWidth={2}>
                    {years.map((item) => <Cell key={item.year} fillOpacity={item.year === selected.year ? 1 : 0.55} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card
            title={String(selected.year)}
            description={`${selected.documents} document${selected.documents === 1 ? "" : "s"}, ${selected.events} life event${selected.events === 1 ? "" : "s"}`}
            action={
              <select aria-label="Choose a year" value={selected.year} onChange={(event) => setYear(Number(event.target.value))} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
                {years.map((item) => <option key={item.year} value={item.year}>{item.year}</option>)}
              </select>
            }
          >
            <ul className="space-y-2">
              {selected.items.map((item) => {
                const category = lifeCategory(item.category);
                const Icon = category.icon;
                return (
                  <li key={`${item.source}-${item.id}`}>
                    <Link to={item.source === "document" ? `/documents/${item.id}` : "/life-events?view=list"} className="flex items-center gap-3 rounded-xl border border-slate-200/70 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/40">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ${category.chip}`}><Icon size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{item.title}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{formatLifeDate(item.date)}</span>
                      </span>
                      <Badge tone={item.source === "document" ? "blue" : "amber"}>{item.source === "document" ? "Document" : "Event"}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
