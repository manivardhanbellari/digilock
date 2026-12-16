import {
  Bell,
  FileText,
  GitBranch,
  HeartHandshake,
  History,
  Home,
  Landmark,
  ListChecks,
  MapPin,
  Settings,
  ShieldCheck,
  Siren,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const navGroups = [
  ["navOverview", [
    { to: "/dashboard", labelKey: "dashboard", icon: Home },
    { to: "/reminders", labelKey: "reminders", icon: Bell },
    { to: "/assistant", labelKey: "Assistant", icon: Sparkles },
  ]],
  ["navVault", [
    { to: "/documents", labelKey: "documents", icon: FileText },
    { to: "/mindmap", labelKey: "documentMindmap", icon: MapPin },
    { to: "/checklists", labelKey: "checklists", icon: ListChecks },
  ]],
  ["navSharing", [
    { to: "/consents", labelKey: "consent", icon: ShieldCheck },
    { to: "/history", labelKey: "history", icon: History },
    { to: "/family", labelKey: "family", icon: Users },
    { to: "/emergency", labelKey: "emergency", icon: Siren },
  ]],
  ["navLife", [
    { to: "/life-events", labelKey: "lifeEvents", icon: HeartHandshake },
    { to: "/life-graph", labelKey: "lifeGraph", icon: GitBranch },
  ]],
];

export function Logo({ compact = false }) {
  const { t } = useLanguage();
  return (
    <Link to="/dashboard" className="group/logo flex items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25 transition duration-300 group-hover/logo:rotate-[-6deg] group-hover/logo:scale-105">
        <Landmark size={20} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">{t("appName")}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t("appSubtitle")}</p>
        </div>
      )}
    </Link>
  );
}

const linkClass = ({ isActive }) =>
  `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition duration-200 ${
    isActive
      ? "bg-gradient-to-r from-indigo-50 to-indigo-50/40 text-indigo-700 shadow-[inset_3px_0_0_rgb(79_70_229)] dark:from-indigo-500/20 dark:to-indigo-500/5 dark:text-indigo-200 dark:shadow-[inset_3px_0_0_rgb(129_140_248)]"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
  }`;

/** Navigation contents, shared by the desktop sidebar and the mobile drawer. */
export function SidebarContent({ onNavigate }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const initials = (user?.name || "?").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <div className="px-2"><Logo /></div>
      <nav className="mt-8 flex-1 space-y-6" aria-label="Main">
        {navGroups.map(([groupKey, items]) => (
          <div key={groupKey}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t(groupKey)}</p>
            <div className="space-y-0.5">
              {items.map(({ to, labelKey, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass} onClick={onNavigate}>
                  {({ isActive }) => (
                    <>
                      <Icon size={18} className={isActive ? "text-indigo-600 dark:text-indigo-300" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200"} />
                      {t(labelKey)}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
        <NavLink to="/settings" className={linkClass} onClick={onNavigate}>
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-xs font-bold text-white">{initials}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{t("settings")}</p>
          </div>
          <Settings size={16} className="text-slate-400" />
        </NavLink>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-slate-200/80 bg-white/90 px-4 py-6 backdrop-blur-xl lg:sticky lg:top-0 lg:block dark:border-slate-800 dark:bg-slate-950/90">
      <SidebarContent />
    </aside>
  );
}
