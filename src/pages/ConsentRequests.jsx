import { Check, Clock, FilePlus2, Inbox, Send, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FieldPicker from "../components/FieldPicker";
import LoadState from "../components/LoadState";
import { Detail, Person, VerifyEmailNotice } from "../components/people/PeopleUi";
import { Badge, Button, buttonClass, Card, CopyLink, DURATIONS, durationLabel, DurationOptions, EmptyState, Field, formatTime, Modal, Notice, PageHeader, Tabs } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useDocuments } from "../hooks/useDocuments";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

const statusTones = { Pending: "amber", Approved: "green", Rejected: "red", Cancelled: "slate" };
const shareTones = { Active: "green", Expired: "slate", Revoked: "red" };
const pendingFirst = (list) => [...list].sort((a, b) => (b.status === "Pending") - (a.status === "Pending"));

export default function ConsentRequests() {
  const verified = Boolean(useAuth().user?.emailVerified);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "sent" ? "sent" : "received";
  const { data, error: loadError, reload } = useLoad("/requests");
  const { busy, error, run } = useAction();
  const [approving, setApproving] = useState(null);

  const reject = async (request) => {
    const ok = await confirmAction({ title: "Reject this request?", message: `${request.organization} won't see anything. They can send a new request later.`, confirmLabel: "Reject", tone: "danger" });
    if (ok && (await run(() => api.post(`/requests/${request.id}/reject`)))) {
      toast("Request rejected");
      reload();
    }
  };
  const cancel = async (request) => {
    const ok = await confirmAction({ title: "Cancel this request?", message: `${request.email} will no longer be asked for your ${request.document}.`, confirmLabel: "Cancel request", tone: "danger" });
    if (ok && (await run(() => api.delete(`/requests/${request.id}`)))) {
      toast("Request cancelled");
      reload();
    }
  };

  const pending = data ? data.received.filter((request) => request.status === "Pending").length : 0;
  const list = data ? pendingFirst(data[tab]) : [];

  return (
    <div className="space-y-6">
      <PageHeader icon={ShieldCheck} title="Data requests" description="Decide who sees your details, and ask others for theirs. Nothing is shared until you approve.">
        <Link to="/requests/new" className={buttonClass()}><FilePlus2 size={18} /> Request a document</Link>
      </PageHeader>

      <VerifyEmailNotice feature="data requests" />

      {loadError || !data ? <LoadState error={loadError} onRetry={reload} /> : (
        <>
          <Tabs
            value={tab}
            onChange={(value) => setParams({ tab: value }, { replace: true })}
            tabs={[["received", pending ? `Received · ${pending} waiting` : "Received", data.received.length], ["sent", "Sent", data.sent.length]]}
          />
          <Notice>{error}</Notice>

          {list.length === 0 ? (
            tab === "received" ? (
              <EmptyState icon={Inbox} title="No requests for you" description={verified ? "When someone asks to see one of your documents, it appears here for you to approve or reject." : "Requests sent to your email address appear here once it is verified."} />
            ) : (
              <EmptyState icon={Send} title="You haven't requested anything" description="Ask someone for specific details from one of their documents. They choose what to share, and for how long." action={<Link to="/requests/new" className={buttonClass()}><FilePlus2 size={18} /> Request a document</Link>} />
            )
          ) : (
            <ul className="grid gap-4 xl:grid-cols-2">
              {list.map((request) => (
                <li key={request.id}>
                  <Card className="h-full">
                    <div className="flex items-start justify-between gap-3">
                      {tab === "received" ? (
                        <Person name={request.organization} detail={request.requester ? `Sent by ${request.requester.name} · ${request.requester.email}` : "Sent by a deleted account"} />
                      ) : (
                        <Person name={request.email} detail={`As ${request.organization}`} />
                      )}
                      <Badge tone={statusTones[request.status]}>{request.status}</Badge>
                    </div>

                    <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                      <Detail label="Document">{request.document}</Detail>
                      <Detail label="Details asked for">{request.fields}</Detail>
                      <Detail label="Purpose">{request.purpose}</Detail>
                      <Detail label="Access for">{durationLabel(request.minutes)}</Detail>
                    </dl>

                    <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Clock size={13} aria-hidden="true" /> {formatTime(request.createdAt)}</p>

                    {tab === "sent" && request.share && (
                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Shared with you</p>
                          <Badge tone={shareTones[request.share.status]}>{request.share.status === "Active" ? `Until ${formatTime(request.share.expiresAt)}` : request.share.status === "Revoked" ? "Access cancelled" : "Expired"}</Badge>
                        </div>
                        {request.share.link && (
                          <>
                            <CopyLink link={request.share.link} />
                            <a href={request.share.link} target="_blank" rel="noreferrer" className={buttonClass("soft", "sm")}>Open shared details</a>
                          </>
                        )}
                      </div>
                    )}

                    {request.status === "Pending" && (
                      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                        {tab === "received" ? (
                          <>
                            <Button disabled={busy || !verified} onClick={() => setApproving(request)}><Check size={16} /> Review and approve</Button>
                            <Button tone="danger" disabled={busy || !verified} onClick={() => reject(request)}><X size={16} /> Reject</Button>
                          </>
                        ) : (
                          <Button tone="danger" disabled={busy} onClick={() => cancel(request)}><X size={16} /> Cancel request</Button>
                        )}
                      </div>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {approving && (
        <ApproveModal
          request={approving}
          onClose={() => setApproving(null)}
          onDone={() => {
            toast(`Shared with ${approving.organization}`);
            setApproving(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function ApproveModal({ request, onClose, onDone }) {
  const { documents, loading, error: loadError, reload } = useDocuments();
  const { busy, error, run } = useAction();
  const [id, setId] = useState("");
  const [choice, setChoice] = useState({ fields: [], includeFile: false });
  const [minutes, setMinutes] = useState(request.minutes);
  const document = documents.find((item) => item.id === id);
  const customDuration = !DURATIONS.some(([value]) => value === request.minutes);

  const approve = (event) => {
    event.preventDefault();
    run(async () => {
      await api.post(`/requests/${request.id}/approve`, { documentId: id, ...choice, minutes });
      onDone();
    });
  };

  return (
    <Modal title={`Share with ${request.organization}`} description="Pick the document and tick only what they need. You can share less than they asked for." onClose={onClose} size="lg">
      {loading || loadError ? <LoadState error={loadError} onRetry={reload} rows={2} /> : documents.length === 0 ? (
        <EmptyState icon={FilePlus2} title="No documents yet" description="Add the document to your vault first, then come back to approve this request." action={<Link to="/documents/add" className={buttonClass()}>Add a document</Link>} />
      ) : (
        <form onSubmit={approve} className="space-y-5">
          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
            They asked for <b>{request.fields}</b> from your <b>{request.document}</b>.
            <span className="mt-1 block text-slate-500 dark:text-slate-400">Purpose: {request.purpose}</span>
          </div>
          <Field label="Your document" as="select" required value={id} onChange={(e) => { setId(e.target.value); setChoice({ fields: [], includeFile: false }); }}>
            <option value="">Choose a document...</option>
            {documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title} · {doc.category}</option>)}
          </Field>
          {document && <FieldPicker document={document} value={choice} onChange={setChoice} />}
          <Field label="Access for" as="select" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} hint="The link stops working after this. You can cancel it earlier from Access history.">
            {customDuration && <option value={request.minutes}>{durationLabel(request.minutes)} (requested)</option>}
            <DurationOptions />
          </Field>
          <Notice>{error}</Notice>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button tone="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={busy} disabled={!document || (!choice.fields.length && !choice.includeFile)}><Check size={16} /> Approve and share</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
