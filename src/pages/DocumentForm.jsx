import { ArrowLeft, Camera, Check, FilePen, FilePlus2, FileText, Info, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CategoryIcon from "../components/documents/CategoryIcon";
import { CATEGORIES, formatBytes } from "../components/documents/categories";
import MotionStyles from "../components/documents/MotionStyles";
import { scannedClass } from "../components/documents/scan";
import { ScanBadge, ScanReview } from "../components/documents/ScanReview";
import ScanTips from "../components/documents/ScanTips";
import DocumentNotFound from "../components/DocumentNotFound";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, Field, IconButton, inputClass, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useAiStatus, useDocument } from "../hooks/useDocuments";
import { confirmAction, toast } from "../lib/dialogs";
import { documentService } from "../services/documents";

const MAX_FILE_MB = 10;
const MAX_CUSTOM_FIELDS = 20;
const MAX_VERSIONS = 20;
const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const BUILT_IN_FIELDS = ["document number", "issue date", "expiry date"];
const blank = { title: "", number: "", category: "Identity", issueDate: "", expiryDate: "", customFields: [] };

export function EditDocument() {
  const { id } = useParams();
  const { document, loading, error, reload } = useDocument(id);
  if (loading || error) return <LoadState error={error} onRetry={reload} rows={4} />;
  if (!document) return <DocumentNotFound />;
  if (!["owner", "manage"].includes(document.role)) {
    return <Notice tone="warning">You can view this document but not change it. Ask the owner for "manage" access.</Notice>;
  }
  return <DocumentForm key={id} document={document} />;
}

// Mirrors the server's checks so mistakes show before uploading
function validate(values) {
  if (values.expiryDate && values.issueDate && values.expiryDate < values.issueDate) return "Expiry date can't be before the issue date.";
  const names = new Set(BUILT_IN_FIELDS);
  for (const { name, value } of values.customFields) {
    const key = name.trim().toLowerCase();
    if (!key || !value.trim()) return "Each custom field needs a name and a value, or remove the empty one.";
    if (names.has(key)) return `There is already a field called "${name.trim()}".`;
    names.add(key);
  }
  return "";
}

export default function DocumentForm({ document }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const owner = params.get("owner") || "";
  const { user } = useAuth();
  const ai = useAiStatus(user);
  const { busy, error, run } = useAction();
  const nextId = useRef(1);
  const withIds = (fields) => fields.map((field) => ({ ...field, id: nextId.current++ }));
  // Links from checklists and the assistant can suggest a title and category
  const linkedCategory = !document && CATEGORIES.includes(params.get("category")) ? params.get("category") : "";
  const [values, setValues] = useState(() => {
    const linked = { ...blank, title: (params.get("title") || "").slice(0, 120), category: linkedCategory || blank.category };
    const { title, number, category, issueDate, expiryDate, customFields } = document || linked;
    return { title, number, category, issueDate, expiryDate: expiryDate || "", customFields: customFields.map((field, index) => ({ ...field, id: `saved-${index}` })) };
  });
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  // What reading the chosen file found and filled in: see ScanReview
  const [scan, setScan] = useState(null);
  const [categoryTouched, setCategoryTouched] = useState(Boolean(document || linkedCategory));
  const scanRun = useRef(0);
  const latest = useRef(values);
  useEffect(() => {
    latest.current = values;
  });
  const [dragging, setDragging] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const fullHistory = document && document.versions.length >= MAX_VERSIONS;
  const dateProblem = values.expiryDate && values.issueDate && values.expiryDate < values.issueDate;

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));
  const setFields = (change) => setValues((current) => ({ ...current, customFields: change(current.customFields) }));
  const updateField = (id, key, value) => setFields((fields) => fields.map((field) => (field.id === id ? { ...field, [key]: value } : field)));

  function pick(chosen) {
    setFileError("");
    if (!chosen) return;
    if (!FILE_TYPES.includes(chosen.type)) return setFileError("Please choose a PDF, JPG, PNG or WebP file.");
    if (chosen.size > MAX_FILE_MB * 1024 * 1024) return setFileError(`That file is ${formatBytes(chosen.size)}. The maximum is ${MAX_FILE_MB} MB.`);
    setFile(chosen);
    undoScan();
    readFile(chosen);
  }

  function removeFile() {
    scanRun.current += 1;
    undoScan();
    setScan(null);
    setFile(null);
  }

  // Reads the file on the server (or with Claude, if the user agreed) and fills in empty fields
  async function readFile(chosen, { ai = false } = {}) {
    const run = ++scanRun.current;
    setScan({ status: "reading", ai });
    try {
      const form = new FormData();
      form.set("file", chosen);
      if (ai) form.set("consent", "true");
      const { suggestion } = await documentService.extract(form);
      if (run === scanRun.current) applyScan(suggestion);
    } catch (err) {
      if (run === scanRun.current) setScan({ status: "error", error: err.message });
    }
  }

  function applyScan(suggestion) {
    const current = latest.current;
    const filled = {};
    const conflicts = {};
    const next = { ...current };
    const offer = (key, value, confidence) => {
      if (!value) return;
      if (!String(current[key] || "").trim()) {
        filled[key] = { previous: current[key], value, confidence };
        next[key] = value;
      } else if (current[key].trim().toLowerCase() !== value.toLowerCase()) {
        conflicts[key] = { value, confidence };
      }
    };
    offer("title", suggestion.title, suggestion.confidence.title);
    if (!categoryTouched && suggestion.documentType !== "other" && suggestion.category !== current.category) {
      filled.category = { previous: current.category, value: suggestion.category, confidence: suggestion.confidence.category };
      next.category = suggestion.category;
    }
    offer("number", suggestion.number, suggestion.confidence.number);
    offer("issueDate", suggestion.issueDate, suggestion.confidence.issueDate);
    offer("expiryDate", suggestion.expiryDate, suggestion.confidence.expiryDate);
    const names = new Set([...BUILT_IN_FIELDS, ...current.customFields.map(({ name }) => name.trim().toLowerCase())]);
    const room = MAX_CUSTOM_FIELDS - current.customFields.length;
    const added = withIds(
      suggestion.customFields
        .filter(({ name, value }) => name.trim() && value.trim() && !names.has(name.trim().toLowerCase()))
        .slice(0, Math.max(0, room))
        .map(({ name, value, confidence }) => ({ name, value, scanValue: value, confidence })),
    );
    next.customFields = [...current.customFields, ...added];
    setValues(next);
    setScan({ status: "done", suggestion, filled, conflicts, added: added.map(({ id }) => id), undone: false });
  }

  // Puts back what was there before, leaving anything the user has since changed
  function undoScan() {
    setScan((current) => {
      if (current?.status !== "done" || current.undone) return current;
      setValues((form) => {
        const next = { ...form, customFields: form.customFields.filter(({ id, value, scanValue }) => !(current.added.includes(id) && value === scanValue)) };
        for (const [key, { previous, value }] of Object.entries(current.filled)) if (form[key] === value) next[key] = previous;
        return next;
      });
      return { ...current, undone: true };
    });
  }

  function useConflict(key) {
    const { value, confidence } = scan.conflicts[key];
    const conflicts = Object.fromEntries(Object.entries(scan.conflicts).filter(([name]) => name !== key));
    setScan({ ...scan, conflicts, filled: { ...scan.filled, [key]: { previous: values[key], value, confidence } } });
    setValues((form) => ({ ...form, [key]: value }));
  }

  async function readWithAi() {
    const agreed = await confirmAction({
      title: "Read this file with Claude AI?",
      message: "This sends the file to Anthropic's Claude AI service, which is often more accurate with photos and handwriting. It is not used to train models. Nothing is saved until you press Save.",
      confirmLabel: "Send and read",
      tone: "primary",
    });
    if (!agreed) return;
    undoScan();
    readFile(file, { ai: true });
  }

  // Marks a field filled from the scan while it still holds the scanned value
  const fromScan = (key) => {
    const entry = scan?.status === "done" && !scan.undone && scan.filled[key];
    return entry && values[key] === entry.value ? entry : null;
  };
  const FILL_ORDER = ["title", "category", "number", "issueDate", "expiryDate"];
  const scanClass = (key) => (fromScan(key) ? scannedClass(FILL_ORDER.filter((name) => scan.filled[name]).indexOf(key)) : "");
  const scanLabel = (key, label) => {
    const entry = fromScan(key);
    return entry ? <>{label}<ScanBadge confidence={entry.confidence} /></> : label;
  };

  function chooseFile(event) {
    pick(event.target.files[0]);
    event.target.value = ""; // lets the same file be chosen again
  }

  function drop(event) {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (savedOk) return;
    run(async () => {
      const problem = validate(values);
      if (problem) throw new Error(problem);
      const form = new FormData();
      for (const key of ["title", "number", "category", "issueDate", "expiryDate"]) form.set(key, values[key].trim());
      form.set("customFields", JSON.stringify(values.customFields.map(({ name, value }) => ({ name: name.trim(), value: value.trim() }))));
      if (file) form.set("file", file);
      const saved = document ? await documentService.update(document.id, form) : await documentService.create(form, owner);
      setSavedOk(true);
      toast(document ? "Document updated" : "Document added");
      // Let the check mark play before leaving (instant when motion is reduced)
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => navigate(`/documents/${saved.document.id}`, { replace: true }), reduced ? 0 : 650);
    });
  }

  const backTo = document ? `/documents/${document.id}` : owner ? `/documents?owner=${encodeURIComponent(owner)}` : "/documents";
  const currentFile = file ? { name: file.name, size: file.size } : document?.file;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MotionStyles />
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
        <ArrowLeft size={16} /> {document ? "Back to document" : "Back to documents"}
      </Link>
      <PageHeader
        icon={document ? FilePen : FilePlus2}
        title={document ? `Edit ${document.title}` : "Add document"}
        description={document ? "Saving keeps the current details and file in this document's version history." : "Files and details are encrypted before they are saved."}
      />
      {owner && !document && <Notice tone="info">This document will be added to your family member's vault. They will own it.</Notice>}
      {fullHistory && <Notice tone="warning">This document already keeps {MAX_VERSIONS} earlier versions, which is the limit. Add the renewed document as a new document instead.</Notice>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Scan or photo" description={`Optional. PDF, JPG, PNG or WebP, up to ${MAX_FILE_MB} MB.`}>
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={drop}
            className={`order-2 flex flex-col justify-center rounded-2xl border-2 border-dashed p-6 text-center transition md:order-none ${dragging ? "dn-pulse border-indigo-400 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/60" : "border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-950/40"}`}
          >
            {currentFile ? (
              <SelectedFile file={file} saved={!file && document?.file} onRemove={file && removeFile} scanning={scan?.status === "reading"} />
            ) : (
              <>
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-700">
                  <UploadCloud size={22} />
                </div>
                <p className="mt-3 font-semibold text-slate-900 dark:text-white">Drag a file here</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">or use one of the buttons below</p>
              </>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[[UploadCloud, currentFile ? "Choose another file" : "Choose file", {}], [Camera, "Take photo", { capture: "environment" }]].map(([Icon, label, extra]) => (
                <label key={label} className={`${buttonClass("outline", "sm")} cursor-pointer focus-within:ring-4 focus-within:ring-indigo-500/30`}>
                  <Icon size={16} /> {label}
                  <input type="file" accept={extra.capture ? "image/*" : ".pdf,.jpg,.jpeg,.png,.webp"} {...extra} onChange={chooseFile} className="sr-only" />
                </label>
              ))}
            </div>
            {document?.file && file && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">The current file ({document.file.name}) moves to version history.</p>}
          </div>
          <ScanTips />
          </div>
          <Notice className="mt-3">{fileError}</Notice>

          {file && (
            <div className="mt-4" aria-live="polite">
              <ScanReview
                scan={scan}
                aiReady={ai.ready}
                onUndo={undoScan}
                onReapply={() => applyScan(scan.suggestion)}
                onUseConflict={useConflict}
                onRetry={() => readFile(file)}
                onUseAi={readWithAi}
              />
            </div>
          )}
        </Card>

        <Card title="Details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={scanLabel("title", "Title")} required maxLength={120} value={values.title} onChange={set("title")} placeholder="e.g. Passport" className={`md:col-span-2 ${scanClass("title")}`} />
            <Field label={scanLabel("category", "Category")} as="select" required value={values.category} onChange={(event) => { setCategoryTouched(true); set("category")(event); }} className={scanClass("category")}>
              {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </Field>
            <Field label={scanLabel("number", "Document number")} required maxLength={80} value={values.number} onChange={set("number")} autoComplete="off" spellCheck={false} placeholder="As printed on the document" className={scanClass("number")} />
            <Field label={scanLabel("issueDate", "Issue date")} type="date" required value={values.issueDate} onChange={set("issueDate")} className={scanClass("issueDate")} />
            <Field label={scanLabel("expiryDate", "Expiry date")} type="date" min={values.issueDate || undefined} value={values.expiryDate} onChange={set("expiryDate")} hint="Leave empty if it never expires. We remind you before it does." className={scanClass("expiryDate")} />
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            <CategoryIcon category={values.category} size="sm" />
            <span>Filed under <b className="text-slate-900 dark:text-white">{values.category}</b></span>
          </div>
        </Card>

        <Card
          title="Custom fields"
          description="Extra details such as holder name or address. Each one can be shared on its own."
          action={<span className="text-xs font-semibold text-slate-400">{values.customFields.length}/{MAX_CUSTOM_FIELDS}</span>}
        >
          {values.customFields.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No custom fields yet.</p>}
          <div className="space-y-3">
            {values.customFields.map((field, index) => (
              <div key={field.id} className={`grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_1.5fr_auto] ${field.scanValue !== undefined && field.value === field.scanValue && !scan?.undone ? scannedClass(Object.keys(scan?.filled || {}).length + Math.max(0, scan?.added?.indexOf(field.id) ?? 0)) : ""}`}>
                <input required maxLength={60} value={field.name} onChange={(event) => updateField(field.id, "name", event.target.value)} aria-label={`Field ${index + 1} name`} placeholder="Name, e.g. Holder" className={`min-w-0 ${inputClass}`} />
                <input required maxLength={500} value={field.value} onChange={(event) => updateField(field.id, "value", event.target.value)} aria-label={`Field ${index + 1} value`} placeholder="Value" className={`col-span-1 row-start-2 min-w-0 sm:row-start-auto ${inputClass}`} />
                <IconButton label={`Remove field ${index + 1}`} tone="danger" className="self-center sm:row-start-auto" onClick={() => setFields((fields) => fields.filter(({ id }) => id !== field.id))}>
                  <Trash2 size={16} />
                </IconButton>
              </div>
            ))}
          </div>
          {values.customFields.length < MAX_CUSTOM_FIELDS && (
            <Button tone="soft" size="sm" className="mt-4" onClick={() => { const added = withIds([{ name: "", value: "" }]); setFields((fields) => [...fields, ...added]); }}>
              <Plus size={16} /> Add field
            </Button>
          )}
        </Card>

        {dateProblem && <Notice tone="warning">Expiry date can't be before the issue date.</Notice>}
        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link to={backTo} className={buttonClass("outline")}>Cancel</Link>
          <Button type="submit" tone={savedOk ? "success" : "primary"} loading={busy} disabled={fullHistory || Boolean(dateProblem)}>
            {savedOk ? <><Check size={17} className="dn-pop" /> Saved</> : busy ? "Saving…" : document ? "Save changes" : "Save document"}
          </Button>
        </div>
        <p className="flex items-center justify-end gap-1.5 text-xs text-slate-400"><Info size={13} /> Fields marked * are required.</p>
      </form>
    </div>
  );
}

function SelectedFile({ file, saved, onRemove, scanning }) {
  const [thumb, setThumb] = useState("");
  useEffect(() => {
    if (!file?.type.startsWith("image/")) return undefined;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL must be created and released together
    setThumb(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const info = file || saved;
  return (
    <div className="mx-auto flex max-w-md items-center gap-3 rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
        {file && thumb ? (
          <img src={thumb} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><FileText size={24} /></span>
        )}
        {scanning && <span className="dn-scanline" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900 dark:text-white">{info.name}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(info.size)} · {file ? "New file" : "Current file"}</p>
      </div>
      {onRemove && <IconButton label="Remove chosen file" onClick={onRemove}><X size={16} /></IconButton>}
    </div>
  );
}
