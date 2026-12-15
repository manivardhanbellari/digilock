import { Ban, Eye, FileText, History, Link2, RefreshCw, Search, Share2, Users } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Avatar } from "../components/people/PeopleUi";
import StatCard from "../components/StatCard";
import { Badge, Button, Card, CopyLink, EmptyState, formatTime, inputClass, Notice, PageHeader, Tabs } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

const shareTones = { Active: "green", Expired: "slate", Revoked: "red" };
const shareLabels = { Active: "Active", Expired: "Expired", Revoked: "Cancelled" };

// "Mozilla/5.0 (Windows NT 10.0...) Chrome/120" -> "Chrome on Windows"
function describeDevice(agent = "") {
  const browser = ["Edg", "OPR", "Firefox", "Chrome", "Safari"].find((name) => agent.includes(`${name}/`));
  const system = [["Android", "Android"], ["iPhone", "iPhone"], ["iPad", "iPad"], ["Windows", "Windows"], ["Mac OS", "macOS"], ["Linux", "Linux"]].find(([key]) => agent.includes(key));
  const names = { Edg: "Edge", OPR: "Opera" };
  if (!browser && !system) return agent ? agent.split(" ")[0] : "Unknown device";
  return [browser && (names[browser] || browser), system && system[1]].filter(Boolean).join(" on ");
}

export default function AccessHistory() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "log" ? "log" : "links";
  const shares = useLoad("/shares");
  const history = useLoad("/shares/history");
  const reload = () => {
    shares.reload();
    history.reload();
  };

  const loadError = shares.error || history.error;
  const ready = shares.data && history.data;
  const all = shares.data?.shares || [];
  const entries = history.data?.history || [];
  const active = all.filter((share) => share.status === "Active").length;
  const viewers = new Set(entries.map((entry) => entry.viewer)).size;

  return (
    <div className="space-y-6">
      <PageHeader icon={History} title="Access history" description="Every link you've shared, and everyone who opened one. Cancel access at any time.">
        <Button tone="outline" onClick={reload} disabled={!ready && !loadError}><RefreshCw size={16} /> Refresh</Button>
      </PageHeader>

      {loadError ? <LoadState error={loadError} onRetry={reload} /> : !ready ? <LoadState /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard title="Active links" value={active} hint={`${all.length} shared in total`} icon={Link2} tone="indigo" />
            <StatCard title="Times opened" value={entries.length} hint="Details or file viewed" icon={Eye} tone="blue" />
            <StatCard title="People" value={viewers} hint="Names given when opening" icon={Users} tone="emerald" />
          </div>
          <Tabs value={tab} onChange={(value) => setParams({ tab: value }, { replace: true })} tabs={[["links", "Shared links", all.length], ["log", "Who opened what", entries.length]]} />
          {tab === "links" ? <SharedLinks shares={all} onChange={shares.reload} /> : <AccessLog entries={entries} />}
        </>
      )}
    </div>
  );
}

function SharedLinks({ shares, onChange }) {
  const [status, setStatus] = useState("Active");
  const { busy, error, run } = useAction();
  const visible = shares.filter((share) => status === "All" || share.status === status);
  const count = (name) => shares.filter((share) => share.status === name).length;

  const revoke = async (share) => {
    const ok = await confirmAction({ title: "Cancel this link?", message: `${share.recipient} will no longer be able to open "${share.documentTitle}". This can't be undone, but you can share again.`, confirmLabel: "Cancel access", tone: "danger" });
    if (ok && (await run(() => api.delete(`/shares/${share.id}`)))) {
      toast("Access cancelled");
      onChange();
    }
  };

  return (
    <Card padded={false}>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800">
        <Tabs value={status} onChange={setStatus} tabs={[["Active", "Active", count("Active")], ["Expired", "Expired", count("Expired")], ["Revoked", "Cancelled", count("Revoked")], ["All", "All", shares.length]]} />
        <Link to="/documents" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Share a document</Link>
      </div>
      <Notice className="m-4">{error}</Notice>
      {visible.length === 0 ? (
        <EmptyState className="m-4 sm:m-6" icon={Share2} title={status === "Active" ? "No active links" : "Nothing here"} description="Open a document and choose Share to create a time-limited link with only the details you pick." />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((share) => (
            <li key={share.id} className="space-y-3 p-4 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><FileText size={18} /></span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      <Link to={`/documents/${share.documentId}`} className="hover:underline">{share.documentTitle}</Link>
                      <span className="font-normal text-slate-500 dark:text-slate-400"> shared with </span>{share.recipient}
                    </p>
                    <p className="mt-0.5 break-words text-sm text-slate-500 dark:text-slate-400">{share.purpose}</p>
                  </div>
                </div>
                <Badge tone={shareTones[share.status]}>{shareLabels[share.status]}</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {share.fields.map((field) => <Badge key={field} tone="indigo">{field}</Badge>)}
                {share.includeFile && <Badge tone="amber">Whole file</Badge>}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Created {formatTime(share.createdAt)} · {share.status === "Active" ? "Ends" : "Ended"} {formatTime(share.expiresAt)}
              </p>
              {share.link && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="min-w-0 flex-1"><CopyLink link={share.link} /></div>
                  <Button tone="danger" disabled={busy} onClick={() => revoke(share)}><Ban size={16} /> Cancel access</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function AccessLog({ entries }) {
  const [title, setTitle] = useState("All");
  const [query, setQuery] = useState("");
  const titles = [...new Set(entries.map((entry) => entry.documentTitle))];
  const needle = query.trim().toLowerCase();
  const visible = entries.filter((entry) =>
    (title === "All" || entry.documentTitle === title) &&
    (!needle || [entry.viewer, entry.recipient, entry.purpose, entry.ip].some((value) => value?.toLowerCase().includes(needle))));

  if (entries.length === 0) {
    return <EmptyState icon={Eye} title="Nobody has opened your documents yet" description="When someone opens a link you shared, or family opens your documents, it is recorded here." />;
  }
  return (
    <Card padded={false}>
      <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 sm:px-6 dark:border-slate-800">
        <label className="relative block">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, recipient or IP" className={`${inputClass} pl-9`} />
        </label>
        <label className="block">
          <span className="sr-only">Document</span>
          <select value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass}>
            <option value="All">All documents</option>
            {titles.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {visible.length === 0 ? <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">No matches</p> : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((entry) => (
            <li key={entry.id} className="flex gap-3 p-4 sm:px-6">
              <Avatar name={entry.viewer} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">{entry.viewer}</p>
                  <Badge tone={entry.action === "Opened file" ? "amber" : "blue"}>{entry.action}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  <b className="font-semibold">{entry.documentTitle}</b>
                  {entry.recipient && <> · shared with {entry.recipient}</>}
                  {entry.purpose && <> · {entry.purpose}</>}
                </p>
                {entry.fields?.length > 0 && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Details: {entry.fields.join(", ")}</p>}
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatTime(entry.at)} · {describeDevice(entry.userAgent)} · IP {entry.ip}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-6 dark:border-slate-800 dark:text-slate-400">
        People who open a link type their own name, so treat it as a claim rather than proof. The IP address and device are recorded by the server.
      </p>
    </Card>
  );
}
