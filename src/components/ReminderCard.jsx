import { AlertTriangle, Baby, CalendarClock, CheckCircle2, ClipboardEdit, FileClock, PartyPopper, RefreshCw } from "lucide-react";
import { Badge } from "./ui";

const groupIcons = {
  Expiry: FileClock, Renewal: RefreshCw, Correction: ClipboardEdit, "Application Deadline": CalendarClock, "Child Vaccination": Baby, "Personal Event": PartyPopper,
};
const statusStyles = {
  Overdue: { badge: "red", tile: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300", icon: AlertTriangle },
  Urgent: { badge: "amber", tile: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300" },
  Upcoming: { badge: "blue", tile: "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300" },
  Completed: { badge: "green", tile: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300", icon: CheckCircle2 },
};

/** Whole days from today to a YYYY-MM-DD date, using the local calendar. */
function daysFromToday(date, now = new Date()) {
  const [year, month, day] = date.split("-").map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

function relativeDay(date) {
  const days = daysFromToday(date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

const formatDay = (date) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

/** One reminder. Pass `children` to show actions on the right. */
export default function ReminderCard({ reminder, children }) {
  const style = statusStyles[reminder.status] || statusStyles.Upcoming;
  const Icon = groupIcons[reminder.group] || CalendarClock;
  const done = reminder.status === "Completed";
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition dark:border-slate-800 dark:bg-slate-900 ${done ? "opacity-75" : ""}`}>
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${style.tile}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <p className={`font-semibold text-slate-900 dark:text-white ${done ? "line-through decoration-slate-400" : ""}`}>{reminder.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-slate-500 dark:text-slate-400">
          <span>{reminder.group === "Expiry" ? "Document expiry" : reminder.group}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={reminder.date}>{formatDay(reminder.date)}</time>
          {!done && <span className="font-medium text-slate-600 dark:text-slate-300">({relativeDay(reminder.date)})</span>}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {reminder.automatic && <Badge tone="purple">Automatic</Badge>}
        <Badge tone={style.badge} icon={style.icon}>{reminder.status}</Badge>
        {children}
      </div>
    </div>
  );
}
