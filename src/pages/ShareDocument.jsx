import { ArrowLeft, CheckCircle2, Eye, EyeOff, FileText, History, Lock, Plus, Share2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { canManage } from "../components/documents/categories";
import CategoryIcon from "../components/documents/CategoryIcon";
import SharingCard from "../components/documents/SharingCard";
import DocumentNotFound from "../components/DocumentNotFound";
import LoadState from "../components/LoadState";
import { Badge, Button, buttonClass, Card, CopyLink, DurationOptions, durationLabel, Field, formatTime, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useDocument } from "../hooks/useDocuments";
import { toast } from "../lib/dialogs";
import { maskNumber, shareService } from "../services/documents";

const DEFAULT_MINUTES = 1440;
const PURPOSES = ["KYC verification", "Job application", "Rental agreement", "Scholarship application", "Insurance claim"];

export default function ShareDocument() {
  const { id } = useParams();
  const { document, loading, error, reload } = useDocument(id);
  if (loading || error) return <LoadState error={error} onRetry={reload} rows={4} />;
  if (!document) return <DocumentNotFound />;
  if (!canManage(document.role)) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <PageHeader icon={Share2} title="Share document" />
        <Notice tone="warning">Only the owner, or family members with "manage" access, can share this document.</Notice>
        <Link to={`/documents/${document.id}`} className={buttonClass("outline")}>Back to document</Link>
      </div>
    );
  }
  return <ShareForm key={id} document={document} />;
}

function ShareForm({ document }) {
  const { busy, error, run } = useAction();
  const [choice, setChoice] = useState({ fields: [], includeFile: false });
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [share, setShare] = useState(null);
  const [created, setCreated] = useState(0);
  const names = Object.keys(document.fields);
  const nothingChosen = !choice.fields.length && !choice.includeFile;

  const toggle = (name) =>
    setChoice((current) => ({ ...current, fields: current.fields.includes(name) ? current.fields.filter((field) => field !== name) : [...current.fields, name] }));
  const allChosen = choice.fields.length === names.length;

  const submit = async (event) => {
    const { recipient, purpose } = formData(event);
    const ok = await run(async () => {
      if (nothingChosen) throw new Error("Choose at least one detail or the file to share.");
      const result = await shareService.create({ documentId: document.id, fields: choice.fields, includeFile: choice.includeFile, recipient, purpose, minutes: Number(minutes) });
      setShare(result.share);
    });
    if (ok) {
      toast("Secure link created");
      setCreated((count) => count + 1);
    }
  };

  const startOver = () => {
    setShare(null);
    setChoice({ fields: [], includeFile: false });
  };

  return (
    <div className="space-y-6">
      <Link to={`/documents/${document.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
        <ArrowLeft size={16} /> Back to {document.title}
      </Link>
      <PageHeader icon={Share2} title="Share only what's needed" description="Pick the details to share. Everything else stays hidden, and the link stops working when time runs out." />

      {share ? (
        <Card>
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900"><CheckCircle2 size={22} /></span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-950 dark:text-white">Secure link ready for {share.recipient}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Works until {formatTime(share.expiresAt)}. Purpose: {share.purpose}</p>
            </div>
          </div>
          <div className="mt-5"><CopyLink link={share.link} /></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {share.fields.map((field) => <Badge key={field} tone="green">{field}</Badge>)}
            {share.includeFile && <Badge tone="amber" icon={FileText}>Watermarked file</Badge>}
          </div>
          <Notice tone="info" className="mt-5">Anyone with this link can open it, so send it only to {share.recipient}. They're asked for their name, and every view appears in your Access History.</Notice>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button tone="outline" onClick={startOver}><Plus size={16} /> Share again</Button>
            <Link to="/history" className={buttonClass("ghost")}><History size={16} /> Access history</Link>
          </div>
        </Card>
      ) : (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card
            title="1. What to share"
            description="Only the details you tick are visible through the link."
            action={<button type="button" onClick={() => setChoice((current) => ({ ...current, fields: allChosen ? [] : names }))} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">{allChosen ? "Clear all" : "Select all"}</button>}
          >
            <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <CategoryIcon category={document.category} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{document.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{document.category}</p>
              </div>
            </div>
            <fieldset className="space-y-2">
              <legend className="sr-only">Details to share</legend>
              {names.map((name) => {
                const checked = choice.fields.includes(name);
                const value = name === "Document Number" ? maskNumber(document.fields[name]) : document.fields[name];
                return (
                  <label key={name} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${checked ? "border-indigo-300 bg-indigo-50/60 dark:border-indigo-800 dark:bg-indigo-950/40" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(name)} className="h-4 w-4 shrink-0 accent-indigo-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white">{name}</span>
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{value}</span>
                    </span>
                  </label>
                );
              })}
              {document.file && (
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${choice.includeFile ? "border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/40" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"}`}>
                  <input type="checkbox" checked={choice.includeFile} onChange={() => setChoice((current) => ({ ...current, includeFile: !current.includeFile }))} className="h-4 w-4 shrink-0 accent-indigo-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">The whole file, watermarked</span>
                    <span className="block text-xs text-amber-700 dark:text-amber-300">Shows everything printed on it, including details you didn't tick</span>
                  </span>
                </label>
              )}
            </fieldset>
          </Card>

          <Card title="2. Who and why" description="Shown in your access history next to every view.">
            <div className="space-y-4">
              <Field label="Recipient" name="recipient" required maxLength={120} placeholder="e.g. City Scholarship Board" />
              <Field label="Purpose" name="purpose" required maxLength={300} placeholder="e.g. Eligibility check" list="share-purposes" />
              <datalist id="share-purposes">{PURPOSES.map((item) => <option key={item} value={item} />)}</datalist>
              <Field label="Link works for" as="select" name="minutes" value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}><DurationOptions /></Field>

              <div className="rounded-xl border border-slate-200/70 p-4 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">They will see</h3>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {names.map((name) => {
                    const shown = choice.fields.includes(name);
                    const Icon = shown ? Eye : EyeOff;
                    return (
                      <li key={name} className={`flex items-center gap-2 ${shown ? "text-emerald-700 dark:text-emerald-300" : "text-slate-400 dark:text-slate-500"}`}>
                        <Icon size={15} className="shrink-0" aria-hidden="true" />
                        <span className="truncate"><b>{name}</b>: {shown ? document.fields[name] : "Hidden"}</span>
                      </li>
                    );
                  })}
                  {document.file && (
                    <li className={`flex items-center gap-2 ${choice.includeFile ? "text-amber-700 dark:text-amber-300" : "text-slate-400 dark:text-slate-500"}`}>
                      {choice.includeFile ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
                      <span><b>File</b>: {choice.includeFile ? "Watermarked copy" : "Hidden"}</span>
                    </li>
                  )}
                </ul>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Lock size={13} aria-hidden="true" /> Link expires after {durationLabel(minutes)}. You can stop it sooner.</p>
              </div>

              <Notice>{error}</Notice>
              <Button type="submit" loading={busy} disabled={nothingChosen} className="w-full">
                {busy ? "Creating…" : nothingChosen ? "Choose what to share" : "Create secure link"}
              </Button>
            </div>
          </Card>
        </form>
      )}

      {document.role === "owner" && <SharingCard key={created} document={document} showNew={false} />}
    </div>
  );
}
