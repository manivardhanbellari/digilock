import { ArrowRight, CheckCircle2, ChevronRight, Circle } from "lucide-react";
import { Link } from "react-router-dom";
import LoadState from "../LoadState";
import { Badge, Card } from "../ui";

const iconTones = {
  indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300",
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300",
  red: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300",
  pink: "bg-pink-50 text-pink-600 dark:bg-pink-950 dark:text-pink-300",
  purple: "bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

/** Small rounded square holding an icon. */
export function IconTile({ icon: Icon, tone = "indigo", size = "md" }) {
  const box = size === "sm" ? "h-9 w-9 rounded-lg" : "h-10 w-10 rounded-xl";
  return (
    <span className={`grid shrink-0 place-items-center ${box} ${iconTones[tone]}`}>
      <Icon size={size === "sm" ? 16 : 18} aria-hidden="true" />
    </span>
  );
}

/** "View all" link placed in a card header. */
export function CardLink({ to, children = "View all" }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60">
      {children} <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

/**
 * A dashboard card that shows a skeleton while loading, an error with retry,
 * an empty message, or its list.
 */
export function SectionCard({ title, description, action, loading, error, onRetry, rows = 3, empty, isEmpty, children, className = "" }) {
  let body = children;
  if (error) body = <LoadState error={error} onRetry={onRetry} />;
  else if (loading) body = <RowSkeleton rows={rows} />;
  else if (isEmpty) body = empty;
  return (
    <Card title={title} description={description} action={action} className={`flex flex-col ${className}`}>
      {body}
    </Card>
  );
}

function RowSkeleton({ rows }) {
  return (
    <ul className="space-y-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center gap-3">
          <span className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800" />
          <span className="flex-1 space-y-2">
            <span className="block h-3.5 w-2/5 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
            <span className="block h-3 w-3/5 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Compact empty message for inside a dashboard card. */
export function MiniEmpty({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-800">
      {Icon && <IconTile icon={Icon} tone="slate" />}
      <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** One linked row: icon, title, detail and an optional badge. */
export function ListRow({ to, icon, tone, title, detail, badge, badgeTone = "slate", aside }) {
  return (
    <li>
      <Link to={to} className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
        {aside || <IconTile icon={icon} tone={tone} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
          {detail && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>}
        </span>
        {badge && <Badge tone={badgeTone} className="hidden sm:inline-flex">{badge}</Badge>}
        <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-slate-600" aria-hidden="true" />
      </Link>
    </li>
  );
}

/** Checklist row for the account protection card. */
export function CheckRow({ done, title, detail, to, cta }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      {done ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-500" aria-label="Done" /> : <Circle size={20} className="mt-0.5 shrink-0 text-slate-300 dark:text-slate-600" aria-label="Not done" />}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${done ? "text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"}`}>{title}</p>
        {detail && <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>}
      </div>
      {!done && to && (
        <Link to={to} className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60">
          {cta}
        </Link>
      )}
    </li>
  );
}

/** Square shortcut tile used in the quick actions grid. */
export function ActionTile({ to, icon, tone, label }) {
  return (
    <Link
      to={to}
      className="flex flex-col items-start gap-3 rounded-xl border border-slate-200/70 p-3 text-sm font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:text-slate-100 dark:hover:border-indigo-900"
    >
      <IconTile icon={icon} tone={tone} size="sm" />
      {label}
    </Link>
  );
}

/** Date shown as a small calendar leaf (month over day). */
export function DateLeaf({ date, tone = "slate" }) {
  const [year, month, day] = String(date).split("-").map(Number);
  const value = new Date(year, (month || 1) - 1, day || 1);
  const tones = {
    red: "border-red-200 text-red-700 dark:border-red-900 dark:text-red-300",
    amber: "border-amber-200 text-amber-700 dark:border-amber-900 dark:text-amber-300",
    slate: "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200",
  };
  return (
    <span className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border bg-white leading-none dark:bg-slate-900 ${tones[tone]}`}>
      <span className="text-[10px] font-semibold uppercase">{value.toLocaleDateString(undefined, { month: "short" })}</span>
      <span className="mt-0.5 text-sm font-bold">{day || "–"}</span>
    </span>
  );
}
