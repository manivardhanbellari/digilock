import { Bell, Download, ExternalLink, Eye, EyeOff, Pencil, Share2, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DocumentNotFound from "../components/DocumentNotFound";
import FilePreview from "../components/FilePreview";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, Field, formatTime, formData, Modal, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useAction } from "../hooks/useAction";
import { useDocument } from "../hooks/useDocuments";
import { saveOffline } from "../lib/offlineVault";
import { documentService, maskNumber } from "../services/documents";

const officialSites = [
  [/aadhaar|aadhar/i, "https://myaadhaar.uidai.gov.in"],
  [/\bpan\b/i, "https://www.incometax.gov.in"],
  [/passport/i, "https://www.passportindia.gov.in"],
  [/driving|licen[cs]e|vehicle|registration certificate/i, "https://parivahan.gov.in"],
];

export default function DocumentDetails() {
  const { id } = useParams();
  const { document, loading, error } = useDocument(id);
  if (loading || error) return <LoadState error={error} />;
  if (!document) return <DocumentNotFound />;
  return <Details key={id} document={document} />;
}

function Details({ document }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [showNumber, setShowNumber] = useState(false);
  const [modal, setModal] = useState(null);
  const canManage = ["owner", "manage"].includes(document.role);
  const site = officialSites.find(([pattern]) => pattern.test(document.title))?.[1];

  const remove = () =>
    window.confirm(`Delete "${document.title}", its files and its history? Shared links will stop working. This can't be undone.`) &&
    run(async () => {
      await documentService.remove(document.id);
      navigate("/documents", { replace: true });
    });

  return (
    <div className="space-y-6">
      <PageHeader title={document.title} description={document.role === "owner" ? "Only you and people you allow can see this." : "Shared with you by family. The owner can see that you opened it."} />
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <div className="grid aspect-[4/3] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-100 text-center dark:from-slate-800 dark:to-indigo-950">
            {document.file ? <FilePreview id={document.id} file={document.file} /> : <p className="text-slate-500 dark:text-slate-300">No file attached</p>}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">Category<br /><b>{document.category}</b></div>
            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">Status<br /><b>{document.status}</b></div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Document fields">
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(document.fields).map(([key, value]) => (
                <div key={key} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-400">{key}</p>
                  <p className="mt-1 flex items-center justify-between gap-2 break-all font-semibold">
                    {key === "Document Number" && !showNumber ? maskNumber(value) : value}
                    {key === "Document Number" && <button type="button" onClick={() => setShowNumber(!showNumber)} aria-label={showNumber ? "Hide number" : "Show number"}>{showNumber ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
                  </p>
                </div>
              ))}
            </div>
          </Card>
          <div className="grid gap-3 sm:grid-cols-2">
            {canManage && <Link to={`/share/${document.id}`} className={buttonClass()}><Share2 size={18} /> Share</Link>}
            {canManage && <Link to={`/documents/${document.id}/edit`} className={buttonClass("soft")}><Pencil size={18} /> Edit or renew</Link>}
            <Button tone="soft" onClick={() => setModal("ai")}><Sparkles size={18} /> Explain with AI</Button>
            <Link to={`/reminders?title=${encodeURIComponent(document.title)}`} className={buttonClass("soft")}><Bell size={18} /> Set reminder</Link>
            <Button tone="soft" onClick={() => setModal("offline")}><Download size={18} /> Save offline</Button>
            {site && <a href={site} target="_blank" rel="noreferrer" className={buttonClass("soft")}><ExternalLink size={18} /> Official website</a>}
            {canManage && <Button tone="danger" onClick={remove} disabled={busy}><Trash2 size={18} /> Delete</Button>}
          </div>
          <Notice>{error}</Notice>
        </div>
      </div>
      {document.versions.length > 0 && <Versions document={document} />}
      {modal === "ai" && <AskModal document={document} enabled={user.preferences.aiEnabled} onClose={() => setModal(null)} />}
      {modal === "offline" && <OfflineModal document={document} onClose={() => setModal(null)} />}
    </div>
  );
}

function Versions({ document }) {
  const { busy, error, run } = useAction();
  const download = (version) =>
    run(async () => {
      const url = URL.createObjectURL(await documentService.getFile(document.id, version.id));
      const link = Object.assign(window.document.createElement("a"), { href: url, download: version.file.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  return (
    <Card title="Earlier versions">
      <Notice>{error}</Notice>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {[...document.versions].reverse().map((version) => (
          <li key={version.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">{version.title} ({maskNumber(version.number)})</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Issued {version.issueDate}, expiry {version.expiryDate || "none"}. Replaced {formatTime(version.replacedAt)}</p>
            </div>
            {version.file && <Button tone="soft" disabled={busy} onClick={() => download(version)}><Download size={16} /> File</Button>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AskModal({ document, enabled, onClose }) {
  const { language } = useLanguage();
  const { busy, error, run } = useAction();
  const [answer, setAnswer] = useState("");
  const submit = (event) => {
    const { question } = formData(event);
    setAnswer("");
    run(async () => setAnswer((await documentService.ask(document.id, { question, language })).answer));
  };
  return (
    <Modal title="Explain with AI" onClose={onClose}>
      {!enabled ? <Notice tone="info">AI features are off. You can turn them on in <Link className="underline" to="/settings">Settings</Link>.</Notice> : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">This sends the document's details and file to Anthropic's Claude AI service. Nothing is sent until you agree below.</p>
          <Field label="Question (leave empty for a summary)" name="question" maxLength={500} placeholder="What does this cover?" />
          <label className="flex gap-3 text-sm"><input type="checkbox" required /> I agree to send this document</label>
          <Button type="submit" disabled={busy}>{busy ? "Reading..." : "Ask"}</Button>
          <Notice>{error}</Notice>
          {answer && <div role="status" className="whitespace-pre-wrap rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950">{answer}<p className="mt-3 text-xs opacity-70">AI can make mistakes. Check important details in the document.</p></div>}
        </form>
      )}
    </Modal>
  );
}

function OfflineModal({ document, onClose }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const submit = (event) => {
    const { passphrase, repeat } = formData(event);
    run(async () => {
      if (passphrase !== repeat) throw new Error("The passphrases don't match");
      await saveOffline(document, document.file ? await documentService.getFile(document.id) : null, passphrase);
      setSaved(true);
    });
  };
  return (
    <Modal title="Save on this device" onClose={onClose}>
      {saved ? <Notice tone="success">Saved. Open it without internet from <Link className="underline" to="/offline">Offline documents</Link>.</Notice> : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">The copy is encrypted with a passphrase. We can't recover it if you forget it.</p>
          <Field label="Passphrase" name="passphrase" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters" />
          <Field label="Repeat passphrase" name="repeat" type="password" required autoComplete="new-password" />
          <Notice>{error}</Notice>
          <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
        </form>
      )}
    </Modal>
  );
}
