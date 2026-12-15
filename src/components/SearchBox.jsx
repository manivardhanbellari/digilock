import { Bell, CalendarHeart, FileText, Loader2, Search, Users, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

const MIN_LENGTH = 2;
const typeIcons = { Document: FileText, Family: Users, Reminder: Bell, "Life event": CalendarHeart };

// Reminder and life event details are YYYY-MM-DD dates
const describe = (detail) => (/^\d{4}-\d{2}-\d{2}$/.test(detail) ? new Date(`${detail}T00:00`).toLocaleDateString(undefined, { dateStyle: "medium" }) : detail);

/** Searches documents, family, reminders and life events (GET /search) as you type. */
export default function SearchBox({ placeholder }) {
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [found, setFound] = useState({ query: "", results: [], error: "" });
  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < MIN_LENGTH) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      api
        .get("/search", { params: { q: trimmed } })
        .then(({ results }) => current && setFound({ query: trimmed, results, error: "" }))
        .catch((err) => current && setFound({ query: trimmed, results: [], error: err.message }));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [trimmed]);

  useEffect(() => {
    const close = (event) => !rootRef.current?.contains(event.target) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const searching = trimmed.length >= MIN_LENGTH && found.query !== trimmed;
  const ready = trimmed.length >= MIN_LENGTH && found.query === trimmed;
  const results = ready ? found.results : [];
  const showList = open && trimmed.length >= MIN_LENGTH;

  const go = (result) => {
    setQuery("");
    setOpen(false);
    navigate(result.to);
  };

  function onKeyDown(event) {
    if (event.key === "Escape") {
      setOpen(false);
      if (!open) setQuery("");
    } else if (event.key === "ArrowDown" && results.length) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length) {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter" && showList && results[active]) {
      event.preventDefault();
      go(results[active]);
    }
  }

  return (
    <div ref={rootRef} className="relative order-last w-full md:order-none md:w-auto md:max-w-xl md:flex-1">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm transition focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-400">
        {searching ? <Loader2 size={17} className="shrink-0 animate-spin text-indigo-500" aria-hidden="true" /> : <Search size={17} className="shrink-0 text-slate-400" aria-hidden="true" />}
        <input
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={100}
          className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200">
            <X size={14} />
          </button>
        )}
      </div>
      {showList && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <ul id={listId} role="listbox" aria-label="Search results" className="max-h-96 overflow-y-auto p-2">
            {searching && !ready && <li className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">Searching…</li>}
            {ready && found.error && <li role="alert" className="px-3 py-4 text-sm text-red-600 dark:text-red-400">{found.error}</li>}
            {ready && !found.error && results.length === 0 && (
              <li className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">No matches for “{trimmed}”.</li>
            )}
            {results.map((result, index) => {
              const Icon = typeIcons[result.type] || FileText;
              return (
                <li
                  key={`${result.to}-${index}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onPointerEnter={() => setActive(index)}
                  onClick={() => go(result)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${index === active ? "bg-slate-100 dark:bg-slate-800" : ""}`}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon size={16} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{result.title}</span>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{result.type} · {describe(result.detail)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {ready && results.length > 0 && (
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">Use ↑ ↓ to move, Enter to open, Esc to close</p>
          )}
        </div>
      )}
    </div>
  );
}
