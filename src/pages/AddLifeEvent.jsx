import { ArrowLeft, Check, FileText, Milestone, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IMPORTANCE, LIFE_CATEGORIES } from "../components/life/categories";
import { Button, buttonClass, Card, Field, formData, inputClass, Notice, PageHeader, Skeleton, Tabs } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useDocuments } from "../hooks/useDocuments";
import { toast } from "../lib/dialogs";
import { api } from "../services/api";

const MAX_DOCUMENTS = 20;
const thisYear = new Date().getFullYear();

export default function AddLifeEvent() {
  const navigate = useNavigate();
  const { documents, loading, error: loadError } = useDocuments();
  const { busy, error, run } = useAction();
  const [precision, setPrecision] = useState("date");
  const [category, setCategory] = useState("identity");
  const [importance, setImportance] = useState("important");
  const [documentIds, setDocumentIds] = useState([]);
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return words ? documents.filter((doc) => `${doc.title} ${doc.category}`.toLowerCase().includes(words)) : documents;
  }, [documents, query]);

  const toggle = (id) =>
    setDocumentIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : ids.length >= MAX_DOCUMENTS ? ids : [...ids, id]));

  const submit = (event) => {
    const { title, description, date } = formData(event);
    run(async () => {
      await api.post("/life-events", { title: title.trim(), description: description.trim(), date, category, importance, documentIds });
      toast("Life event added to your roadmap");
      navigate("/life-events");
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/life-events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300">
        <ArrowLeft size={16} /> Back to roadmap
      </Link>
      <PageHeader icon={Milestone} title="Add a life event" description="Capture a moment and connect it with the documents that prove it." />

      <form onSubmit={submit} className="space-y-6">
        <Card title="What happened?">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Title" name="title" required maxLength={150} placeholder="For example: Graduated from college" className="md:col-span-2" />
            <div className="md:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">When<span className="ml-0.5 text-red-500" aria-hidden="true">*</span></span>
                <Tabs value={precision} onChange={setPrecision} tabs={[["date", "Exact date"], ["year", "Year only"]]} />
              </div>
              {precision === "date" ? (
                <input key="date" name="date" type="date" required min="1900-01-01" max="2099-12-31" aria-label="Date" className={inputClass} />
              ) : (
                <input key="year" name="date" type="number" required min={1900} max={2099} step={1} defaultValue={thisYear} aria-label="Year" className={inputClass} />
              )}
            </div>
            <Field label="Description" name="description" as="textarea" rows={4} maxLength={2000} placeholder="Optional: what made this moment matter?" className="md:col-span-2" />
          </div>
        </Card>

        <Card title="Category and importance">
          <fieldset>
            <legend className="text-sm font-medium text-slate-700 dark:text-slate-200">Category</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LIFE_CATEGORIES.map(({ id, label, icon: Icon, chip }) => (
                <label key={id} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-sm font-semibold transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-indigo-500/20 ${category === id ? "border-indigo-500 bg-indigo-50/60 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100" : "border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600"}`}>
                  <input type="radio" name="category" value={id} checked={category === id} onChange={() => setCategory(id)} className="sr-only" />
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 ${chip}`}><Icon size={16} /></span>
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-slate-700 dark:text-slate-200">Importance</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {IMPORTANCE.map(({ id, label, hint }) => (
                <label key={id} className={`cursor-pointer rounded-xl border p-3 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-indigo-500/20 ${importance === id ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/50" : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"}`}>
                  <input type="radio" name="importance" value={id} checked={importance === id} onChange={() => setImportance(id)} className="sr-only" />
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">{label}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </Card>

        <Card title="Related documents" description={`Optional. Link up to ${MAX_DOCUMENTS} documents from your vault.`} action={documentIds.length > 0 && <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{documentIds.length} selected</span>}>
          {loading ? (
            <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
          ) : loadError ? (
            <Notice>{`Your documents could not be loaded, so none can be linked right now. ${loadError}`}</Notice>
          ) : documents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">You have no documents yet. <Link to="/documents/add" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Upload one</Link> and link it later by adding another event.</p>
          ) : (
            <>
              {documents.length > 6 && (
                <div className="relative mb-3">
                  <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your documents" aria-label="Search your documents" className={`${inputClass} pl-10`} />
                </div>
              )}
              <div className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
                {shown.map((doc) => {
                  const checked = documentIds.includes(doc.id);
                  return (
                    <label key={doc.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-indigo-500/20 ${checked ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/50" : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggle(doc.id)} className="sr-only" disabled={!checked && documentIds.length >= MAX_DOCUMENTS} />
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${checked ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>{checked ? <Check size={16} /> : <FileText size={16} />}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{doc.title}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{doc.category}</span>
                      </span>
                    </label>
                  );
                })}
                {shown.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No documents match "{query}".</p>}
              </div>
            </>
          )}
        </Card>

        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to="/life-events" className={buttonClass("outline")}>Cancel</Link>
          <Button type="submit" loading={busy}>Save life event</Button>
        </div>
      </form>
    </div>
  );
}
