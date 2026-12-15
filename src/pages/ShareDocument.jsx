import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import DocumentNotFound from "../components/DocumentNotFound";
import FieldPicker from "../components/FieldPicker";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, CopyLink, DurationOptions, Field, formatTime, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useDocument } from "../hooks/useDocuments";
import { api } from "../services/api";

export default function ShareDocument() {
  const { id } = useParams();
  const { document, loading, error } = useDocument(id);
  if (loading || error) return <LoadState error={error} />;
  if (!document) return <DocumentNotFound />;
  return <ShareForm key={id} document={document} />;
}

function ShareForm({ document }) {
  const { busy, error, run } = useAction();
  const [choice, setChoice] = useState({ fields: [], includeFile: false });
  const [share, setShare] = useState(null);
  const submit = (event) => {
    const { recipient, purpose, minutes } = formData(event);
    run(async () => setShare((await api.post("/shares", { documentId: document.id, ...choice, recipient, purpose, minutes: Number(minutes) })).share));
  };

  if (share) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader title="Secure link ready" description={`For ${share.recipient}. Works until ${formatTime(share.expiresAt)}.`} />
        <Card>
          <CopyLink link={share.link} />
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">Anyone with this link can open it, so send it only to {share.recipient}. They are asked for their name, and every view appears in your Access History.</p>
          <Link to="/history" className={`${buttonClass("soft")} mt-4`}>View or cancel shares</Link>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <PageHeader title="Share only what is needed" description={`Choose what to share from ${document.title}. Everything else stays hidden on the server.`} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="What to share"><FieldPicker document={document} value={choice} onChange={setChoice} /></Card>
        <Card title="Who and why">
          <div className="space-y-4">
            <Field label="Recipient" name="recipient" required maxLength={120} placeholder="City Scholarship Board" />
            <Field label="Purpose" name="purpose" required maxLength={300} placeholder="Eligibility check" />
            <Field label="Access duration" name="minutes" as="select" defaultValue={1440}><DurationOptions /></Field>
            <h3 className="pt-2 font-bold">They will see</h3>
            {Object.entries(document.fields).map(([name, value]) => {
              const shown = choice.fields.includes(name);
              const Icon = shown ? Eye : EyeOff;
              return <p key={name} className={`flex items-center justify-between gap-3 rounded-2xl p-3 ${shown ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}><span className="break-all"><b>{name}</b>: {shown ? value : "Hidden"}</span><Icon size={18} className="shrink-0" /></p>;
            })}
            <Notice>{error}</Notice>
            <Button type="submit" disabled={busy || (!choice.fields.length && !choice.includeFile)} className="w-full">{busy ? "Creating..." : "Create secure link"}</Button>
          </div>
        </Card>
      </div>
    </form>
  );
}
