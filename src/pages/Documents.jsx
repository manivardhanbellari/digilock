import { AlertTriangle, CalendarClock, FileText, FolderOpen, LayoutGrid, List, Network, Plus, Search, SearchX, Users, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DocumentCard from "../components/DocumentCard";
import { canAdd, CATEGORIES, ROLE_LABELS } from "../components/documents/categories";
import LoadState from "../components/LoadState";
import StatCard from "../components/StatCard";
import { Badge, buttonClass, EmptyState, IconButton, inputClass, Notice, PageHeader, Skeleton, Tabs } from "../components/ui";
import { useDocuments } from "../hooks/useDocuments";
import { useLoad } from "../hooks/useLoad";
import { daysUntil } from "../services/documents";

const VIEW_KEY = "diginest-documents-view";
const SORTS = [
  ["newest", "Newest first"],
  ["title", "Title A to Z"],
  ["expiry", "Expiring first"],
];
const EXPIRY_FILTERS = [
  ["all", "Any expiry"],
  ["soon", "Expiring within 60 days"],
  ["expired", "Expired"],
  ["none", "No expiry date"],
];

const isExpiringSoon = (doc) => doc.status.startsWith("Expires");
const matchesExpiry = (doc, expiry) =>
  expiry === "soon" ? isExpiringSoon(doc) : expiry === "expired" ? doc.status === "Expired" : expiry === "none" ? !doc.expiryDate : true;

function sortDocuments(documents, sort) {
  if (sort === "title") return [...documents].sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "expiry") {
    const key = (doc) => (doc.expiryDate ? daysUntil(doc.expiryDate) : Infinity);
    return [...documents].sort((a, b) => key(a) - key(b));
  }
  return documents; // the server already sends newest first
}

/** Everyone whose documents this user may open: family groups joined and open emergency access. */
function useVaults() {
  const { data: family } = useLoad("/family");
  const { data: emergency } = useLoad("/emergency");
  return useMemo(() => {
    const vaults = (family?.joined || []).map((link) => ({ ownerId: String(link.ownerId), name: link.owner?.name || "Family member", detail: link.relation, role: link.role }));
    for (const item of emergency?.trustedBy || []) {
      if (item.status === "Open" && !vaults.some((vault) => vault.ownerId === String(item.ownerId))) {
        vaults.push({ ownerId: String(item.ownerId), name: item.owner?.name || "Emergency access", detail: "Emergency access", role: "view" });
      }
    }
    return vaults;
  }, [family, emergency]);
}

export default function Documents() {
  const [params, setParams] = useSearchParams();
  const owner = params.get("owner") || "";
  const expiry = params.get("expiry") || "all";
  const category = params.get("category") || "All";
  const sort = params.get("sort") || "newest";
  const query = params.get("q") || "";
  const [layout, setLayout] = useState(() => localStorage.getItem(VIEW_KEY) || "grid");
  const { documents, loading, error, reload } = useDocuments(owner);
  const vaults = useVaults();
  const vault = vaults.find((item) => item.ownerId === owner);
  const role = owner ? documents[0]?.role || vault?.role || "view" : "owner";

  const setParam = (key, value, replace = false) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value && value !== "all" && value !== "All" && !(key === "sort" && value === "newest")) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace });
  const withParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    return `?${next}`;
  };
  const chooseLayout = (value) => {
    setLayout(value);
    localStorage.setItem(VIEW_KEY, value);
  };

  const counts = useMemo(() => {
    const byCategory = Object.fromEntries(CATEGORIES.map((name) => [name, 0]));
    for (const doc of documents) byCategory[doc.category] = (byCategory[doc.category] || 0) + 1;
    return {
      byCategory,
      soon: documents.filter(isExpiringSoon).length,
      expired: documents.filter((doc) => doc.status === "Expired").length,
      files: documents.filter((doc) => doc.file).length,
    };
  }, [documents]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = (doc) =>
      !needle ||
      [doc.title, doc.category, ...doc.customFields.flatMap(({ name, value }) => [name, value])].some((value) => value.toLowerCase().includes(needle));
    return sortDocuments(
      documents.filter((doc) => (category === "All" || doc.category === category) && matchesExpiry(doc, expiry) && matches(doc)),
      sort,
    );
  }, [category, documents, expiry, query, sort]);

  const addLink = owner ? `/documents/add?owner=${encodeURIComponent(owner)}` : "/documents/add";
  const filtersActive = category !== "All" || expiry !== "all" || query;
  const clearFilters = () => setParams(owner ? { owner } : {});
  const tabs = [["All", "All", documents.length], ...CATEGORIES.filter((name) => counts.byCategory[name] || name === category).map((name) => [name, name, counts.byCategory[name]])];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FolderOpen}
        title={vault ? `${vault.name}'s documents` : "Documents"}
        description={vault ? `${vault.detail}. Your access: ${ROLE_LABELS[role]}. The owner can see what you open.` : "Your private records, encrypted and organised by category."}
      >
        <Link to="/mindmap" className={buttonClass("outline")}><Network size={18} /> Mindmap</Link>
        {canAdd(role) && <Link to={addLink} className={buttonClass()}><Plus size={18} /> Add document</Link>}
      </PageHeader>

      {vaults.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Whose documents">
          <Users size={16} className="text-slate-400" aria-hidden="true" />
          {[{ ownerId: "", name: "My documents" }, ...vaults].map((item) => (
            <button
              key={item.ownerId || "me"}
              type="button"
              aria-pressed={owner === item.ownerId}
              onClick={() => setParams(item.ownerId ? { owner: item.ownerId } : {})}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition ${
                owner === item.ownerId
                  ? "bg-indigo-600 text-white ring-indigo-600"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
      {owner && !vault && !loading && !error && <Notice tone="info">You're viewing documents someone shared with you.</Notice>}

      {loading || error ? (
        error ? <LoadState error={error} onRetry={reload} /> : <LoadingGrid />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard title="Total" value={documents.length} icon={FileText} to={withParam("expiry", "")} />
            <StatCard title="Expiring soon" value={counts.soon} hint="Within 60 days" icon={CalendarClock} tone="amber" to={withParam("expiry", "soon")} />
            <StatCard title="Expired" value={counts.expired} icon={AlertTriangle} tone="red" to={withParam("expiry", "expired")} />
            <StatCard title="With a file" value={counts.files} hint={`${documents.length - counts.files} without`} icon={FolderOpen} tone="emerald" />
          </div>

          <section className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900" aria-label="Filters">
            <div className="flex flex-col gap-3 md:flex-row">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search these documents</span>
                <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setParam("q", event.target.value, true)}
                  placeholder="Search by title, category or detail"
                  className={`${inputClass} pl-10`}
                />
              </label>
              <div className="grid grid-cols-2 gap-3 sm:flex">
                <select aria-label="Expiry" value={expiry} onChange={(event) => setParam("expiry", event.target.value)} className={`${inputClass} sm:w-auto`}>
                  {EXPIRY_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <select aria-label="Sort" value={sort} onChange={(event) => setParam("sort", event.target.value)} className={`${inputClass} sm:w-auto`}>
                  {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="hidden gap-1 rounded-xl bg-slate-100 p-1 md:flex dark:bg-slate-800" role="group" aria-label="Layout">
                <IconButton label="Grid view" tone={layout === "grid" ? "outline" : "ghost"} aria-pressed={layout === "grid"} onClick={() => chooseLayout("grid")}><LayoutGrid size={17} /></IconButton>
                <IconButton label="List view" tone={layout === "list" ? "outline" : "ghost"} aria-pressed={layout === "list"} onClick={() => chooseLayout("list")}><List size={17} /></IconButton>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs tabs={tabs} value={category} onChange={(value) => setParam("category", value)} />
              {filtersActive && (
                <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
                  <X size={15} /> Clear filters
                </button>
              )}
            </div>
          </section>

          {documents.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              image={owner ? undefined : "papers-home"}
              title={owner ? "No documents here yet" : "Your vault is empty"}
              description={owner ? "This person hasn't added any documents yet." : "Add your first document. You can attach a scan or photo, and everything is encrypted before it's saved."}
              action={canAdd(role) && <Link to={addLink} className={buttonClass()}><Plus size={18} /> Add document</Link>}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No matching documents"
              description="Try a different search or clear the filters."
              action={<button type="button" onClick={clearFilters} className={buttonClass("outline")}>Clear filters</button>}
            />
          ) : (
            <>
              <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
                Showing <b className="text-slate-900 dark:text-white">{filtered.length}</b> of {documents.length} document{documents.length === 1 ? "" : "s"}
                {category !== "All" && <> in <Badge tone="indigo">{category}</Badge></>}
              </p>
              <div className={layout === "list" ? "space-y-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {filtered.map((document) => <DocumentCard key={document.id} document={document} layout={layout} />)}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading documents">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-28 rounded-2xl" />)}
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => <Skeleton key={index} className="h-52 rounded-2xl" />)}
      </div>
    </div>
  );
}
