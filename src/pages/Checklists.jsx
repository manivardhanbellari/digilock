import { AlertTriangle, CheckCircle2, CircleDashed } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Button, Card, Notice, PageHeader } from "../components/ui";
import { checkItems, checklists } from "../data/checklists";
import { useDocuments } from "../hooks/useDocuments";

const icons = { Ready: [CheckCircle2, "text-emerald-600"], Expired: [AlertTriangle, "text-amber-600"], Missing: [CircleDashed, "text-slate-400"] };

export default function Checklists() {
  const [params, setParams] = useSearchParams();
  const { documents, loading, error } = useDocuments();
  if (loading || error) return <LoadState error={error} />;
  const current = checklists.find((list) => list.id === params.get("goal")) || checklists[0];
  const items = checkItems(current.items, documents);
  const ready = items.filter((item) => item.state === "Ready").length;

  return (
    <div className="space-y-6">
      <PageHeader title="Document checklists" description="Pick a goal to see what you have and what is missing." />
      <div className="flex flex-wrap gap-2">{checklists.map((list) => <Button key={list.id} tone={list === current ? "primary" : "soft"} aria-pressed={list === current} onClick={() => setParams({ goal: list.id })}>{list.title}</Button>)}</div>
      <Card title={`${current.title}: ${ready} of ${items.length} ready`}>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map(({ label, document, state }) => {
            const [Icon, color] = icons[state];
            return (
              <li key={label} className="flex items-center justify-between gap-3 py-4">
                <span className="flex items-center gap-3"><Icon className={color} size={22} /><span><b>{label}</b><span className="block text-sm text-slate-500 dark:text-slate-400">{state}{document && `: ${document.title}`}</span></span></span>
                <Link className="font-semibold text-indigo-600 dark:text-indigo-300" to={document ? `/documents/${document.id}` : "/documents/add"}>{document ? "Open" : "Add"}</Link>
              </li>
            );
          })}
        </ul>
      </Card>
      <Notice tone="info">These are typical lists, matched by document title. Check the official website for the exact requirements before you apply.</Notice>
    </div>
  );
}
