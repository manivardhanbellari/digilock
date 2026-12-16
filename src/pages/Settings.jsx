import { AlertTriangle, Bell, Database, MonitorSmartphone, Palette, Settings as SettingsIcon, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import PersonalProfileSection from "../components/personalization/PersonalProfileSection";
import { AppearanceSection, NotificationsSection, ProfileSection } from "../components/settings/AccountSections";
import { DangerZone, DataSection } from "../components/settings/DataSections";
import { SecuritySection, SessionsSection } from "../components/settings/SecuritySections";
import { PageHeader } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";

const SECTIONS = [
  ["profile", "Profile", UserRound],
  ["personal", "Personal profile", Sparkles],
  ["appearance", "Appearance & language", Palette],
  ["notifications", "Notifications", Bell],
  ["security", "Security", ShieldCheck],
  ["sessions", "Devices", MonitorSmartphone],
  ["data", "Your data", Database],
  ["danger", "Danger zone", AlertTriangle],
];

export default function Settings() {
  const { t } = useLanguage();
  const { hash } = useLocation();
  const [active, setActive] = useState(hash.slice(1) || "profile");
  const [sessionsVersion, setSessionsVersion] = useState(0);

  // Open the section named in the address, such as /settings#notifications
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  // Highlight the section being read
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const [id] of SECTIONS) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  const go = (event, id) => {
    event.preventDefault();
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={SettingsIcon} title={t("settingsTitle")} description="Manage your profile, appearance, notifications, security and data." />
      <div className="grid items-start gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Settings sections" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {SECTIONS.map(([id, label, Icon]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(event) => go(event, id)}
              aria-current={active === id ? "true" : undefined}
              className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                active === id
                  ? id === "danger" ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200" : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={16} />
              {label}
            </a>
          ))}
        </nav>
        <div className="min-w-0 space-y-6">
          <ProfileSection />
          <PersonalProfileSection />
          <AppearanceSection />
          <NotificationsSection />
          <SecuritySection onPasswordChanged={() => setSessionsVersion((value) => value + 1)} />
          <SessionsSection version={sessionsVersion} />
          <DataSection />
          <DangerZone />
        </div>
      </div>
    </div>
  );
}
