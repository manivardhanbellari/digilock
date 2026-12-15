export default function FieldPicker({ document, value, onChange }) {
  const toggle = (name) =>
    onChange({ ...value, fields: value.fields.includes(name) ? value.fields.filter((field) => field !== name) : [...value.fields, name] });
  const rowClass = "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 font-medium dark:border-slate-700";
  return (
    <div className="grid gap-3">
      {Object.keys(document.fields).map((name) => (
        <label key={name} className={rowClass}>{name}<input type="checkbox" checked={value.fields.includes(name)} onChange={() => toggle(name)} className="h-5 w-5 accent-indigo-600" /></label>
      ))}
      {document.file && (
        <label className={rowClass}>
          <span>The whole file, watermarked<span className="block text-sm font-normal text-amber-700 dark:text-amber-300">Shows everything printed on it, including hidden fields</span></span>
          <input type="checkbox" checked={value.includeFile} onChange={() => onChange({ ...value, includeFile: !value.includeFile })} className="h-5 w-5 shrink-0 accent-indigo-600" />
        </label>
      )}
    </div>
  );
}
