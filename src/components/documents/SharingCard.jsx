import { Copy, Link2, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAction } from "../../hooks/useAction";
import { useDocumentShares } from "../../hooks/useDocuments";
import { confirmAction, toast } from "../../lib/dialogs";
import { shareService } from "../../services/documents";
import LoadState from "../LoadState";
import { buttonClass, Card, formatTime, IconButton } from "../ui";

/** Active share links for one document, with copy and stop buttons. */
export default function SharingCard({ document, showNew = true }) {
  const { shares, loading, error, reload } = useDocumentShares(document.id);
  const { busy, run } = useAction();
  const active = shares.filter((share) => share.status === "Active");
  const copy = (link) => navigator.clipboard.writeText(link).then(() => toast("Link copied"), () => toast("Couldn't copy the link", "error"));

  async function revoke(share) {
    const agreed = await confirmAction({ title: "Stop this link?", message: `${share.recipient} will no longer be able to open it.`, confirmLabel: "Stop sharing", tone: "danger" });
    if (!agreed) return;
    if (await run(() => shareService.revoke(share.id))) {
      toast("Link stopped");
      reload();
    } else toast("Couldn't stop the link. Please try again.", "error");
  }

  return (
    <Card title="Shared links" description={`${active.length} active · ${shares.length - active.length} ended`} action={showNew && <Link to={`/share/${document.id}`} className={buttonClass("soft", "sm")}><Plus size={15} /> New</Link>}>
      {loading || error ? (
        <LoadState error={error} onRetry={reload} rows={1} />
      ) : active.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No active links. Share only the fields someone needs, for a limited time.</p>
      ) : (
        <ul className="space-y-2">
          {active.map((share) => (
            <li key={share.id} className="flex items-center gap-3 rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
              <Link2 size={17} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{share.recipient}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">Until {formatTime(share.expiresAt)} · {share.fields.length} field{share.fields.length === 1 ? "" : "s"}{share.includeFile ? " + file" : ""}</p>
              </div>
              <IconButton label="Copy link" onClick={() => copy(share.link)}><Copy size={16} /></IconButton>
              <IconButton label={`Stop link for ${share.recipient}`} tone="danger" disabled={busy} onClick={() => revoke(share)}><Trash2 size={16} /></IconButton>
            </li>
          ))}
        </ul>
      )}
      <Link to="/history" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">See who opened your links</Link>
    </Card>
  );
}
