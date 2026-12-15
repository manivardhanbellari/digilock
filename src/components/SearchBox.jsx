import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export default function SearchBox({ placeholder }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState({ query: "", results: [], error: "" });
  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      api
        .get("/search", { params: { q: trimmed } })
        .then(({ results }) => active && setFound({ query: trimmed, results, error: "" }))
        .catch((err) => active && setFound({ query: trimmed, results: [], error: err.message }));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmed]);

  const ready = trimmed.length >= 2 && found.query === trimmed;
  return (
    <div className="relative order-last w-full md:order-none md:w-auto md:flex-1" onKeyDown={(event) => event.key === "Escape" && setQuery("")}>
      <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <Search size={18} className="shrink-0 text-slate-400" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={placeholder} placeholder={placeholder} className="w-full bg-transparent text-sm outline-none dark:text-white" />
      </div>
      {ready && (
        <ul className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {found.results.length === 0 && <li className="p-3 text-sm text-slate-500">{found.error || "Nothing found"}</li>}
          {found.results.map((result, index) => (
            <li key={`${result.to}-${index}`}><Link to={result.to} onClick={() => setQuery("")} className="block rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800"><b>{result.title}</b><span className="block text-xs text-slate-500 dark:text-slate-400">{result.type}, {result.detail}</span></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
