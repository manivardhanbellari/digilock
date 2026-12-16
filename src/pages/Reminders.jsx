import { AlertTriangle, BellRing, CalendarCheck, CheckCircle2, Clock, ExternalLink, Mail, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import LoadState from "../components/LoadState";
import ReminderCard from "../components/ReminderCard";
import StatCard from "../components/StatCard";
import { Button, buttonClass, EmptyState, Field, IconButton, Modal, Notice, PageHeader, Tabs } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

// Must match GROUPS in backend/routes/reminders.js
const GROUPS = ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"];
const SECTIONS = [
  ["Overdue", "Overdue", "The date has passed", AlertTriangle, "text-red-600 dark:text-red-400"],
  ["Urgent", "Due this week", "Within the next 7 days", Clock, "text-amber-600 dark:text-amber-400"],
  ["Upcoming", "Upcoming", "Later on", CalendarCheck, "text-blue-600 dark:text-blue-400"],
  ["Completed", "Completed", "Marked as done", CheckCircle2, "text-emerald-600 dark:text-emerald-400"],
];

const isoDay = (offsetDays) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function Reminders() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data, loading, error: loadError, reload } = useLoad("/reminders");
  const [filter, setFilter] = useState("all");
  const [source, setSource] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null);
  const adding = params.has("title") || params.get("new") === "1";

  const reminders = useMemo(() => data?.reminders || [], [data]);
  const counts = useMemo(() => Object.fromEntries(SECTIONS.map(([status]) => [status, reminders.filter((r) => r.status === status).length])), [reminders]);
  const visible = reminders.filter((r) => (source === "all" || (source === "automatic") === r.automatic) && (filter === "all" || r.status === filter));

  const openAdd = () => setParams({ new: "1" });
  const closeAdd = () => setParams({}, { replace: true });

  async function act(reminder, action, message) {
    setBusyId(reminder.id);
    try {
      await action();
      toast(message);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }
  const toggleDone = (reminder) => {
    const done = reminder.status !== "Completed";
    act(reminder, () => api.patch(`/reminders/${encodeURIComponent(reminder.id)}`, { done }), done ? "Marked as done" : "Moved back to your list");
  };
  const remove = async (reminder) => {
    const ok = await confirmAction({ title: "Delete this reminder?", message: `"${reminder.title}" will be removed permanently.`, confirmLabel: "Delete", tone: "danger" });
    if (ok) act(reminder, () => api.delete(`/reminders/${encodeURIComponent(reminder.id)}`), "Reminder deleted");
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={BellRing} title="Reminders" description="Document expiries appear here automatically. Add your own for renewals, deadlines and family events.">
        <Button onClick={openAdd}><Plus size={16} /> New reminder</Button>
      </PageHeader>

      {loading || loadError ? (
        <LoadState error={loadError} onRetry={reload} rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard title="Overdue" value={counts.Overdue} icon={AlertTriangle} tone="red" />
            <StatCard title="Due this week" value={counts.Urgent} icon={Clock} tone="amber" />
            <StatCard title="Upcoming" value={counts.Upcoming} icon={CalendarCheck} tone="blue" />
            <StatCard title="Completed" value={counts.Completed} icon={CheckCircle2} tone="emerald" />
          </div>

          {reminders.length === 0 ? (
            <EmptyState
              icon={BellRing}
              image="doctor"
              title="Nothing to remember right now"
              description="Documents that expire within 90 days show up here on their own. You can also add a reminder for anything else, like a health check-up or a vaccination."
              action={<Button onClick={openAdd}><Plus size={16} /> Add a reminder</Button>}
            />
          ) : (
            <>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <Tabs value={filter} onChange={setFilter} tabs={[["all", "All", reminders.length], ...SECTIONS.map(([status, label]) => [status, label, counts[status]])]} />
                <Tabs value={source} onChange={setSource} tabs={[["all", "All sources"], ["automatic", "Document expiry"], ["custom", "My reminders"]]} />
              </div>

              {visible.length === 0 && <EmptyState icon={CheckCircle2} title="Nothing here" description="No reminders match this filter." />}

              {SECTIONS.map(([status, label, hint, Icon, color]) => {
                const items = visible.filter((r) => r.status === status);
                if (!items.length) return null;
                return (
                  <section key={status} aria-labelledby={`section-${status}`} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Icon size={18} className={color} />
                      <h2 id={`section-${status}`} className="font-semibold text-slate-900 dark:text-white">{label}</h2>
                      <span className="text-sm text-slate-500 dark:text-slate-400">· {hint}</span>
                    </div>
                    {items.map((reminder) => (
                      <ReminderCard key={reminder.id} reminder={reminder}>
                        {reminder.automatic ? (
                          <Link className={buttonClass("outline", "sm")} to={`/documents/${reminder.documentId}`}><ExternalLink size={14} /> Open document</Link>
                        ) : (
                          <>
                            <Button size="sm" tone={reminder.status === "Completed" ? "outline" : "soft"} loading={busyId === reminder.id} disabled={Boolean(busyId)} onClick={() => toggleDone(reminder)}>
                              {reminder.status === "Completed" ? <><RotateCcw size={14} /> Undo</> : <><CheckCircle2 size={14} /> Mark done</>}
                            </Button>
                            <IconButton label={`Edit ${reminder.title}`} disabled={Boolean(busyId)} onClick={() => setEditing(reminder)} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300">
                              <Pencil size={16} />
                            </IconButton>
                            <IconButton label={`Delete ${reminder.title}`} disabled={Boolean(busyId)} onClick={() => remove(reminder)} className="text-slate-400 hover:text-red-600 dark:hover:text-red-400">
                              <Trash2 size={16} />
                            </IconButton>
                          </>
                        )}
                      </ReminderCard>
                    ))}
                  </section>
                );
              })}
            </>
          )}

          <Notice tone="info" className="flex items-start gap-3">
            <Mail size={18} className="mt-0.5 shrink-0" />
            <span>
              Expiry reminders appear 90 days before a document expires.{" "}
              {user?.preferences?.reminderEmails
                ? "You'll also get an email 60, 30 and 7 days before."
                : "Reminder emails are turned off."}{" "}
              <Link to="/settings#notifications" className="font-semibold underline underline-offset-2">Change email settings</Link>
            </span>
          </Notice>
        </>
      )}

      {adding && <ReminderForm initialTitle={params.get("title") || ""} onClose={closeAdd} onSaved={() => { closeAdd(); reload(); }} />}
      {editing && <ReminderForm reminder={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}

/** Adds a reminder, or edits `reminder` (a custom one) when given. */
function ReminderForm({ reminder, initialTitle = "", onClose, onSaved }) {
  const { busy, error, run } = useAction();
  const [date, setDate] = useState(reminder?.date || "");
  const submit = (event) => {
    event.preventDefault();
    const { title, group } = Object.fromEntries(new FormData(event.currentTarget));
    const body = { title: title.trim(), group, date };
    run(async () => {
      if (reminder) await api.patch(`/reminders/${encodeURIComponent(reminder.id)}`, body);
      else await api.post("/reminders", body);
      toast(reminder ? "Reminder updated" : "Reminder added");
      onSaved();
    });
  };
  const quick = [["Tomorrow", 1], ["In a week", 7], ["In a month", 30], ["In 3 months", 90]];

  return (
    <Modal
      title={reminder ? "Edit reminder" : "New reminder"}
      description={reminder ? "Fix the wording, change the type or move the date." : "We'll show it here with a countdown until you mark it done."}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="What should we remind you about?" name="title" required maxLength={150} defaultValue={reminder?.title ?? initialTitle} placeholder="For example: Renew car insurance" autoFocus />
        <Field label="Type" name="group" as="select" defaultValue={reminder?.group ?? (/renew/i.test(initialTitle) ? "Renewal" : GROUPS[0])}>
          {GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
        </Field>
        <div>
          <Field label="Date" type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">
            {quick.map(([label, days]) => {
              const value = isoDay(days);
              return (
                <button key={label} type="button" onClick={() => setDate(value)} aria-pressed={date === value} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${date === value ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button tone="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{reminder ? "Save changes" : "Add reminder"}</Button>
        </div>
      </form>
    </Modal>
  );
}
