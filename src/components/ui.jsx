/* eslint-disable react-refresh/only-export-components */
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

export const inputClass = "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

const tones = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700",
  soft: "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
  danger: "bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900",
};
export const buttonClass = (tone = "primary") =>
  `inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 font-semibold transition disabled:opacity-50 ${tones[tone]}`;

export function Button({ tone, className = "", type = "button", ...props }) {
  return <button type={type} className={`${buttonClass(tone)} ${className}`} {...props} />;
}

export function Field({ label, as: Control = "input", hint, className = "", ...props }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 dark:text-slate-200 ${className}`}>
      {label}
      <Control className={`mt-2 ${inputClass}`} {...props} />
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

export function Card({ title, children, className = "" }) {
  return (
    <section className={`rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}>
      {title && <h2 className="mb-4 text-xl font-bold text-slate-950 dark:text-white">{title}</h2>}
      {children}
    </section>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-3xl font-bold text-slate-950 dark:text-white">{title}</h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {children}
    </div>
  );
}

const noticeTones = {
  error: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
  info: "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
};
export function Notice({ tone = "error", children, className = "" }) {
  if (!children) return null;
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl p-4 font-medium ${noticeTones[tone]} ${className}`}>{children}</div>;
}

export function Empty({ children }) {
  return <p className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400">{children}</p>;
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal(); // keeps keyboard focus inside and closes on Escape
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-label={title} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-slate-900 dark:text-slate-100">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-xl font-bold text-slate-950 dark:text-white">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"><X size={18} /></button>
      </div>
      {children}
    </dialog>
  );
}

export function CopyLink({ link }) {
  return (
    <div className="flex gap-2">
      <input readOnly value={link} aria-label="Link" onFocus={(event) => event.target.select()} className={`min-w-0 ${inputClass}`} />
      <Button tone="soft" onClick={(event) => { const button = event.currentTarget; navigator.clipboard.writeText(link).then(() => { button.textContent = "Copied"; }, () => { button.textContent = "Press Ctrl+C"; button.previousSibling.select(); }); }}>Copy</Button>
    </div>
  );
}

export const formatTime = (value) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
export const formData = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};

export const DURATIONS = [[10, "10 minutes"], [60, "1 hour"], [1440, "1 day"], [10080, "7 days"], [43200, "30 days"], [129600, "90 days"]];
export const durationLabel = (minutes) => DURATIONS.find(([value]) => value === minutes)?.[1] || `${minutes} minutes`;
export const DurationOptions = () => DURATIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>);
