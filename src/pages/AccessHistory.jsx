import { useState } from "react";
import LoadState from "../components/LoadState";
import { Button, Card, CopyLink, Empty, Field, formatTime, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";

const statusTone = { Active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100", Expired: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200", Revoked: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100" };

export default function AccessHistory() {
  const shares = useLoad("/shares");
  const history = useLoad("/shares/history");
  const { busy, error, run } = useAction();
  const [status, setStatus] = useState("Active");
  const [title, setTitle] = useState("All");

  if (shares.loading || history.loading || shares.error || history.error) return <LoadState error={shares.error || history.error} />;

  const visibleShares = shares.data.shares.filter((share) => status === "All" || share.status === status);
  const entries = history.data.history;
  const titles = [...new Set(entries.map((entry) => entry.documentTitle))];
  const cancel = (id) => run(async () => {
    await api.delete(`/shares/${id}`);
    shares.reload();
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Access History" description="See who opened your documents, and cancel access at any time." />
      <Notice>{error}</Notice>
      <Card title="Shared links">
        <Field label="Show" as="select" value={status} onChange={(e) => setStatus(e.target.value)} className="mb-4 max-w-xs">{["Active", "Expired", "Revoked", "All"].map((item) => <option key={item}>{item}</option>)}</Field>
        {visibleShares.length === 0 ? <Empty>No {status === "All" ? "" : status.toLowerCase()} shares</Empty> : (
          <ul className="space-y-4">
            {visibleShares.map((share) => (
              <li key={share.id} className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{share.documentTitle} to {share.recipient}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{share.purpose}. {[...share.fields, share.includeFile && "Whole file"].filter(Boolean).join(", ")}. Until {formatTime(share.expiresAt)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusTone[share.status]}`}>{share.status === "Revoked" ? "Cancelled" : share.status}</span>
                </div>
                {share.link && <><CopyLink link={share.link} /><Button tone="danger" disabled={busy} onClick={() => cancel(share.id)}>Cancel access</Button></>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Who opened what">
        {entries.length === 0 ? <Empty>Nobody has opened your documents yet</Empty> : (
          <>
            <Field label="Document" as="select" value={title} onChange={(e) => setTitle(e.target.value)} className="mb-4 max-w-xs">{["All", ...titles].map((item) => <option key={item}>{item}</option>)}</Field>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {entries.filter((entry) => title === "All" || entry.documentTitle === title).map((entry) => (
                <li key={entry.id} className="py-3">
                  <p><b>{entry.viewer}</b>: {entry.action.toLowerCase()} of <b>{entry.documentTitle}</b></p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{formatTime(entry.at)}. {entry.recipient && `Shared with ${entry.recipient}. `}{entry.purpose}. IP {entry.ip}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">People who open a link type their own name, so treat it as a claim rather than proof.</p>
          </>
        )}
      </Card>
    </div>
  );
}
