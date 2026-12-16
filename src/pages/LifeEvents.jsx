import { CalendarRange, FileText, List, Map as MapIcon, Milestone, Plus, Sprout, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LIFE_CATEGORIES } from "../components/life/categories";
import LifeTimelineList from "../components/life/LifeTimelineList";
import LoadState from "../components/LoadState";
import LifeRoadmapCanvas from "../components/roadmap/LifeRoadmapCanvas";
import StatCard from "../components/StatCard";
import { buttonClass, EmptyState, PageHeader, Tabs } from "../components/ui";
import { useTimeline } from "../hooks/useTimeline";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

export default function LifeEvents() {
  const { timeline, loading, error, reload } = useTimeline();
  const [params, setParams] = useSearchParams();
  const [removingId, setRemovingId] = useState(null);
  const view = params.get("view") === "list" ? "list" : "roadmap";
  const filter = params.get("category") || "all";
  const source = params.get("source") || "all";

  const setParam = (key, value, fallback) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value === fallback) next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true });

  const visible = useMemo(
    () => timeline.filter((item) => (filter === "all" || item.category === filter) && (source === "all" || item.source === source)),
    [timeline, filter, source],
  );
  const counts = useMemo(() => {
    const result = { all: timeline.length };
    for (const item of timeline) result[item.category] = (result[item.category] || 0) + 1;
    return result;
  }, [timeline]);

  async function removeEvent(event) {
    const ok = await confirmAction({ title: "Delete this life event?", message: `"${event.title}" will be removed from your timeline. Linked documents are not deleted.`, confirmLabel: "Delete", tone: "danger" });
    if (!ok) return;
    setRemovingId(event.id);
    try {
      await api.delete(`/life-events/${encodeURIComponent(event.id)}`);
      toast("Life event deleted");
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setRemovingId(null);
    }
  }

  const events = timeline.filter((item) => item.source === "user").length;
  const years = new Set(timeline.map((item) => item.year));
  const span = years.size ? `${Math.min(...years)} – ${Math.max(...years)}` : "—";

  return (
    <div className="space-y-6">
      <PageHeader icon={Milestone} title="Life roadmap" description="Your documents and life moments, arranged as one journey.">
        <Link to="/documents/add" className={buttonClass("outline")}><Upload size={16} /> Upload document</Link>
        <Link to="/life-events/add" className={buttonClass("primary")}><Plus size={16} /> Add life event</Link>
      </PageHeader>

      {loading || error ? (
        <LoadState error={error} onRetry={reload} rows={4} />
      ) : timeline.length === 0 ? (
        <EmptyState
          icon={Sprout}
          image={["graduate", "new-home", "newborn"]}
          title="Your journey starts here"
          description="Add a life event such as a graduation, a new job or a move, or upload a document. Each one becomes a stop on your roadmap."
          action={<Link to="/life-events/add" className={buttonClass("primary")}><Plus size={16} /> Add your first life event</Link>}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard title="Life events" value={events} icon={Milestone} tone="indigo" hint="Moments you added" />
            <StatCard title="Documents" value={timeline.length - events} icon={FileText} tone="blue" hint="Placed by issue date" to="/documents" />
            <StatCard title="Years covered" value={years.size} icon={CalendarRange} tone="emerald" hint={span} to="/life-graph" />
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Tabs value={view} onChange={(value) => setParam("view", value, "roadmap")} tabs={[["roadmap", <span key="r" className="inline-flex items-center gap-1.5"><MapIcon size={15} /> Roadmap</span>], ["list", <span key="l" className="inline-flex items-center gap-1.5"><List size={15} /> List</span>]]} />
            <Tabs value={source} onChange={(value) => setParam("source", value, "all")} tabs={[["all", "Everything"], ["user", "Life events"], ["document", "Documents"]]} />
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by category">
            {[{ id: "all", label: "All" }, ...LIFE_CATEGORIES].map(({ id, label, dot }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setParam("category", id, "all")}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                  filter === id
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
                {label}
                <span className={`text-xs ${filter === id ? "text-indigo-100" : "text-slate-400"}`}>{counts[id] || 0}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState icon={MapIcon} title="Nothing matches these filters" description="Try another category or show everything." action={<button type="button" className={buttonClass("soft")} onClick={() => setParams({ view }, { replace: true })}>Clear filters</button>} />
          ) : view === "roadmap" ? (
            <>
              <LifeRoadmapCanvas milestones={visible} onRemove={removeEvent} removingId={removingId} />
              <p className="text-center text-xs text-slate-500 dark:text-slate-400">Drag or scroll sideways to travel along the road. Select a stop to see its details.</p>
            </>
          ) : (
            <LifeTimelineList milestones={visible} onRemove={removeEvent} removingId={removingId} />
          )}
        </>
      )}
    </div>
  );
}
