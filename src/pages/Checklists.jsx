import { AlertTriangle, BellPlus, CheckCircle2, CircleDashed, ClipboardCheck, Clock, ExternalLink, Flower2, ListTodo, Plus, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Photo from "../components/landing/Photo";
import LoadState from "../components/LoadState";
import ProgressBar from "../components/personalization/ProgressBar";
import ProgressRing from "../components/personalization/ProgressRing";
import { Badge, buttonClass, Card, formatDate, Notice, PageHeader } from "../components/ui";
import { useLoad } from "../hooks/useLoad";

const states = {
  have: { icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400", badge: ["Ready", "green"] },
  expiring: { icon: Clock, color: "text-amber-600 dark:text-amber-400", badge: ["Expiring soon", "amber"] },
  expired: { icon: AlertTriangle, color: "text-red-600 dark:text-red-400", badge: ["Expired", "red"] },
  missing: { icon: CircleDashed, color: "text-slate-400 dark:text-slate-500", badge: ["Missing", "slate"] },
  step: { icon: ListTodo, color: "text-indigo-500 dark:text-indigo-300", badge: null },
};

// Photo for each situation. Bereavement deliberately has none: a calm plain header instead.
const PHOTOS = {
  passport: ["traveller", "A traveller with luggage at an airport", "50% 30%"],
  home_loan: ["new-home", "A couple relaxing on the sofa in their new home"],
  property_purchase: ["couple-paperwork", "A couple going through paperwork at home"],
  marriage: ["wedding", "A bride and groom in traditional wedding clothes", "50% 30%"],
  newborn: ["newborn", "New parents smiling at their baby"],
  vehicle_purchase: ["family-car", "A family smiling in their car"],
  driving_licence: ["family-car", "A family smiling in their car"],
  job_change: ["professional", "A young woman smiling at her laptop", "50% 35%"],
  retirement: ["retired", "A smiling retired couple outdoors"],
  education_abroad: ["graduate", "A graduate holding her certificate", "50% 25%"],
  college_admission: ["graduate", "A graduate holding her certificate", "50% 25%"],
  school_admission: ["family-selfie", "A family taking a selfie together"],
};

function SituationHeader({ list, percent }) {
  const photo = PHOTOS[list.slug];
  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-200/70 dark:ring-white/10 ${photo ? "h-44 sm:h-52" : "bg-gradient-to-br from-slate-100 via-indigo-50 to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950"}`}>
      {photo && (
        <>
          <Photo name={photo[0]} alt={photo[1]} position={photo[2]} sizes="(min-width: 1024px) 60vw, 100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent sm:bg-gradient-to-r sm:from-slate-950/85 sm:via-slate-950/45" />
        </>
      )}
      <div className={`${photo ? "absolute inset-x-0 bottom-0 text-white" : "relative text-slate-900 dark:text-white"} flex items-end justify-between gap-4 p-5 sm:p-6`}>
        <div className="min-w-0">
          {!photo && <Flower2 size={22} className="mb-3 text-indigo-400 dark:text-indigo-300" aria-hidden="true" />}
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
            {list.title}
            {list.forYou && <Badge tone="indigo" icon={Sparkles}>Your plan</Badge>}
          </h2>
          <p className={`mt-1 max-w-lg text-sm ${photo ? "text-slate-200" : "text-slate-600 dark:text-slate-300"}`}>{list.summary}</p>
        </div>
        <div className={`shrink-0 rounded-full ${photo ? "bg-white/90 p-1 shadow-lg dark:bg-slate-900/90" : ""}`}>
          <ProgressRing percent={percent} size={56} label={`${percent}% ready`} />
        </div>
      </div>
    </div>
  );
}

const remindLink = (title) => `/reminders?new=1&title=${encodeURIComponent(title)}`;

function ChecklistItem({ item }) {
  const { icon: Icon, color, badge } = states[item.state];
  const detail = item.document
    ? `Matched: ${item.document.title}${item.document.expiryDate ? ` · expires ${formatDate(item.document.expiryDate)}` : ""}`
    : item.state === "step" ? item.note : item.saidHave ? "You said you have this. Upload a copy to tick it off." : item.note || "Not in your vault yet";
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
      <Icon className={`shrink-0 ${color}`} size={22} aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-48">
        <p className={`font-semibold ${item.state === "step" ? "text-slate-700 dark:text-slate-200" : "text-slate-900 dark:text-white"}`}>
          {item.label}
          {item.optional && <span className="ml-2 text-xs font-normal text-slate-400">if it applies</span>}
        </p>
        {detail && <p className="text-sm text-slate-500 dark:text-slate-400">{detail}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {badge && <Badge tone={badge[1]}>{item.saidHave && item.state === "missing" ? "Not uploaded" : badge[0]}</Badge>}
        {item.state === "missing" && (
          <>
            <Link className={buttonClass("primary", "sm")} to={item.action.to}><Plus size={14} /> Upload</Link>
            <Link className={buttonClass("ghost", "sm")} to={remindLink(`Get ${item.label}`)}><BellPlus size={14} /> Remind</Link>
          </>
        )}
        {(item.state === "expired" || item.state === "expiring") && (
          <Link className={buttonClass("soft", "sm")} to={item.action.to}><BellPlus size={14} /> Remind me</Link>
        )}
        {item.document && <Link className={buttonClass("outline", "sm")} to={`/documents/${item.document.id}`}><ExternalLink size={14} /> Open</Link>}
      </div>
    </li>
  );
}

export default function Checklists() {
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useLoad("/checklists");

  const header = <PageHeader icon={ClipboardCheck} title="Document checklists" description="Pick a life situation to see which documents you already have and what is still missing." />;
  if (loading || error) return <div className="space-y-6">{header}<LoadState error={error} onRetry={reload} rows={4} /></div>;

  const lists = data.checklists;
  const current = lists.find((list) => list.slug === params.get("goal")) || lists[0];
  const { ready, total, percent } = current.progress;
  const counted = current.items.filter((item) => item.kind === "document" && !item.optional);
  const missing = counted.filter((item) => item.state === "missing").length;
  const expired = counted.filter((item) => item.state === "expired").length;
  const steps = current.items.filter((item) => item.kind === "step");
  const documents = current.items.filter((item) => item.kind === "document");
  const forYou = lists.filter((list) => list.forYou);
  const others = lists.filter((list) => !list.forYou);

  const navButton = (list) => {
    const active = list.slug === current.slug;
    return (
      <button
        key={list.slug}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => setParams({ goal: list.slug }, { replace: true })}
        className={`w-56 shrink-0 rounded-2xl border p-4 text-left transition lg:w-full ${
          active ? "border-indigo-500 bg-indigo-50/70 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/50" : "border-slate-200/70 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        }`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-2 ring-white dark:bg-slate-800 dark:ring-slate-900">
              {PHOTOS[list.slug] ? <Photo name={PHOTOS[list.slug][0]} alt="" sizes="32px" position={PHOTOS[list.slug][2]} /> : <Flower2 size={16} className="m-2 text-slate-400" aria-hidden="true" />}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">{list.title}</span>
          </span>
          {list.progress.percent === 100 && <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />}
        </span>
        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{list.progress.ready} of {list.progress.total} ready</span>
        <ProgressBar value={list.progress.ready} total={list.progress.total} className="mt-2" />
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {header}
      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <nav aria-label="Life situations" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {forYou.length > 0 && (
            <p className="hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-600 lg:flex dark:text-indigo-300"><Sparkles size={13} /> Your plans</p>
          )}
          {forYou.map(navButton)}
          {forYou.length > 0 && <p className="mt-3 hidden text-xs font-semibold uppercase tracking-wide text-slate-500 lg:block dark:text-slate-400">Other situations</p>}
          {others.map(navButton)}
          {forYou.length === 0 && (
            <Link to="/onboarding?step=goals" className="hidden rounded-xl p-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 lg:block dark:text-indigo-300 dark:hover:bg-indigo-950/50">
              + Tell us what you're planning
            </Link>
          )}
        </nav>

        <div className="space-y-4">
          <SituationHeader key={current.slug} list={current} percent={percent} />
          <Card title="Documents you need">
            <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
              {percent === 100 ? "You have every document on this list." : `${ready} of ${total} documents ready · ${missing} missing${expired ? ` · ${expired} expired` : ""}`}
            </p>
            <ProgressBar value={ready} total={total} className="mb-2" />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.map((item) => <ChecklistItem key={item.id} item={item} />)}
            </ul>
          </Card>
          {steps.length > 0 && (
            <Card title="Steps and paperwork" description="Things you do or get at the time. We can't tick these off for you.">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {steps.map((item) => <ChecklistItem key={item.id} item={item} />)}
              </ul>
            </Card>
          )}
          <Notice tone="warning">{current.verifyNote} Documents are matched by their titles, so name them clearly (for example "PAN card").</Notice>
        </div>
      </div>
    </div>
  );
}
