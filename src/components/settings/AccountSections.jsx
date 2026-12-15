import { BadgeCheck, Bell, LogOut, MailWarning, Monitor, Moon, Palette, ShieldCheck, ShieldOff, Sun, UserRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { usePreferences } from "../../context/PreferencesContext";
import { toast } from "../../lib/dialogs";
import { api } from "../../services/api";
import { Badge, Button } from "../ui";
import { Row, Section, Segmented, Toggle } from "./parts";

const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "?";

export function ProfileSection() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [leaving, setLeaving] = useState(false);

  async function resend() {
    setSending(true);
    try {
      await api.post("/auth/resend-verification");
      setSent(true);
      toast(`Verification email sent to ${user.email}`);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSending(false);
    }
  }

  async function handleLogout() {
    setLeaving(true);
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      toast(`You are still logged in. ${err.message}`, "error");
      setLeaving(false);
    }
  }

  return (
    <Section id="profile" icon={UserRound} title="Profile" description="The account you are signed in with.">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-xl font-bold text-white shadow-sm" aria-hidden="true">
          {initials(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-slate-950 dark:text-white">{user.name}</p>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user.emailVerified ? <Badge tone="green" icon={BadgeCheck}>Email verified</Badge> : <Badge tone="amber" icon={MailWarning}>Email not verified</Badge>}
            {user.twoFactorEnabled ? <Badge tone="green" icon={ShieldCheck}>Two-step login on</Badge> : <Badge tone="slate" icon={ShieldOff}>Two-step login off</Badge>}
          </div>
        </div>
        <Button tone="outline" loading={leaving} onClick={handleLogout} className="self-start sm:self-center"><LogOut size={16} /> {t("logout")}</Button>
      </div>
      {!user.emailVerified && (
        <Row title="Verify your email address" description="Family sharing, document requests and emergency access need a verified email. The link in the email works for 24 hours.">
          <Button tone={sent ? "soft" : "primary"} loading={sending} disabled={sent} onClick={resend}>{sent ? "Email sent" : "Send verification email"}</Button>
        </Row>
      )}
    </Section>
  );
}

export function AppearanceSection() {
  const { language, languages, setLanguage, t } = useLanguage();
  const { theme, setTheme, elderMode, setElderMode } = usePreferences();
  return (
    <Section id="appearance" icon={Palette} title={t("appearanceTheme")} description="These choices are saved on this device.">
      <Row title={t("language")} description={t("languageDescription")}>
        <Segmented label={t("language")} value={language} onChange={setLanguage} options={languages.map((lang) => [lang.code, lang.nativeLabel])} />
      </Row>
      <Row title={t("themeMode")} description={t("themeModeDescription")}>
        <Segmented label={t("themeMode")} value={theme} onChange={setTheme} options={[["light", t("light"), Sun], ["dark", t("dark"), Moon], ["system", t("auto"), Monitor]]} />
      </Row>
      <Row title={t("elderMode")} description={t("elderDescription")}>
        <Toggle label={t("elderMode")} checked={elderMode} onChange={(on) => { setElderMode(on); toast(on ? "Simple mode on" : "Simple mode off"); }} />
      </Row>
    </Section>
  );
}

const PREFERENCES = [
  ["reminderEmails", "Expiry reminder emails", "Get an email 60, 30 and 7 days before one of your documents expires."],
  ["accessAlerts", "Access alerts", "Get an email whenever someone opens a document you shared."],
  ["aiEnabled", "AI features", "Allow AI summaries and questions about your documents. You still agree each time before a document is sent to Anthropic's Claude."],
];

export function NotificationsSection() {
  const { user, setUser } = useAuth();
  const [saving, setSaving] = useState(null);

  async function update(key, value) {
    setSaving(key);
    try {
      const { user: updated } = await api.patch("/account/preferences", { [key]: value });
      setUser(updated);
      toast("Preference saved");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(null);
    }
  }

  return (
    <Section id="notifications" icon={Bell} title="Notifications & privacy" description="Saved to your account, so they apply on every device.">
      {PREFERENCES.map(([key, title, description]) => (
        <Row key={key} title={title} description={description}>
          <Toggle label={title} checked={Boolean(user.preferences?.[key])} disabled={saving === key} onChange={(value) => update(key, value)} />
        </Row>
      ))}
    </Section>
  );
}
