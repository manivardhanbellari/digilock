import { ArrowRight, CheckCircle2, FilePlus2, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonClass } from "../ui";
import ProgressRing from "./ProgressRing";

// How a goal reads in "Getting ready for …". Sensitive events fall back to the life-stage line.
const goalPhrase = {
  passport: "your passport application", home_loan: "your home loan", property_purchase: "buying property", marriage: "your marriage registration",
  newborn: "your new baby", vehicle_purchase: "your new vehicle", driving_licence: "your driving licence", job_change: "your job change",
  retirement: "your retirement", education_abroad: "studying abroad", college_admission: "college admission", school_admission: "school admission",
};
const stageLine = {
  student: "Your certificates and IDs, in one safe place",
  working: "Your work, tax and ID papers, sorted",
  self_employed: "Your business and tax papers, sorted",
  homemaker: "Your family's papers, in one safe place",
  retired: "Pension, health and ID papers, always at hand",
};

function heroHeadline({ lifeStage, goals = [] }) {
  const goal = goals.find((g) => goalPhrase[g.slug] && g.progress.percent < 100);
  if (goal) return { headline: `Getting ready for ${goalPhrase[goal.slug]}`, detail: `${goal.progress.ready} of ${goal.progress.total} documents ready` };
  return { headline: stageLine[lifeStage] || "Your documents, safe and ready when you need them", detail: "" };
}

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

/** Dashboard hero: greeting, a headline for their life stage or plans, the next best action and vault completeness. */
export default function PersonalHero({ name, phrase, personal, addLabel }) {
  const data = personal.data;
  const { headline, detail } = heroHeadline({ lifeStage: data?.lifeStage, goals: data?.goals });
  // Setup has its own card, so the next step is the first real suggestion
  const next = data?.recommendations?.find((item) => item.kind !== "setup");
  const completeness = data?.completeness;
  const subline = [detail, phrase && phrase !== "you" ? `Looking after ${phrase}` : ""].filter(Boolean).join(" · ");

  return (
    <section aria-label="Overview" className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{greeting()}{name ? `, ${name}` : ""}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {personal.loading ? <span className="inline-block h-8 w-72 max-w-full animate-pulse rounded-lg bg-slate-200/80 align-middle dark:bg-slate-800" /> : headline}
          </h1>
          {subline && <p className="mt-1 text-slate-500 dark:text-slate-400">{subline}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/documents/add" className={buttonClass()}><FilePlus2 size={16} /> {addLabel}</Link>
            <Link to="/requests/new" className={buttonClass("outline")}><Send size={16} /> Request a document</Link>
          </div>
        </div>
        {completeness && (
          <Link to="/checklists" className="flex shrink-0 items-center gap-3 rounded-xl p-2 transition hover:bg-slate-50 md:flex-col md:text-center dark:hover:bg-slate-800/60">
            <ProgressRing percent={completeness.percent} size={84} stroke={8} label={`Vault ${completeness.percent}% complete`} />
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">Vault completeness</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{completeness.ready} of {completeness.total} documents you need</span>
            </span>
          </Link>
        )}
      </div>
      {data && (
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-800/40">
          {next ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Next step</span>
              <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900 dark:text-white">{next.title}</span>
              <Link to={next.action.to} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
                {next.action.label} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={16} /> You're all caught up</span>
          )}
        </div>
      )}
    </section>
  );
}
