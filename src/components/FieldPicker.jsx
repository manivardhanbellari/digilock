import { Check, FileImage, TriangleAlert } from "lucide-react";

const Tick = ({ checked }) => (
  <span aria-hidden="true" className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${checked ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950"}`}>
    {checked && <Check size={14} strokeWidth={3} />}
  </span>
);

const rowClass = (checked) =>
  `flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition focus-within:ring-4 focus-within:ring-indigo-500/20 ${
    checked
      ? "border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40"
      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:bg-slate-800/50"
  }`;

/**
 * Lets the owner tick exactly which fields (and optionally the file) to share.
 * `value` is { fields: string[], includeFile: boolean }.
 */
export default function FieldPicker({ document, value, onChange }) {
  const names = Object.keys(document.fields);
  const allChosen = names.length > 0 && names.every((name) => value.fields.includes(name));
  const toggle = (name) =>
    onChange({ ...value, fields: value.fields.includes(name) ? value.fields.filter((field) => field !== name) : [...value.fields, name] });
  const count = value.fields.length + (value.includeFile ? 1 : 0);

  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-sm font-medium text-slate-700 dark:text-slate-200">Details to share <span className="font-normal text-slate-500 dark:text-slate-400">({count} chosen)</span></legend>
        <button type="button" onClick={() => onChange({ ...value, fields: allChosen ? [] : names })} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
          {allChosen ? "Clear all" : "Select all"}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {names.map((name) => {
          const checked = value.fields.includes(name);
          return (
            <label key={name} className={rowClass(checked)}>
              <input type="checkbox" checked={checked} onChange={() => toggle(name)} className="sr-only" />
              <Tick checked={checked} />
              <span className="min-w-0 text-sm font-medium text-slate-800 dark:text-slate-100">{name}</span>
            </label>
          );
        })}
      </div>
      {document.file && (
        <label className={rowClass(value.includeFile)}>
          <input type="checkbox" checked={value.includeFile} onChange={() => onChange({ ...value, includeFile: !value.includeFile })} className="sr-only" />
          <Tick checked={value.includeFile} />
          <FileImage size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
          <span className="min-w-0 text-sm">
            <span className="block font-medium text-slate-800 dark:text-slate-100">The whole file, watermarked</span>
            <span className="mt-0.5 flex items-start gap-1 text-amber-700 dark:text-amber-300">
              <TriangleAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              Shows everything printed on it, including details you didn't tick
            </span>
          </span>
        </label>
      )}
    </fieldset>
  );
}
