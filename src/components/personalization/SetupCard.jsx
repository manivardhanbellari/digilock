import { ArrowRight, Rocket } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonClass } from "../ui";

/** Shown on the dashboard until onboarding is finished. */
export default function SetupCard() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-indigo-900 dark:from-indigo-950/70 dark:to-slate-900">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-600 text-white"><Rocket size={22} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900 dark:text-white">Finish setting up your vault</p>
        <p className="text-sm text-slate-600 dark:text-slate-300">Answer a few quick questions — about 1 minute — and we'll show the documents, renewals and checklists that matter to you.</p>
      </div>
      <Link to="/onboarding" className={buttonClass("primary")}>Continue setup <ArrowRight size={16} /></Link>
    </div>
  );
}
