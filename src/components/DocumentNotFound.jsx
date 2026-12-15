import { FileQuestion } from "lucide-react";
import { Link } from "react-router-dom";

export default function DocumentNotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <FileQuestion size={40} className="mx-auto text-slate-400" />
      <h1 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">Document not found</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">This document doesn't exist or has been removed.</p>
      <Link to="/documents" className="mt-6 inline-block rounded-2xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">
        Back to documents
      </Link>
    </div>
  );
}
