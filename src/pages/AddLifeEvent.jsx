import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Field, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useDocuments } from "../hooks/useDocuments";
import { api } from "../services/api";

const categories = ["identity", "education", "career", "health", "finance", "property", "family", "other"];
const importance = [["small", "Small moment"], ["important", "Important"], ["major", "Major milestone"]];

export default function AddLifeEvent() {
  const navigate = useNavigate();
  const { documents, error: loadError } = useDocuments();
  const { busy, error, run } = useAction();
  const [documentIds, setDocumentIds] = useState([]);
  const toggle = (id) => setDocumentIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  const submit = (event) => {
    const values = formData(event);
    run(async () => {
      await api.post("/life-events", { ...values, documentIds });
      navigate("/life-events");
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Add life event" description="Capture a moment and connect it with your documents." />
      <Card>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <Field label="Event title" name="title" required maxLength={150} />
          <Field label="Date or year" name="date" required pattern="(19|20)\d{2}(-\d{2}-\d{2})?" placeholder="2026 or 2026-05-14" title="A year such as 2026, or a date such as 2026-05-14" />
          <Field label="Description" name="description" as="textarea" rows={4} maxLength={2000} className="md:col-span-2" />
          <Field label="Category" name="category" as="select">{categories.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</Field>
          <Field label="Importance" name="importance" as="select" defaultValue="important">{importance.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Field>
          {documents.length > 0 && (
            <fieldset className="md:col-span-2">
              <legend className="text-sm font-medium">Related documents (optional)</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">{documents.map((doc) => <label key={doc.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-700"><input type="checkbox" checked={documentIds.includes(doc.id)} onChange={() => toggle(doc.id)} /> {doc.title}</label>)}</div>
            </fieldset>
          )}
          <div className="space-y-4 md:col-span-2"><Notice>{error || loadError}</Notice><Button type="submit" disabled={busy}>Save Life Event</Button></div>
        </form>
      </Card>
    </div>
  );
}
