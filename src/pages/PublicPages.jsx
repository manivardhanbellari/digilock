// Pages opened from a link, by people who may not have an account
import { Check, ChevronDown, Clock, Copy, Download, Eye, FileLock2, FileText, HeartPulse, KeyRound, Landmark, LinkIcon, Lock, Phone, ShieldCheck, Trash2, UserRound, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BlobPreview } from "../components/FilePreview";
import { Badge, Button, Field, formatTime, formData, Notice, Spinner } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { confirmAction, toast } from "../lib/dialogs";
import { clearOffline, countOffline, openOffline } from "../lib/offlineVault";
import { api, LONG_TIMEOUT } from "../services/api";

/* Layout */

function PublicShell({ children, wide = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-sm"><Landmark size={18} /></span>
            <span className="text-lg font-bold tracking-tight">DigiNest</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"><Lock size={13} aria-hidden="true" /> Secure link</span>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:py-12 ${wide ? "max-w-3xl" : "max-w-xl"}`}>{children}</main>
      <footer className="px-4 pb-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Shared with <Link to="/" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300">DigiNest</Link>, the encrypted document vault.
      </footer>
    </div>
  );
}

const Panel = ({ children, className = "" }) => (
  <div className={`rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 ${className}`}>{children}</div>
);

function Loading() {
  return <Panel className="flex flex-col items-center gap-3 py-16 text-sm text-slate-500 dark:text-slate-400"><Spinner size={28} /> Checking the link...</Panel>;
}

function LinkProblem({ title, message, hint }) {
  return (
    <Panel className="text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300"><LinkIcon size={26} /></span>
      <h1 className="mt-5 text-xl font-bold text-slate-950 dark:text-white">{title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">{message}</p>
      {hint && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    </Panel>
  );
}

/* Shared helpers */

// Posts the token from the address (after #) to the server and returns the reply
function useLinkData(path) {
  const token = useLocation().hash.slice(1);
  const [state, setState] = useState({ token: null, data: null, error: "" });
  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    api.post(path, { token }).then(
      (data) => active && setState({ token, data, error: "" }),
      (err) => active && setState({ token, data: null, error: err.message }),
    );
    return () => {
      active = false;
    };
  }, [path, token]);
  if (!token) return { token, data: null, error: "This link is incomplete. Make sure you copied all of it.", loading: false };
  const current = state.token === token ? state : { data: null, error: "" };
  return { token, ...current, loading: state.token !== token };
}

function timeLeft(date) {
  const minutes = Math.round((new Date(date) - Date.now()) / 60000);
  if (minutes < 1) return "less than a minute";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${Math.round(hours / 24)} days`;
}

function CopyValue({ value }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(value).then(() => {
    setCopied(true);
    toast("Copied");
    setTimeout(() => setCopied(false), 1500);
  }, () => toast("Couldn't copy. Select the text instead.", "info"));
  return (
    <button type="button" onClick={copy} aria-label="Copy" title="Copy" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200">
      {copied ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

const FieldList = ({ rows, copyable = false }) => (
  <dl className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/70 dark:divide-slate-800 dark:border-slate-800">
    {rows.map(([name, value]) => (
      <div key={name} className="flex items-center gap-3 bg-slate-50/60 px-4 py-3 dark:bg-slate-800/40">
        <div className="min-w-0 flex-1">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{name}</dt>
          <dd className="mt-0.5 break-words font-semibold text-slate-900 dark:text-white">{value}</dd>
        </div>
        {copyable && <CopyValue value={value} />}
      </div>
    ))}
  </dl>
);

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const extension = (type = "") => ({ "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" })[type] || type.split("/")[1] || "bin";

/* /s#token: a document someone shared */

export function SharedDocument() {
  const { token, data: info, error: linkError, loading } = useLinkData("/public/share");
  const { busy, error, run } = useAction();
  const [viewer, setViewer] = useState("");
  const [document, setDocument] = useState(null);
  const [file, setFile] = useState(null);

  const open = (event) => {
    event.preventDefault();
    run(async () => setDocument(await api.post("/public/share/open", { token, viewer: viewer.trim() })));
  };
  const openFile = () => run(async () => setFile(await api.post("/public/share/file", { token, viewer: viewer.trim() }, { responseType: "blob", timeout: LONG_TIMEOUT })));

  if (loading) return <PublicShell><Loading /></PublicShell>;
  if (!info) {
    return (
      <PublicShell>
        <LinkProblem title="This link can't be opened" message={linkError} hint="Links stop working when their time runs out or the owner cancels them. Ask the person who shared it for a new one." />
      </PublicShell>
    );
  }

  if (!document) {
    return (
      <PublicShell>
        <Panel>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900"><FileLock2 size={26} /></span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">A document was shared with you</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">Only the details the owner chose are included.</p>

          <dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:bg-slate-800/50">
            <div><dt className="text-slate-500 dark:text-slate-400">Shared with</dt><dd className="mt-0.5 font-semibold">{info.recipient}</dd></div>
            <div><dt className="text-slate-500 dark:text-slate-400">Available for</dt><dd className="mt-0.5 font-semibold">{timeLeft(info.expiresAt)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500 dark:text-slate-400">Purpose</dt><dd className="mt-0.5 break-words font-semibold">{info.purpose}</dd></div>
          </dl>

          <form onSubmit={open} className="mt-6 space-y-4">
            <Field label="Your name" required maxLength={100} value={viewer} onChange={(e) => setViewer(e.target.value)} autoComplete="name" placeholder="e.g. Priya Sharma, Acme Bank" />
            <p className="flex gap-2 text-xs text-slate-500 dark:text-slate-400"><Eye size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> The owner will see your name, IP address, browser and the time you open this.</p>
            <Notice>{error}</Notice>
            <Button type="submit" size="lg" loading={busy} disabled={!viewer.trim()} className="w-full"><KeyRound size={18} /> View document</Button>
          </form>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Clock size={13} aria-hidden="true" /> Link ends {formatTime(info.expiresAt)}</p>
        </Panel>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <Panel>
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><FileText size={22} /></span>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{document.title}</h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Shared with {info.recipient} · {info.purpose}</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {document.fields.length > 0
            ? <FieldList rows={document.fields.map(({ name, value }) => [name, value])} copyable />
            : !document.file && <Notice tone="info">The shared details are no longer on this document.</Notice>}

          {document.file && (
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <FileText size={18} className="text-slate-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">Document file</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Watermarked with your name and the date</p>
                  </div>
                </div>
                {file ? (
                  <Button size="sm" tone="outline" onClick={() => downloadBlob(file, `${document.title}.${extension(file.type)}`)}><Download size={15} /> Download</Button>
                ) : (
                  <Button size="sm" loading={busy} onClick={openFile}><Eye size={15} /> {busy ? "Preparing..." : "View file"}</Button>
                )}
              </div>
              {file && <div className="border-t border-slate-200/70 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40"><BlobPreview blob={file} name={document.title} /></div>}
            </div>
          )}
          <Notice>{error}</Notice>
        </div>

        <p className="mt-6 flex items-center gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400"><ShieldCheck size={14} aria-hidden="true" /> This link stops working {formatTime(info.expiresAt)}. Please don't keep copies longer than you need.</p>
      </Panel>
    </PublicShell>
  );
}

/* /card#token: emergency card */

const CARD_LABELS = [["allergies", "Allergies"], ["conditions", "Medical conditions"], ["medicines", "Regular medicines"], ["contactName", "Emergency contact"], ["contactPhone", "Contact phone"]];

export function EmergencyCard() {
  const { data, error, loading } = useLinkData("/public/emergency-card");
  if (loading) return <PublicShell><Loading /></PublicShell>;
  if (!data) {
    return <PublicShell><LinkProblem title="Emergency card not available" message={error} hint="The owner may have turned off their public card or created a new link." /></PublicShell>;
  }
  const { card } = data;
  const rows = CARD_LABELS.filter(([key]) => card[key]).map(([key, label]) => [label, card[key]]);
  const phone = card.contactPhone?.replace(/[^\d+]/g, "");

  return (
    <PublicShell>
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4 bg-red-600 px-5 py-5 text-white sm:px-8">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><HeartPulse size={24} /></span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-100">Emergency medical information</p>
            <h1 className="break-words text-2xl font-bold tracking-tight">{data.name}</h1>
          </div>
        </div>
        <div className="space-y-5 p-5 sm:p-8">
          {card.bloodGroup && (
            <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900 dark:bg-red-950/50">
              <span className="text-sm font-semibold text-red-800 dark:text-red-200">Blood group</span>
              <span className="text-3xl font-black tracking-tight text-red-700 dark:text-red-300">{card.bloodGroup}</span>
            </div>
          )}
          {rows.length > 0 ? <FieldList rows={rows} /> : !card.bloodGroup && <Notice tone="info">No details have been added to this card yet.</Notice>}
          {phone && (
            <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/40">
              <Phone size={18} /> Call {card.contactName || "emergency contact"}
            </a>
          )}
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">Provided by the card owner. In an emergency, always call your local emergency number.</p>
        </div>
      </div>
    </PublicShell>
  );
}

/* /offline: copies saved on this device */

export function OfflineDocuments() {
  const { busy, error, run } = useAction();
  const [count, setCount] = useState(null);
  const [documents, setDocuments] = useState(null);
  useEffect(() => {
    countOffline().then(setCount, () => setCount(0));
  }, []);

  const unlock = (event) => {
    const { passphrase } = formData(event);
    run(async () => {
      const opened = await openOffline(passphrase);
      if (!opened.length) throw new Error("That passphrase doesn't open any saved documents");
      setDocuments(opened);
    });
  };
  const clear = async () => {
    const ok = await confirmAction({ title: "Remove all offline copies?", message: "They are deleted from this device only. Your documents stay in your DigiNest account.", confirmLabel: "Remove all", tone: "danger" });
    if (ok && (await run(clearOffline))) {
      setDocuments(null);
      setCount(0);
      toast("Offline copies removed");
    }
  };

  return (
    <PublicShell wide={Boolean(documents)}>
      <Panel>
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900"><WifiOff size={22} /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Offline documents</h1>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              {count === null ? "Looking for saved copies..." : count === 0 ? "No documents are saved on this device." : `${count} document${count === 1 ? "" : "s"} saved on this device, encrypted with your passphrase.`}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <Notice>{error}</Notice>
          {count === null && <div className="flex justify-center py-6"><Spinner /></div>}
          {count === 0 && (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
              To use a document without internet, open it in DigiNest and choose <b>Save offline</b>. It is encrypted on this device with a passphrase only you know.
            </p>
          )}
          {count > 0 && !documents && (
            <form onSubmit={unlock} className="space-y-4">
              <Field label="Passphrase" name="passphrase" type="password" required autoComplete="off" autoFocus hint="The passphrase you chose when saving. It is never stored, so it can't be recovered." />
              <Button type="submit" size="lg" loading={busy} className="w-full"><KeyRound size={18} /> {busy ? "Unlocking..." : "Unlock"}</Button>
            </form>
          )}
          {documents && (
            <ul className="space-y-3">
              {documents.map((doc) => (
                <li key={doc.id}>
                  <details className="group rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                      <FileText size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate font-semibold">{doc.title}</span>
                      {doc.category && <Badge tone="indigo">{doc.category}</Badge>}
                      <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="space-y-4 border-t border-slate-100 p-4 dark:border-slate-800">
                      <FieldList rows={Object.entries(doc.fields)} copyable />
                      {doc.file && (
                        <div className="rounded-xl border border-slate-200/70 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
                          <BlobPreview blob={doc.file} name={doc.title} />
                          <div className="border-t border-slate-200/70 p-3 text-right dark:border-slate-800">
                            <Button size="sm" tone="outline" onClick={() => downloadBlob(doc.file, `${doc.title}.${extension(doc.file.type)}`)}><Download size={15} /> Download</Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <Link to="/dashboard" className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300"><UserRound size={15} /> Back to my account</Link>
          {count > 0 && <Button tone="danger" size="sm" disabled={busy} onClick={clear}><Trash2 size={15} /> Remove all from this device</Button>}
        </div>
      </Panel>
    </PublicShell>
  );
}

