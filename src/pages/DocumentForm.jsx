import { Camera, Plus, Sparkles, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import DocumentNotFound from "../components/DocumentNotFound";
import LoadState from "../components/LoadState";
import { Button, Field, inputClass, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useDocument } from "../hooks/useDocuments";
import { documentService } from "../services/documents";

const MAX_FILE_MB = 10;
const MAX_CUSTOM_FIELDS = 20;
const categories = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];
const blank = { title: "", number: "", category: "Identity", issueDate: "", expiryDate: "", customFields: [] };

export function EditDocument() {
  const { id } = useParams();
  const { document, loading, error } = useDocument(id);
  if (loading || error) return <LoadState error={error} />;
  if (!document) return <DocumentNotFound />;
  return <DocumentForm key={id} document={document} />;
}

export default function DocumentForm({ document }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const nextId = useRef(1);
  const withIds = (fields) => fields.map((field) => ({ ...field, id: nextId.current++ }));
  const [values, setValues] = useState(() => {
    const { title, number, category, issueDate, expiryDate, customFields } = document || blank;
    return { title, number, category, issueDate, expiryDate: expiryDate || "", customFields: customFields.map((field, index) => ({ ...field, id: `saved-${index}` })) };
  });
  const [file, setFile] = useState(null);
  const [filled, setFilled] = useState(false);

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));
  const setFields = (change) => setValues((current) => ({ ...current, customFields: change(current.customFields) }));
  const updateField = (id, key, value) => setFields((fields) => fields.map((field) => (field.id === id ? { ...field, [key]: value } : field)));

  function chooseFile(event) {
    const chosen = event.target.files[0] || null;
    event.target.value = ""; // lets the same file be chosen again
    if (!chosen) return;
    run(async () => {
      if (chosen.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`File is too large (maximum ${MAX_FILE_MB} MB)`);
      setFile(chosen);
      setFilled(false);
    });
  }

  function autoFill() {
    if (!window.confirm("Send this file to Anthropic's Claude AI service to read its details? You can check everything before saving.")) return;
    run(async () => {
      const form = new FormData();
      form.set("file", file);
      form.set("consent", "true");
      const { fields } = await documentService.extract(form);
      const extra = withIds(fields.customFields.filter(({ name, value }) => name.trim() && value.trim()));
      setValues((current) => ({
        title: fields.title || current.title,
        number: fields.number || current.number,
        category: fields.category,
        issueDate: fields.issueDate || current.issueDate,
        expiryDate: fields.expiryDate || current.expiryDate,
        customFields: [...current.customFields, ...extra].slice(0, MAX_CUSTOM_FIELDS),
      }));
      setFilled(true);
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    run(async () => {
      const form = new FormData();
      for (const key of ["title", "number", "category", "issueDate", "expiryDate"]) form.set(key, values[key]);
      form.set("customFields", JSON.stringify(values.customFields.map(({ name, value }) => ({ name, value }))));
      if (file) form.set("file", file);
      const saved = document ? await documentService.update(document.id, form) : await documentService.create(form, params.get("owner") || undefined);
      navigate(`/documents/${saved.document.id}`, { replace: true });
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={document ? "Edit document" : "Add document"} description={document ? "The earlier version is kept in this document's history." : "Files and details are encrypted before they are saved."} />
      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="rounded-3xl border-2 border-dashed border-indigo-200 bg-indigo-50 p-6 text-center dark:border-indigo-800 dark:bg-indigo-950/40">
          <p className="break-all font-semibold text-slate-900 dark:text-white">{file?.name || document?.file?.name || "Add a scan (optional)"}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">PDF, JPG, PNG or WebP, up to {MAX_FILE_MB} MB</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {[[UploadCloud, "Choose file", {}], [Camera, "Take photo", { capture: "environment" }]].map(([Icon, label, extra]) => (
              <label key={label} className="relative inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 py-3 font-semibold text-indigo-700 focus-within:ring-2 focus-within:ring-indigo-500 dark:bg-slate-900 dark:text-indigo-300">
                <Icon size={18} /> {label}
                <input type="file" accept={extra.capture ? "image/*" : ".pdf,.jpg,.jpeg,.png,.webp"} {...extra} onChange={chooseFile} className="sr-only" />
              </label>
            ))}
            {file && user.preferences.aiEnabled && <Button onClick={autoFill} disabled={busy}><Sparkles size={18} /> Fill in from scan</Button>}
          </div>
          {file && !user.preferences.aiEnabled && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Turn on AI features in Settings to fill in the form from a scan.</p>}
        </div>
        {filled && <Notice tone="info">Details were filled in by AI. Please check each one before saving.</Notice>}

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Document Title" required maxLength={120} value={values.title} onChange={set("title")} />
          <Field label="Document Number" required maxLength={80} value={values.number} onChange={set("number")} autoComplete="off" />
          <Field label="Issue Date" type="date" required value={values.issueDate} onChange={set("issueDate")} />
          <Field label="Expiry Date (optional)" type="date" min={values.issueDate || undefined} value={values.expiryDate} onChange={set("expiryDate")} />
          <Field label="Category" as="select" value={values.category} onChange={set("category")}>{categories.map((item) => <option key={item}>{item}</option>)}</Field>
        </div>

        <div className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-800">
          <h2 className="font-bold text-slate-950 dark:text-white">Custom fields</h2>
          {values.customFields.map((field) => (
            <div key={field.id} className="mt-4 flex gap-3">
              <input required maxLength={60} value={field.name} onChange={(event) => updateField(field.id, "name", event.target.value)} aria-label="Field name" placeholder="Field name" className={`min-w-0 ${inputClass}`} />
              <input required maxLength={500} value={field.value} onChange={(event) => updateField(field.id, "value", event.target.value)} aria-label="Field value" placeholder="Field value" className={`min-w-0 ${inputClass}`} />
              <button type="button" onClick={() => setFields((fields) => fields.filter(({ id }) => id !== field.id))} aria-label="Remove field" className="shrink-0 px-2 text-slate-500 hover:text-red-600"><X size={18} /></button>
            </div>
          ))}
          {values.customFields.length < MAX_CUSTOM_FIELDS && (
            <button type="button" onClick={() => { const added = withIds([{ name: "", value: "" }]); setFields((fields) => [...fields, ...added]); }} className="mt-4 inline-flex items-center gap-2 font-semibold text-indigo-600 dark:text-indigo-300"><Plus size={18} /> Add field</button>
          )}
        </div>

        <Notice>{error}</Notice>
        <Button type="submit" disabled={busy}>{busy ? "Please wait..." : "Save Document"}</Button>
      </form>
    </div>
  );
}
