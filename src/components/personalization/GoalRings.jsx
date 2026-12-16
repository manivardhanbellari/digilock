import { Target } from "lucide-react";
import { Link } from "react-router-dom";
import { CardLink, MiniEmpty, SectionCard } from "../dashboard/DashboardWidgets";
import { buttonClass } from "../ui";
import ProgressRing from "./ProgressRing";

/** One progress ring per life event the person is planning for. */
export default function GoalRings({ source }) {
  const goals = source.data?.goals || [];
  return (
    <SectionCard
      title="Your plans"
      description="How ready your documents are for what's coming up"
      action={goals.length > 0 && <CardLink to="/checklists">All checklists</CardLink>}
      loading={source.loading}
      error={source.error}
      onRetry={source.reload}
      rows={2}
      isEmpty={goals.length === 0}
      empty={
        <MiniEmpty
          icon={Target}
          title="Planning something?"
          description="Tell us about a passport, home loan, new baby or other plans and we'll track the documents you need."
          action={<Link to="/onboarding?step=goals" className={buttonClass("soft", "sm")}>Choose plans</Link>}
        />
      }
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {goals.map((goal) => (
          <li key={goal.slug}>
            <Link
              to={`/checklists?goal=${goal.slug}`}
              className="flex h-full flex-col items-center gap-2 rounded-xl border border-slate-200/70 p-3 text-center transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:hover:border-indigo-900"
            >
              <ProgressRing percent={goal.progress.percent} label={`${goal.title}: ${goal.progress.percent}% ready`} />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{goal.title}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{goal.progress.ready} of {goal.progress.total} ready</span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
