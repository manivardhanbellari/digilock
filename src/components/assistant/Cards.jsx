import { AlertTriangle, BellPlus, CalendarClock, Check, CheckCircle2, ChevronRight, Circle, Eye, EyeOff, FileText, ListChecks, Plus, X, XCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { Badge, Button, buttonClass, inputClass } from "../ui";

const box = "rounded-xl border border-slate-200/70 bg-white p-3 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900";
const statusTone = { Expired: "red", "Expires today": "red", "Expires soon": "amber", Valid: "green", "No expiry": "slate" };
const days = (n) => (n < 0 ? `${-n} days ago` : n === 0 ? "today" : `in ${n} days`);

function DocumentCard({ card, onNavigate }) {
  const [number, setNumber] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The full number comes from the documents API, never from the chat, and family views are logged there
  const reveal = async () => {
    if (number) return setNumber(null);
    setBusy(true);
    setError("");
    try {
      const { document } = await api.get(`/documents/${encodeURIComponent(card.id)}`);
      setNumber(document.number);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={box}>
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"><FileText size={18} /></div>
        <div className="min-w-0 flex-1">
          <Link to={card.to} onClick={onNavigate} className="font-semibold text-slate-900 hover:text-indigo-700 hover:underline dark:text-white dark:hover:text-indigo-300">{card.title}</Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">{card.category}{card.owner ? ` · ${card.owner}'s vault` : ""}</p>
        </div>
        <Badge tone={statusTone[card.status] || "slate"}>{card.status}</Badge>
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        {card.maskedNumber && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">Number</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-200">{number || card.maskedNumber}</dd>
          </>
        )}
        {card.expiryDate && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">Expires</dt>
            <dd className="text-slate-800 dark:text-slate-200">{card.expiryDate} ({days(card.daysLeft)})</dd>
          </>
        )}
      </dl>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Link to={card.to} onClick={onNavigate} className={buttonClass("soft", "sm")}>Open <ChevronRight size={14} /></Link>
        {card.maskedNumber && (
          <Button tone="ghost" size="sm" loading={busy} onClick={reveal} aria-pressed={Boolean(number)}>
            {number ? <EyeOff size={14} /> : <Eye size={14} />} {number ? "Hide number" : "Show number"}
          </Button>
        )}
      </div>
    </div>
  );
}

const stateIcon = {
  have: <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" aria-label="Have it" />,
  expiring: <AlertTriangle size={16} className="text-amber-500" aria-label="Expiring soon" />,
  expired: <XCircle size={16} className="text-red-500" aria-label="Expired" />,
  missing: <XCircle size={16} className="text-slate-400" aria-label="Missing" />,
  step: <Circle size={14} className="text-slate-300 dark:text-slate-600" aria-label="Step" />,
};

function ChecklistCard({ card, onNavigate }) {
  const { ready, total, percent } = card.progress;
  const documents = card.items.filter((item) => item.kind === "document");
  const steps = card.items.filter((item) => item.kind === "step");
  return (
    <div className={box}>
      <div className="flex items-center gap-2">
        <ListChecks size={18} className="text-indigo-600 dark:text-indigo-300" />
        <p className="flex-1 font-semibold text-slate-900 dark:text-white">{card.title}</p>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{ready} of {total} ready</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {documents.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            {stateIcon[item.state]}
            <span className="min-w-0 flex-1">
              <span className={item.state === "missing" ? "text-slate-700 dark:text-slate-300" : "text-slate-900 dark:text-white"}>{item.label}</span>
              {item.optional && <span className="text-xs text-slate-400"> (optional)</span>}
              {item.document && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.document.title}{item.state === "expired" ? " — expired" : ""}</span>}
            </span>
            {item.action && (
              <Link to={item.action.to} onClick={onNavigate} className={buttonClass(item.state === "missing" ? "outline" : "ghost", "sm")}>
                {item.state === "missing" && <Plus size={14} />}
                {item.state === "missing" ? "Add" : item.action.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {steps.length > 0 && (
        <details className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          <summary className="cursor-pointer font-medium">Also remember ({steps.length})</summary>
          <ul className="mt-1 list-disc space-y-1 pl-5">{steps.map((step) => <li key={step.id}>{step.label}</li>)}</ul>
        </details>
      )}
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{card.verifyNote}</p>
      <Link to={`/checklists?goal=${card.slug}`} onClick={onNavigate} className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300">Open the full checklist</Link>
    </div>
  );
}

const GROUPS = ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"];
const todayString = () => new Date().toLocaleDateString("en-CA");

function ReminderCard({ card }) {
  const [values, setValues] = useState({ title: card.title, group: card.group, date: card.date });
  const [state, setState] = useState("proposed");
  const [error, setError] = useState("");
  const confirm = async () => {
    setState("saving");
    setError("");
    try {
      await api.post("/reminders", values);
      setState("saved");
    } catch (err) {
      setError(err.message);
      setState("proposed");
    }
  };
  if (state === "saved") {
    return (
      <div className={`${box} flex items-center gap-2 text-emerald-700 dark:text-emerald-300`} role="status">
        <Check size={16} /> Reminder saved for {values.date}. <Link to="/reminders" className="ml-auto font-medium underline">View</Link>
      </div>
    );
  }
  if (state === "cancelled") return <p className="text-xs text-slate-500 dark:text-slate-400">Reminder not saved.</p>;
  return (
    <div className={box}>
      <div className="flex items-center gap-2">
        <BellPlus size={18} className="text-indigo-600 dark:text-indigo-300" />
        <p className="font-semibold text-slate-900 dark:text-white">New reminder</p>
        <Badge tone="amber" className="ml-auto">Needs your OK</Badge>
      </div>
      <div className="mt-2 space-y-2">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          What
          <input className={`${inputClass} mt-1 py-1.5 text-sm`} value={values.title} maxLength={150} onChange={(e) => setValues({ ...values, title: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            When
            <input type="date" className={`${inputClass} mt-1 py-1.5 text-sm`} min={todayString()} value={values.date} onChange={(e) => setValues({ ...values, date: e.target.value })} />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Type
            <select className={`${inputClass} mt-1 py-1.5 text-sm`} value={values.group} onChange={(e) => setValues({ ...values, group: e.target.value })}>
              {GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
          </label>
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">{error}</p>}
      <div className="mt-3 flex gap-2">
        <Button size="sm" loading={state === "saving"} disabled={!values.title.trim() || !values.date} onClick={confirm}><CalendarClock size={14} /> Confirm</Button>
        <Button size="sm" tone="ghost" onClick={() => setState("cancelled")}><X size={14} /> Cancel</Button>
      </div>
    </div>
  );
}

function LinksCard({ card, onNavigate }) {
  return (
    <div className="flex flex-wrap gap-2">
      {card.items.map((item) => (
        <Link key={item.to} to={item.to} onClick={onNavigate} className={buttonClass("outline", "sm")}>{item.label} <ChevronRight size={14} /></Link>
      ))}
    </div>
  );
}

function ListCard({ card, onNavigate }) {
  return (
    <div className={box}>
      <p className="mb-1.5 font-semibold text-slate-900 dark:text-white">{card.title}</p>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {card.items.map((item, index) => (
          <li key={index}>
            <Link to={item.to} onClick={onNavigate} className="flex items-center gap-2 py-1.5 hover:text-indigo-700 dark:hover:text-indigo-300">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-slate-800 dark:text-slate-200">{item.title}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.detail}</span>
              </span>
              <ChevronRight size={14} className="shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CARDS = { document: DocumentCard, checklist: ChecklistCard, reminder: ReminderCard, links: LinksCard, list: ListCard };

export default function AssistantCards({ cards = [], actions = [], onNavigate }) {
  // Several document cards for the same document (from different tools) show once
  const seen = new Set();
  const unique = cards.filter((card) => {
    const key = card.type === "document" ? `doc:${card.id}` : card.type === "links" ? `links:${card.items.map((i) => i.to).join()}` : null;
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!unique.length && !actions.length) return null;
  return (
    <div className="mt-2 space-y-2">
      {unique.map((card, index) => {
        const Card = CARDS[card.type];
        return Card ? <Card key={index} card={card} onNavigate={onNavigate} /> : null;
      })}
      {actions.filter((a) => a.type === "navigate").map((action) => (
        <Link key={action.to} to={action.to} onClick={onNavigate} className={buttonClass("soft", "sm")}>Open {action.label} <ChevronRight size={14} /></Link>
      ))}
    </div>
  );
}
