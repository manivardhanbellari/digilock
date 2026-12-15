/** A titled settings block. `id` is the anchor the section nav links to. */
export function Section({ id, icon: Icon, title, description, tone = "indigo", children }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900",
    red: "bg-red-50 text-red-600 ring-red-100 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
  };
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-24 rounded-2xl border bg-white shadow-sm dark:bg-slate-900 ${tone === "red" ? "border-red-200 dark:border-red-900/70" : "border-slate-200/70 dark:border-slate-800"}`}
    >
      <header className="flex items-start gap-3 border-b border-slate-100 p-5 sm:px-6 dark:border-slate-800">
        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${tones[tone]}`}><Icon size={19} /></div>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
      </header>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">{children}</div>
    </section>
  );
}

/** One row inside a Section: label on the left, control on the right (stacks on phones). */
export function Row({ title, description, children, stack = false }) {
  return (
    <div className={`flex gap-4 p-5 sm:px-6 ${stack ? "flex-col" : "flex-col sm:flex-row sm:items-center sm:justify-between"}`}>
      <div className="min-w-0 sm:max-w-md">
        <p className="font-medium text-slate-900 dark:text-white">{title}</p>
        {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {children && <div className={stack ? "" : "shrink-0"}>{children}</div>}
    </div>
  );
}

/** Accessible on/off switch. */
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 disabled:cursor-wait disabled:opacity-60 ${checked ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

/** Segmented choice between a few options: [[value, label, Icon?], ...]. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
      {options.map(([key, text, Icon]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
            value === key ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          {Icon && <Icon size={15} />}
          {text}
        </button>
      ))}
    </div>
  );
}
