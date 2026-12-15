import { ChevronRight, Paperclip, PenLine, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import CategoryIcon from "./documents/CategoryIcon";
import { canManage } from "./documents/categories";
import { Badge, buttonClass, formatDate, statusTone } from "./ui";

const linkCover = "after:absolute after:inset-0 after:rounded-2xl after:content-['']";

/**
 * One document in a list. `layout` is "grid" (card) or "list" (compact row).
 * The whole card opens the document; Share and Edit sit above that link.
 */
export default function DocumentCard({ document, layout = "grid" }) {
  const manage = canManage(document.role || "owner");
  const href = `/documents/${document.id}`;
  const expiry = document.expiryDate ? formatDate(`${document.expiryDate}T00:00`) : "No expiry";

  if (layout === "list") {
    return (
      <article className="group relative flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-900">
        <CategoryIcon category={document.category} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-slate-950 dark:text-white">
            <Link to={href} className={`outline-none focus-visible:underline ${linkCover}`}>{document.title}</Link>
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-slate-500 dark:text-slate-400">
            <span>{document.category}</span>
            <span aria-hidden="true">·</span>
            <span>Expiry: {expiry}</span>
            {document.file && <Paperclip size={13} aria-label="Has a file" />}
          </p>
        </div>
        <Badge tone={statusTone(document.status)} className="hidden sm:inline-flex">{document.status}</Badge>
        <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-900">
      <div className="flex items-start gap-3">
        <CategoryIcon category={document.category} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-slate-950 dark:text-white">
            <Link to={href} className={`outline-none focus-visible:underline ${linkCover}`}>{document.title}</Link>
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{document.category}</p>
        </div>
        {document.file && <Paperclip size={16} className="mt-1 shrink-0 text-slate-400" aria-label="Has a file" />}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
          <dt className="text-xs text-slate-500 dark:text-slate-400">Issued</dt>
          <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{formatDate(`${document.issueDate}T00:00`)}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
          <dt className="text-xs text-slate-500 dark:text-slate-400">Expiry</dt>
          <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{expiry}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Badge tone={statusTone(document.status)}>{document.status}</Badge>
        {manage && (
          <div className="relative z-10 flex gap-1">
            <Link to={`/share/${document.id}`} className={buttonClass("ghost", "sm")} aria-label={`Share ${document.title}`}><Share2 size={15} /> Share</Link>
            <Link to={`/documents/${document.id}/edit`} className={buttonClass("ghost", "sm")} aria-label={`Edit ${document.title}`}><PenLine size={15} /> Edit</Link>
          </div>
        )}
      </div>
    </article>
  );
}
