import { Link, useSearchParams } from "react-router-dom";
import LoadState from "../components/LoadState";
import ReminderCard from "../components/ReminderCard";
import { Button, buttonClass, Card, Empty, Field, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";

const groups = ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"];

export default function Reminders() {
  const [params] = useSearchParams();
  const { data, loading, error: loadError, reload } = useLoad("/reminders");
  const { busy, error, run } = useAction();
  if (loading || loadError) return <LoadState error={loadError} />;

  const act = (call) => run(async () => {
    await call();
    reload();
  });
  const add = (event) => {
    const form = event.currentTarget;
    const values = formData(event);
    act(async () => {
      await api.post("/reminders", values);
      form.reset();
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reminders" description="Expiry reminders are created from your documents and emailed 60, 30 and 7 days before." />
      <Notice>{error}</Notice>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {data.reminders.length === 0 && <Empty>Nothing is due. Documents that expire within 90 days appear here.</Empty>}
          {data.reminders.map((reminder) => (
            <div key={reminder.id} className="space-y-2">
              <ReminderCard reminder={reminder} />
              <div className="flex justify-end gap-2">
                {reminder.automatic ? <Link className={buttonClass("soft")} to={`/documents/${reminder.documentId}`}>Open document</Link> : (
                  <>
                    <Button tone="soft" disabled={busy} onClick={() => act(() => api.patch(`/reminders/${reminder.id}`, { done: reminder.status !== "Completed" }))}>{reminder.status === "Completed" ? "Not done" : "Mark done"}</Button>
                    <Button tone="danger" disabled={busy} onClick={() => act(() => api.delete(`/reminders/${reminder.id}`))}>Delete</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <Card title="Add a reminder">
          <form onSubmit={add} className="space-y-4">
            <Field label="Title" name="title" required maxLength={150} defaultValue={params.get("title") || ""} />
            <Field label="Category" name="group" as="select">{groups.map((group) => <option key={group}>{group}</option>)}</Field>
            <Field label="Date" name="date" type="date" required />
            <Button type="submit" disabled={busy}>Add</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
