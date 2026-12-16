import {
  AlertTriangle, ArrowLeft, Bell, Copy, Download, ExternalLink, Eye, EyeOff, FileX, History, Network, Paperclip, Pencil,
  Share2, ShieldCheck, Sparkles, Trash2, WifiOff,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AnalysisCard from "../components/documents/AnalysisCard";
import CategoryIcon from "../components/documents/CategoryIcon";
import MotionStyles from "../components/documents/MotionStyles";
import SharingCard from "../components/documents/SharingCard";
import { canManage, downloadBlob, formatBytes, ROLE_LABELS } from "../components/documents/categories";
import DocumentNotFound from "../components/DocumentNotFound";
import FilePreview from "../components/FilePreview";
import LoadState from "../components/LoadState";
import { Badge, Button, buttonClass, Card, Field, formatDate, formatTime, formData, IconButton, Modal, Notice, statusTone } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useAction } from "../hooks/useAction";
import { useAiStatus, useDocument } from "../hooks/useDocuments";
import { confirmAction, toast } from "../lib/dialogs";
import { saveOffline } from "../lib/offlineVault";
import { documentService, maskNumber } from "../services/documents";

const officialSites = [
  [/aadhaar|aadhar/i, "https://myaadhaar.uidai.gov.in"],
  [/\bpan\b/i, "https://www.incometax.gov.in"],
  [/passport/i, "https://www.passportindia.gov.in"],
  [/driving|licen[cs]e|vehicle|registration certificate/i, "https://parivahan.gov.in"],
];

const showDate = (value) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate(`${value}T00:00`) : value);

export default function DocumentDetails() {
  const { id } = useParams();
  const { document, loading, error, reload } = useDocument(id);
  if (loading || error) return <LoadState error={error} onRetry={reload} rows={4} />;
  if (!document) return <DocumentNotFound />;
  return <Details key={id} document={document} />;
}

function Details({ document }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const ai = useAiStatus(user);
  const { busy, run } = useAction();
  const [modal, setModal] = useState(null);
  const manage = canManage(document.role);
  const site = officialSites.find(([pattern]) => pattern.test(document.title))?.[1];
  const backTo = document.role === "owner" ? "/documents" : `/documents?owner=${encodeURIComponent(document.ownerId)}`;

  async function remove() {
    const agreed = await confirmAction({
      title: `Delete ${document.title}?`,
      message: "This deletes the document, its files and its version history. Any shared links stop working. This can't be undone.",
      confirmLabel: "Delete document",
      tone: "danger",
    });
    if (!agreed) return;
    const ok = await run(() => documentService.remove(document.id));
    if (ok) {
      toast("Document deleted");
      navigate(backTo, { replace: true });
    }
  }

  const download = () =>
    run(async () => downloadBlob(await documentService.getFile(document.id), document.file.name)).then((ok) => !ok && toast("Couldn't download the file", "error"));

  return (
    <div className="space-y-6">
      <MotionStyles />
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
        <ArrowLeft size={16} /> Documents
      </Link>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <CategoryIcon category={document.category} size="lg" />
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">{document.title}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="slate">{document.category}</Badge>
              <Badge tone={statusTone(document.status)}>{document.status}</Badge>
              {document.role !== "owner" && <Badge tone="pink" icon={ShieldCheck}>{ROLE_LABELS[document.role]}</Badge>}
              {document.versions.length > 0 && <Badge tone="indigo" icon={History}>{document.versions.length + 1} versions</Badge>}
            </div>
          </div>
        </div>
        {manage && (
          <div className="flex flex-wrap gap-2">
            <Link to={`/share/${document.id}`} className={buttonClass()}><Share2 size={17} /> Share</Link>
            <Link to={`/documents/${document.id}/edit`} className={buttonClass("outline")}><Pencil size={17} /> Edit or renew</Link>
            <Button tone="danger" onClick={remove} loading={busy}><Trash2 size={17} /> Delete</Button>
          </div>
        )}
      </div>

      {document.role !== "owner" && (
        <Notice tone="info">This document belongs to someone who shared their vault with you. They can see when you open it or its file.</Notice>
      )}
      {(document.status === "Expired" || document.status.startsWith("Expires")) && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-100">
          <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
          <p className="flex-1 font-medium">
            {document.status === "Expired" ? `This document expired on ${showDate(document.expiryDate)}.` : `${document.status}, on ${showDate(document.expiryDate)}.`} Renew it and upload the new copy here.
          </p>
          {manage && <Link to={`/documents/${document.id}/edit`} className={buttonClass("outline", "sm")}>Update details</Link>}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-6">
          <FieldsCard document={document} />
          {document.file && <AnalysisCard document={document} canRerun={manage} aiReady={ai.ready && document.role === "owner"} />}
          <VersionHistory document={document} />
        </div>
        <div className="min-w-0 space-y-6">
          <Card
            title="File"
            padded
            action={document.file && <IconButton label="Download file" tone="soft" onClick={download} disabled={busy}><Download size={17} /></IconButton>}
          >
            <div className="grid min-h-48 place-items-center overflow-hidden rounded-xl bg-slate-50 ring-1 ring-inset ring-slate-200/70 dark:bg-slate-950/60 dark:ring-slate-800">
              {document.file ? (
                <FilePreview id={document.id} file={document.file} />
              ) : (
                <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  <FileX size={28} aria-hidden="true" />
                  No file attached.
                  {manage && <Link to={`/documents/${document.id}/edit`} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Upload a scan</Link>}
                </div>
              )}
            </div>
            {document.file && (
              <p className="mt-3 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                <Paperclip size={13} aria-hidden="true" /> {document.file.name} · {formatBytes(document.file.size)}
              </p>
            )}
          </Card>

          <Card title="Actions">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <ActionButton icon={Sparkles} label="Explain with AI" onClick={() => setModal("ai")} />
              <ActionButton icon={WifiOff} label="Save offline" onClick={() => setModal("offline")} />
              {document.role === "owner" && <ActionButton icon={Bell} label="Set a reminder" to={`/reminders?title=${encodeURIComponent(`Renew ${document.title}`)}`} />}
              <ActionButton icon={Network} label="View in mindmap" to={`/mindmap?focus=${encodeURIComponent(document.category)}`} />
              {site && <ActionButton icon={ExternalLink} label="Official website" href={site} />}
            </div>
          </Card>

          {document.role === "owner" && <SharingCard document={document} />}
        </div>
      </div>

      {modal === "ai" && <AskModal document={document} onClose={() => setModal(null)} />}
      {modal === "offline" && <OfflineModal document={document} onClose={() => setModal(null)} />}
    </div>
  );
}

function ActionButton({ icon: Icon, label, onClick, to, href }) {
  const className = `${buttonClass("soft")} justify-start`;
  const body = <><Icon size={17} className="text-slate-500 dark:text-slate-400" /> {label}</>;
  if (to) return <Link to={to} className={className}>{body}</Link>;
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={className}>{body}</a>;
  return <button type="button" onClick={onClick} className={className}>{body}</button>;
}

function FieldsCard({ document }) {
  const [showNumber, setShowNumber] = useState(false);
  const copy = (value) => navigator.clipboard.writeText(value).then(() => toast("Copied"), () => toast("Couldn't copy", "error"));
  return (
    <Card title="Details" description="Stored encrypted. Each detail can be shared on its own.">
      <dl className="grid gap-3 sm:grid-cols-2">
        {Object.entries(document.fields).map(([key, value]) => {
          const secret = key === "Document Number";
          return (
            <div key={key} className={`rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60 ${secret ? "sm:col-span-2" : ""}`}>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{key}</dt>
              <dd className="mt-1 flex items-center justify-between gap-2">
                <span className={`min-w-0 break-words font-semibold text-slate-900 dark:text-white ${secret ? "font-mono text-lg tracking-wider" : ""}`}>
                  {secret && !showNumber ? maskNumber(value) : showDate(value)}
                </span>
                {secret && (
                  <span className="flex shrink-0 gap-1">
                    <IconButton label={showNumber ? "Hide number" : "Show number"} onClick={() => setShowNumber(!showNumber)}>{showNumber ? <EyeOff size={17} /> : <Eye size={17} />}</IconButton>
                    <IconButton label="Copy number" onClick={() => copy(value)}><Copy size={16} /></IconButton>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}

function VersionHistory({ document }) {
  const { busy, error, run } = useAction();
  const download = (version) => run(async () => downloadBlob(await documentService.getFile(document.id, version.id), version.file.name));
  return (
    <Card title="Version history" description={document.versions.length ? "Each edit keeps the earlier details and file." : "Earlier versions appear here after you edit or renew this document."}>
      <Notice className="mb-3">{error}</Notice>
      <ol className="relative space-y-4 border-l border-slate-200 pl-5 dark:border-slate-700">
        <li className="relative">
          <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-600 ring-4 ring-indigo-100 dark:ring-indigo-950" aria-hidden="true" />
          <p className="font-semibold text-slate-900 dark:text-white">Current version <Badge tone="indigo" className="ml-1">Latest</Badge></p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Issued {showDate(document.issueDate)} · {document.expiryDate ? `Expires ${showDate(document.expiryDate)}` : "No expiry"}</p>
        </li>
        {[...document.versions].reverse().map((version) => (
          <li key={version.id} className="relative">
            <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-300 ring-4 ring-white dark:bg-slate-600 dark:ring-slate-900" aria-hidden="true" />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white">{version.title} <span className="font-mono text-sm font-normal text-slate-500">{maskNumber(version.number)}</span></p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Issued {showDate(version.issueDate)} · {version.expiryDate ? `Expires ${showDate(version.expiryDate)}` : "No expiry"} · Replaced {formatTime(version.replacedAt)}
                </p>
              </div>
              {version.file && <Button tone="outline" size="sm" disabled={busy} onClick={() => download(version)}><Download size={15} /> File</Button>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function AskModal({ document, onClose }) {
  const { user } = useAuth();
  const ai = useAiStatus(user);
  const { language } = useLanguage();
  const { busy, error, run } = useAction();
  const [answer, setAnswer] = useState("");
  const submit = (event) => {
    const { question } = formData(event);
    setAnswer("");
    run(async () => setAnswer((await documentService.ask(document.id, { question, language })).answer));
  };
  const suggestions = ["What is this document used for?", "What should I do before it expires?", "Summarise the key details"];
  return (
    <Modal title="Explain with AI" description={document.title} onClose={onClose}>
      {ai.server === false ? (
        <Notice tone="info">AI features aren't set up on this server, so explanations aren't available right now.</Notice>
      ) : !ai.enabled ? (
        <Notice tone="info">AI features are off for your account. Turn them on in <Link className="underline" to="/settings">Settings</Link>.</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">This sends the document's details and file to Anthropic's Claude AI service. Nothing is sent until you agree below.</p>
          <Field label="Your question" name="question" maxLength={500} placeholder="Leave empty for a short summary" hint="Up to 500 characters" list="ai-suggestions" />
          <datalist id="ai-suggestions">{suggestions.map((item) => <option key={item} value={item} />)}</datalist>
          <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-indigo-600" /> I agree to send this document to the AI service
          </label>
          <Notice>{error}</Notice>
          <Button type="submit" loading={busy}><Sparkles size={16} /> {busy ? "Reading…" : "Ask"}</Button>
          {answer && (
            <div role="status" className="whitespace-pre-wrap rounded-xl border border-purple-200/70 bg-purple-50 p-4 text-sm text-slate-800 dark:border-purple-900 dark:bg-purple-950/50 dark:text-slate-100">
              {answer}
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">AI can make mistakes. Check important details in the document.</p>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}

function OfflineModal({ document, onClose }) {
  const { busy, error, run } = useAction();
  const submit = async (event) => {
    const { passphrase, repeat } = formData(event);
    const ok = await run(async () => {
      if (passphrase !== repeat) throw new Error("The passphrases don't match.");
      await saveOffline(document, document.file ? await documentService.getFile(document.id) : null, passphrase);
    });
    if (ok) {
      toast("Saved on this device");
      onClose();
    }
  };
  return (
    <Modal title="Save on this device" description="Open it later without internet from the Offline documents page." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Notice tone="warning">The copy is encrypted with your passphrase. It can't be recovered if you forget it.</Notice>
        <Field label="Passphrase" name="passphrase" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters" />
        <Field label="Repeat passphrase" name="repeat" type="password" required minLength={10} autoComplete="new-password" />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/offline" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Open offline documents</Link>
          <Button type="submit" loading={busy}>{busy ? "Encrypting…" : "Save offline"}</Button>
        </div>
      </form>
    </Modal>
  );
}
