import { AlertTriangle, BellPlus, CheckCircle2, CircleDashed, ClipboardCheck, Clock, ExternalLink, Plus } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Badge, buttonClass, Card, Notice, PageHeader } from "../components/ui";
import { checkItems, checklists } from "../data/checklists";
import { useDocuments } from "../hooks/useDocuments";

const states = {
  Ready: { icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400", badge: "green" },
  Expired: { icon: AlertTriangle, color: "text-red-600 dark:text-red-400", badge: "red" },
  Missing: { icon: CircleDashed, color: "text-slate-400 dark:text-slate-500", badge: "slate" },
};

function Progress({ value, total, className = "" }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={`${value} of ${total} ready`}>
      <div className={`h-full rounded-full transition-all duration-500 ${percent === 100 ? "bg-emerald-500" : "bg-indigo-600 dark:bg-indigo-400"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

export default function Checklists() {
  const [params, setParams] = useSearchParams();
  const { documents, loading, error, reload } = useDocuments();
  const results = useMemo(() => checklists.map((list) => ({ ...list, items: checkItems(list.items, documents) })), [documents]);
  const current = results.find((list) => list.id === params.get("goal")) || results[0];
  const readyCount = (list) => list.items.filter((item) => item.state === "Ready").length;

  const header = <PageHeader icon={ClipboardCheck} title="Document checklists" description="Pick a life situation to see which documents you already have and what is still missing." />;
  if (loading || error) return <div className="space-y-6">{header}<LoadState error={error} onRetry={reload} rows={4} /></div>;

  const ready = readyCount(current);
  const missing = current.items.filter((item) => item.state === "Missing").length;
  const expired = current.items.filter((item) => item.state === "Expired").length;

  return (
    <div className="space-y-6">
      {header}
      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <nav aria-label="Life situations" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {results.map((list) => {
            const count = readyCount(list);
            const active = list.id === current.id;
            return (
              <button
                key={list.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setParams({ goal: list.id }, { replace: true })}
                className={`w-56 shrink-0 rounded-2xl border p-4 text-left transition lg:w-full ${
                  active ? "border-indigo-500 bg-indigo-50/70 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/50" : "border-slate-200/70 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{list.title}</span>
                  {count === list.items.length && <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />}
                </span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{count} of {list.items.length} ready</span>
                <Progress value={count} total={list.items.length} className="mt-2" />
              </button>
            );
          })}
        </nav>

        <div className="space-y-4">
          <Card
            title={current.title}
            description={ready === current.items.length ? "You have everything on this list." : `${missing} missing${expired ? `, ${expired} expired` : ""}. Add them so they're ready when you need them.`}
            action={<span className="text-2xl font-bold text-slate-950 dark:text-white">{Math.round((ready / current.items.length) * 100)}%</span>}
          >
            <Progress value={ready} total={current.items.length} className="mb-4" />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {current.items.map(({ label, document, state }) => {
                const { icon: Icon, color, badge } = states[state];
                const expiringSoon = state === "Ready" && document?.status.startsWith("Expire");
                return (
                  <li key={label} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
                    <Icon className={`shrink-0 ${color}`} size={22} />
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="font-semibold text-slate-900 dark:text-white">{label}</p>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">{document ? `Matched: ${document.title}` : "Not in your vault yet"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {expiringSoon ? <Badge tone="amber" icon={Clock}>{document.status}</Badge> : <Badge tone={badge}>{state}</Badge>}
                      {document ? (
                        <>
                          {(state === "Expired" || expiringSoon) && (
                            <Link className={buttonClass("soft", "sm")} to={`/reminders?title=${encodeURIComponent(`Renew ${document.title}`)}`}><BellPlus size={14} /> Remind me</Link>
                          )}
                          <Link className={buttonClass("outline", "sm")} to={`/documents/${document.id}`}><ExternalLink size={14} /> Open</Link>
                        </>
                      ) : (
                        <Link className={buttonClass("primary", "sm")} to="/documents/add"><Plus size={14} /> Add</Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Notice tone="info">These are typical lists, matched to your documents by title. Requirements differ between offices, so check the official website before you apply.</Notice>
        </div>
      </div>
    </div>
  );
}
