import { Link } from "react-router-dom";

const tones = {
  indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900",
  blue: "bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-900",
  amber: "bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900",
  red: "bg-red-50 text-red-600 ring-red-100 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
  pink: "bg-pink-50 text-pink-600 ring-pink-100 dark:bg-pink-950 dark:text-pink-300 dark:ring-pink-900",
};

/** Key number with an icon. Pass `to` to make the whole card a link. */
export default function StatCard({ title, value, hint, icon: Icon, tone = "indigo", to }) {
  const body = (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      {Icon && (
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
  const className = "block rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition dark:border-slate-800 dark:bg-slate-900";
  return to ? (
    <Link to={to} className={`${className} hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:hover:border-indigo-900`}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
