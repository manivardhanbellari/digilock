import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FieldPicker from "../components/FieldPicker";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, CopyLink, durationLabel, DurationOptions, Empty, Field, formatTime, Modal, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useDocuments } from "../hooks/useDocuments";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";

export default function ConsentRequests() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "sent" ? "sent" : "received";
  const { data, loading, error: loadError, reload } = useLoad("/requests");
  const { busy, error, run } = useAction();
  const [approving, setApproving] = useState(null);
  if (loading || loadError) return <LoadState error={loadError} />;

  const act = (call) => run(async () => {
    await call();
    reload();
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Data Requests" description="Decide who sees your details, and request documents from others.">
        <Link to="/requests/new" className={buttonClass()}><Plus size={18} /> Request Document</Link>
      </PageHeader>
      <div className="flex gap-2">
        {["received", "sent"].map((name) => <Button key={name} tone={tab === name ? "primary" : "soft"} aria-pressed={tab === name} onClick={() => setParams({ tab: name })}>{name === "received" ? "Received" : "Sent"} ({data[name].length})</Button>)}
      </div>
      <Notice>{error}</Notice>
      {data[tab].length === 0 && <Empty>No {tab} requests</Empty>}
      <div className="grid gap-6 lg:grid-cols-2">
        {data[tab].map((request) => (
          <Card key={request.id} title={`${request.document} (${request.status})`}>
            <div className="space-y-2 break-words text-sm">
              {tab === "received"
                ? <p><b>From:</b> {request.organization}, sent by {request.requester ? `${request.requester.name} (${request.requester.email})` : "a deleted account"}</p>
                : <p><b>To:</b> {request.email}</p>}
              <p><b>Purpose:</b> {request.purpose}</p>
              <p><b>Fields:</b> {request.fields}</p>
              <p><b>Duration:</b> {durationLabel(request.minutes)}. <b>Sent:</b> {formatTime(request.createdAt)}</p>
            </div>
            {request.status === "Pending" && (
              <div className="mt-4 flex flex-wrap gap-2">
                {tab === "received" ? (
                  <><Button onClick={() => setApproving(request)}>Choose what to share</Button><Button tone="danger" disabled={busy} onClick={() => act(() => api.post(`/requests/${request.id}/reject`))}>Reject</Button></>
                ) : <Button tone="danger" disabled={busy} onClick={() => act(() => api.delete(`/requests/${request.id}`))}>Cancel request</Button>}
              </div>
            )}
            {request.share && <div className="mt-4">{request.share.link ? <CopyLink link={request.share.link} /> : <Notice tone="info">Access has ended</Notice>}</div>}
          </Card>
        ))}
      </div>
      {approving && <ApproveModal request={approving} onClose={() => setApproving(null)} onDone={() => { setApproving(null); reload(); }} />}
    </div>
  );
}

function ApproveModal({ request, onClose, onDone }) {
  const { documents, loading, error: loadError } = useDocuments();
  const { busy, error, run } = useAction();
  const [id, setId] = useState("");
  const [choice, setChoice] = useState({ fields: [], includeFile: false });
  const [minutes, setMinutes] = useState(request.minutes);
  const document = documents.find((item) => item.id === id);
  const approve = (event) => {
    event.preventDefault();
    run(async () => {
      await api.post(`/requests/${request.id}/approve`, { documentId: id, ...choice, minutes });
      onDone();
    });
  };
  return (
    <Modal title={`Share with ${request.organization}`} onClose={onClose}>
      {loading || loadError ? <LoadState error={loadError} /> : (
        <form onSubmit={approve} className="space-y-4">
          <p className="text-sm">They asked for <b>{request.fields}</b> from <b>{request.document}</b>. You can share less.</p>
          <Field label="Your document" as="select" required value={id} onChange={(e) => { setId(e.target.value); setChoice({ fields: [], includeFile: false }); }}>
            <option value="">Choose...</option>
            {documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}
          </Field>
          {document && <FieldPicker document={document} value={choice} onChange={setChoice} />}
          <Field label="Duration" as="select" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}><DurationOptions /></Field>
          <Notice>{error}</Notice>
          <Button type="submit" disabled={busy || !document || (!choice.fields.length && !choice.includeFile)}>Approve and share</Button>
        </form>
      )}
    </Modal>
  );
}
