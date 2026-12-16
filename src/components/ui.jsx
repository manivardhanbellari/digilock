/* eslint-disable react-refresh/only-export-components */
import { Check, Copy, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "../lib/dialogs";
import Photo from "./landing/Photo";

// ---------------------------------------------------------------------------
// Design tokens. Pages should build on these instead of inventing new styles.
//   Surfaces: white / slate-900 cards on slate-50 / slate-950 page
//   Primary: indigo-600. Radius: rounded-xl controls, rounded-2xl cards.
// ---------------------------------------------------------------------------

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-500/15 dark:aria-[invalid=true]:border-red-500";

const tones = {
  primary: "bg-indigo-600 bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/10 hover:from-indigo-600 hover:to-indigo-700 hover:shadow-lg hover:shadow-indigo-600/30 focus-visible:ring-indigo-500/40",
  soft: "bg-slate-100 text-slate-700 hover:bg-slate-200 focus-visible:ring-slate-400/40 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
  outline: "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:ring-slate-400/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800",
  ghost: "text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-400/40 dark:text-slate-300 dark:hover:bg-slate-800",
  danger: "bg-red-50 text-red-700 hover:bg-red-100 focus-visible:ring-red-500/40 dark:bg-red-950/60 dark:text-red-200 dark:hover:bg-red-900",
  solidDanger: "bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-500/40",
  success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-500/40",
};
const sizes = {
  sm: "gap-1.5 rounded-lg px-3 py-1.5 text-sm",
  md: "gap-2 rounded-xl px-4 py-2.5 text-sm",
  lg: "gap-2 rounded-xl px-5 py-3 text-base",
};

/** Class string for a button-styled element (also used on <Link>). */
export const buttonClass = (tone = "primary", size = "md") =>
  `inline-flex items-center justify-center font-semibold transition duration-200 outline-none active:scale-[0.98] focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-50 ${sizes[size]} ${tones[tone]}`;

/** @param {{ tone?: keyof tones, size?: "sm"|"md"|"lg", loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>} props */
export function Button({ tone, size, loading = false, className = "", type = "button", disabled, children, ...props }) {
  return (
    <button type={type} className={`${buttonClass(tone, size)} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Round icon-only button. `label` is required for screen readers. */
export function IconButton({ label, tone = "ghost", className = "", children, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition outline-none focus-visible:ring-4 disabled:opacity-50 ${tones[tone]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, as: Control = "input", hint, className = "", children, ...props }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 dark:text-slate-200 ${className}`}>
      {label}
      {props.required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
      <Control className={`mt-1.5 ${inputClass}`} {...props}>{children}</Control>
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

export function Card({ title, description, action, children, className = "", padded = true }) {
  return (
    <section className={`rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04),0_8px_24px_-12px_rgb(15_23_42/0.08)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none ${padded ? "p-5 sm:p-6" : ""} ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, description, icon: Icon, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && (
          <div className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 text-indigo-600 ring-1 ring-indigo-100 sm:grid dark:from-indigo-500/15 dark:to-sky-500/10 dark:text-indigo-300 dark:ring-indigo-900">
            <Icon size={22} />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">{title}</h1>
          {description && <p className="mt-1 text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const noticeTones = {
  error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-100",
};
export function Notice({ tone = "error", children, className = "" }) {
  if (!children) return null;
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border p-4 text-sm font-medium ${noticeTones[tone]} ${className}`}>{children}</div>;
}

const badgeTones = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:ring-indigo-900",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900",
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900",
  red: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900",
  blue: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-900",
  pink: "bg-pink-50 text-pink-700 ring-pink-200 dark:bg-pink-950 dark:text-pink-200 dark:ring-pink-900",
  purple: "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-950 dark:text-purple-200 dark:ring-purple-900",
};
/** Small status pill. */
export function Badge({ tone = "slate", icon: Icon, children, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badgeTones[tone]} ${className}`}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Badge tone for a document status string from getStatus(). */
export const statusTone = (status = "") =>
  status === "Expired" ? "red" : status.startsWith("Expire") ? "amber" : status === "Current" ? "green" : "slate";

export function Spinner({ size = 20, className = "", label = "Loading" }) {
  return <Loader2 size={size} className={`animate-spin text-indigo-600 dark:text-indigo-400 ${className}`} role="status" aria-label={label} />;
}

/** Grey placeholder block shown while content loads. */
export function Skeleton({ className = "h-4 w-full" }) {
  return <div className={`shimmer rounded-lg bg-slate-200/70 dark:bg-slate-800 ${className}`} aria-hidden="true" />;
}

/** Placeholder for a list of cards while loading. */
export function SkeletonList({ rows = 3 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Rich empty state with an optional icon and call to action. */
/** `image` (optional): a photo name from public/images, or up to three names shown as an avatar group. */
export function EmptyState({ icon: Icon, image, title, description, action, className = "" }) {
  const images = image ? [].concat(image).slice(0, 3) : [];
  const big = images.length === 1;
  return (
    <div className={`flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/40 ${className}`}>
      {images.length > 0 ? (
        <div className="relative mb-5 flex" aria-hidden="true">
          {images.map((name, i) => (
            <span key={name} className={`${big ? "h-24 w-24" : "h-16 w-16"} ${i ? "-ml-4" : ""} overflow-hidden rounded-full bg-slate-100 shadow-md ring-4 ring-white dark:bg-slate-800 dark:ring-slate-900`}>
              <Photo name={name} alt="" sizes="96px" />
            </span>
          ))}
          {Icon && (
            <span className="absolute -bottom-1 -right-2 grid h-9 w-9 place-items-center rounded-full bg-indigo-600 text-white shadow-md ring-4 ring-white dark:ring-slate-900">
              <Icon size={16} />
            </span>
          )}
        </div>
      ) : Icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 text-indigo-500 ring-1 ring-indigo-100 dark:from-indigo-500/15 dark:to-sky-500/10 dark:text-indigo-300 dark:ring-white/10">
          <Icon size={26} />
        </div>
      )}
      {title && <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>}
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Simple empty message. Prefer EmptyState for new code. */
export function Empty({ children }) {
  return <EmptyState description={children} />;
}

/** Segmented tabs. `tabs` is [[value, label, count?], ...]. */
export function Tabs({ tabs, value, onChange, className = "" }) {
  return (
    <div role="tablist" className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80 ${className}`}>
      {tabs.map(([key, label, count]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
            value === key ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          {label}
          {count != null && <span className={`rounded-full px-1.5 text-xs ${value === key ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200" : "bg-slate-200 dark:bg-slate-700"}`}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Modal({ title, description, onClose, children, size = "md" }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal(); // keeps keyboard focus inside and closes on Escape
    return () => dialog.close();
  }, []);
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" };
  return (
    <dialog
      ref={ref}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={title}
      className={`animate-dialog m-auto max-h-[90vh] w-[calc(100%-2rem)] ${widths[size]} overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100`}
    >
      <div className="p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
            {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          <IconButton label="Close" tone="soft" onClick={onClose}><X size={18} /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function CopyLink({ link }) {
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);
  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => { setCopied(true); toast("Link copied"); setTimeout(() => setCopied(false), 2000); },
      () => { inputRef.current.select(); toast("Press Ctrl+C to copy", "info"); },
    );
  return (
    <div className="flex gap-2">
      <input ref={inputRef} readOnly value={link} aria-label="Link" onFocus={(event) => event.target.select()} className={`min-w-0 font-mono text-sm ${inputClass}`} />
      <Button tone="outline" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy"}</Button>
    </div>
  );
}

export const formatTime = (value) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
export const formatDate = (value) => (value ? new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" }) : "");
export const formData = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};

export const DURATIONS = [[10, "10 minutes"], [60, "1 hour"], [1440, "1 day"], [10080, "7 days"], [43200, "30 days"], [129600, "90 days"]];
export const durationLabel = (minutes) => DURATIONS.find(([value]) => value === minutes)?.[1] || `${minutes} minutes`;
export const DurationOptions = () => DURATIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>);
