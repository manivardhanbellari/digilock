import { AlarmClock, CheckCircle2, ClipboardCheck, Clock3, FilePlus2, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "../../lib/dialogs";
import { api } from "../../services/api";
import { IconTile, MiniEmpty, SectionCard } from "../dashboard/DashboardWidgets";
import { Badge, buttonClass, IconButton } from "../ui";

const kinds = {
  security: [ShieldCheck, "emerald"],
  expiry: [AlarmClock, "red"],
  renewal: [RefreshCw, "amber"],
  goal: [ClipboardCheck, "purple"],
  upload: [FilePlus2, "blue"],
  missing: [FilePlus2, "slate"],
};
const priorityBadge = { high: ["Important", "red"], medium: null, low: null };

/** "For you": personalised suggestions with an action, snooze and dismiss. */
export default function ForYou({ source, limit = 5 }) {
  const [hidden, setHidden] = useState(() => new Set());
  const [showAll, setShowAll] = useState(false);
  const items = (source.data?.recommendations || []).filter((item) => item.kind !== "setup" && !hidden.has(item.id));
  const shown = showAll ? items : items.slice(0, limit);

  const dismiss = async (item, days) => {
    setHidden((current) => new Set(current).add(item.id));
    try {
      await api.post(`/profile/recommendations/${encodeURIComponent(item.id)}/dismiss`, days ? { days } : {});
      toast(days ? `Hidden for ${days} days` : "Suggestion dismissed", "info");
    } catch (error) {
      setHidden((current) => { const next = new Set(current); next.delete(item.id); return next; });
      toast(error.message, "error");
    }
  };

  return (
    <SectionCard
      title={<span className="inline-flex items-center gap-2"><Sparkles size={18} className="text-indigo-500" aria-hidden="true" /> For you</span>}
      description="Suggestions based on your profile, your vault and your account"
      loading={source.loading}
      error={source.error}
      onRetry={source.reload}
      isEmpty={items.length === 0}
      empty={<MiniEmpty icon={CheckCircle2} title="Nothing to suggest right now" description="Your vault looks in good shape. We'll suggest things here as your life changes." />}
    >
      <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {shown.map((item) => {
          const [icon, tone] = kinds[item.kind] || kinds.missing;
          const badge = priorityBadge[item.priority];
          return (
            <li key={item.id} className="flex flex-wrap items-start gap-3 py-3 sm:flex-nowrap">
              <IconTile icon={icon} tone={tone} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title} {badge && <Badge tone={badge[1]}>{badge[0]}</Badge>}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <Link to={item.action.to} className={buttonClass(item.priority === "high" ? "primary" : "soft", "sm")}>{item.action.label}</Link>
                <IconButton label="Remind me later (7 days)" title="Remind me later (7 days)" onClick={() => dismiss(item, 7)}><Clock3 size={16} /></IconButton>
                <IconButton label="Dismiss" title="Dismiss" onClick={() => dismiss(item)}><X size={16} /></IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      {items.length > limit && (
        <button type="button" onClick={() => setShowAll((value) => !value)} className="mt-2 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
          {showAll ? "Show fewer" : `Show ${items.length - limit} more`}
        </button>
      )}
    </SectionCard>
  );
}
