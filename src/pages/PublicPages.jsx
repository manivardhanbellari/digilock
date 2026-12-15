// Pages opened from a link, without an account
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { BlobPreview } from "../components/FilePreview";
import LoadState from "../components/LoadState";
import { Button, Field, formatTime, formData, Notice } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { clearOffline, countOffline, openOffline } from "../lib/offlineVault";
import { api, LONG_TIMEOUT } from "../services/api";

// Posts the token from the address to the server and returns the reply
function useLinkData(path) {
  const token = useLocation().hash.slice(1);
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    let active = true;
    api.post(path, { token }).then((data) => active && setState({ data, error: "" })).catch((err) => active && setState({ data: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [path, token]);
  return { token, ...state };
}

const Rows = ({ rows }) => (
  <dl className="space-y-3">
    {rows.map(([name, value]) => (
      <div key={name} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800"><dt className="text-sm text-slate-500 dark:text-slate-400">{name}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>
    ))}
  </dl>
);

export function SharedDocument() {
  const { token, data: info, error: linkError } = useLinkData("/public/share");
  const { busy, error, run } = useAction();
  const [viewer, setViewer] = useState("");
  const [document, setDocument] = useState(null);
  const [file, setFile] = useState(null);

  const open = (event) => {
    event.preventDefault();
    run(async () => setDocument(await api.post("/public/share/open", { token, viewer })));
  };
  const openFile = () => run(async () => setFile(await api.post("/public/share/file", { token, viewer }, { responseType: "blob", timeout: LONG_TIMEOUT })));

  if (!info) return <AuthCard title="Shared document"><LoadState error={linkError} /></AuthCard>;
  return (
    <AuthCard title={document?.title || "Shared document"} description={`For ${info.recipient}: ${info.purpose}`}>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">Available until {formatTime(info.expiresAt)}</p>
      <Notice>{error}</Notice>
      {!document ? (
        <form onSubmit={open} className="space-y-4">
          <Field label="Your name" required maxLength={100} value={viewer} onChange={(e) => setViewer(e.target.value)} hint="The owner will see your name, IP address, browser and the time you opened this." />
          <Button type="submit" disabled={busy} className="w-full">View document</Button>
        </form>
      ) : (
        <>
          <Rows rows={document.fields.map(({ name, value }) => [name, value])} />
          {document.file && !file && <Button onClick={openFile} disabled={busy} className="w-full">{busy ? "Preparing..." : "Open file"}</Button>}
          {file && <BlobPreview blob={file} name="shared file" />}
        </>
      )}
    </AuthCard>
  );
}

const cardLabels = { bloodGroup: "Blood group", allergies: "Allergies", conditions: "Medical conditions", medicines: "Medicines", contactName: "Emergency contact", contactPhone: "Contact phone" };

export function EmergencyCard() {
  const { data, error } = useLinkData("/public/emergency-card");
  if (!data) return <AuthCard title="Emergency card"><LoadState error={error} /></AuthCard>;
  return (
    <AuthCard title={data.name} description="Emergency information">
      <Rows rows={Object.entries(cardLabels).filter(([key]) => data.card[key]).map(([key, label]) => [label, data.card[key]])} />
      {data.card.contactPhone && <a href={`tel:${data.card.contactPhone.replace(/[^\d+]/g, "")}`} className="block rounded-2xl bg-red-600 px-4 py-3 text-center font-bold text-white">Call emergency contact</a>}
    </AuthCard>
  );
}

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
  const clear = () => window.confirm("Remove all offline copies from this device?") && run(async () => {
    await clearOffline();
    setDocuments(null);
    setCount(0);
  });
  return (
    <AuthCard title="Offline documents" description={count === null ? "Loading..." : `${count} saved on this device`}>
      <Notice>{error}</Notice>
      {documents ? documents.map((doc) => (
        <details key={doc.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <summary className="cursor-pointer font-bold">{doc.title}</summary>
          <div className="mt-4"><Rows rows={Object.entries(doc.fields)} />{doc.file && <BlobPreview blob={doc.file} name={doc.title} />}</div>
        </details>
      )) : count > 0 && (
        <form onSubmit={unlock} className="space-y-4">
          <Field label="Passphrase" name="passphrase" type="password" required autoComplete="off" />
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Opening..." : "Open"}</Button>
        </form>
      )}
      {count > 0 && <Button tone="danger" onClick={clear} className="w-full">Remove all from this device</Button>}
      <a href="/dashboard" className="block text-center font-semibold text-indigo-600 dark:text-indigo-300">Back to DigiNest</a>
    </AuthCard>
  );
}
