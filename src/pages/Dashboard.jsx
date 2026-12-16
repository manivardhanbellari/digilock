import {
  AlarmClock, BarChart3, Bell, BellPlus, Brain, CalendarPlus, CheckCircle2, ClipboardList, Eye, FilePlus2, FileText, HeartPulse,
  Inbox, LifeBuoy, Link2, ListChecks, Send, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert, UserPlus, Users,
} from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ActionTile, CardLink, CheckRow, DateLeaf, IconTile, ListRow, MiniEmpty, SectionCard,
} from "../components/dashboard/DashboardWidgets";
import VaultChart from "../components/dashboard/VaultChart";
import ForYou from "../components/personalization/ForYou";
import GoalRings from "../components/personalization/GoalRings";
import PersonalHero from "../components/personalization/PersonalHero";
import SetupCard from "../components/personalization/SetupCard";
import { useProfile } from "../components/personalization/useProfile";
import StatCard from "../components/StatCard";
import { buttonClass, Card, formatDate, formatTime, statusTone } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useDocuments } from "../hooks/useDocuments";
import { useLoad } from "../hooks/useLoad";

const categoryIcon = { Health: [HeartPulse, "red"], Family: [Users, "pink"], Finance: [BarChart3, "emerald"], Education: [Brain, "purple"] };
const actionText = { "Viewed details": "viewed details of", "Opened file": "opened the file of", "Asked AI": "asked AI about" };
const reminderTone = { Overdue: "red", Urgent: "amber", Upcoming: "blue", Completed: "green" };

const timeAgo = (value) => {
  const minutes = Math.round((Date.now() - new Date(value)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days} day${days === 1 ? "" : "s"} ago` : formatTime(value);
};

// Value shown in a stat card: a placeholder while loading, a dash on error
const statValue = (source, value) =>
  source.loading ? <span className="inline-block h-8 w-12 animate-pulse rounded-lg bg-slate-200/80 align-middle dark:bg-slate-800" aria-label="Loading" /> : source.error ? "–" : value;

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const docs = useDocuments();
  const reminders = useLoad("/reminders");
  const requests = useLoad("/requests");
  const shares = useLoad("/shares");
  const history = useLoad("/shares/history");
  const family = useLoad("/family");
  const emergency = useLoad("/emergency");
  const events = useLoad("/life-events");
  const health = useLoad("/health");
  const personal = useLoad("/profile/recommendations");
  const me = useProfile();

  const { documents } = docs;
  const firstName = user?.name?.split(" ")[0] || "";

  const derived = useMemo(() => {
    const expired = documents.filter((doc) => doc.status === "Expired");
    const expiring = documents.filter((doc) => doc.status.startsWith("Expires"));
    const allReminders = reminders.data?.reminders || [];
    const openReminders = allReminders.filter((item) => item.status !== "Completed");
    const pendingRequests = (requests.data?.received || []).filter((item) => item.status === "Pending");
    const activeShares = (shares.data?.shares || []).filter((share) => share.status === "Active");
    const members = family.data?.members || [];
    const waitingEmergency = (emergency.data?.contacts || []).filter((contact) => contact.status !== "Ready");
    const invitations = family.data?.invitations || [];
    return { expired, expiring, openReminders, pendingRequests, activeShares, members, waitingEmergency, invitations };
  }, [documents, reminders.data, requests.data, shares.data, family.data, emergency.data]);

  const attention = useMemo(() => {
    const items = [
      ...derived.waitingEmergency.map((contact) => ({
        key: `em-${contact.id}`, to: "/emergency", icon: ShieldAlert, tone: "red", badge: contact.status === "Open" ? "Access open" : "Review", badgeTone: "red",
        title: `${contact.name} asked for emergency access`,
        detail: contact.status === "Open" ? "They can now see your documents" : `Opens ${formatDate(contact.opensAt)} unless you refuse`,
      })),
      ...derived.expired.map((doc) => ({
        key: `doc-${doc.id}`, to: `/documents/${doc.id}`, icon: TriangleAlert, tone: "red", badge: "Expired", badgeTone: "red",
        title: doc.title, detail: `${doc.category} · expired on ${formatDate(doc.expiryDate)}`,
      })),
      ...(reminders.data?.reminders || [])
        .filter((item) => !item.automatic && (item.status === "Overdue" || item.status === "Urgent"))
        .map((item) => ({
          key: `rem-${item.id}`, to: "/reminders", icon: AlarmClock, tone: reminderTone[item.status], badge: item.status, badgeTone: reminderTone[item.status],
          title: item.title, detail: `${item.group} · due ${formatDate(item.date)}`,
        })),
      ...derived.pendingRequests.map((item) => ({
        key: `req-${item.id}`, to: "/consents", icon: Inbox, tone: "blue", badge: "Consent needed", badgeTone: "blue",
        title: `${item.organization} asks for your ${item.document}`, detail: item.purpose,
      })),
      ...derived.invitations.map((item) => ({
        key: `inv-${item.id}`, to: "/family", icon: UserPlus, tone: "pink", badge: "Invitation", badgeTone: "pink",
        title: `${item.owner?.name || "Someone"} invited you to their family`, detail: `As ${item.relation} · ${item.role} access`,
      })),
      ...derived.expiring.map((doc) => ({
        key: `doc-${doc.id}`, to: `/documents/${doc.id}`, icon: AlarmClock, tone: "amber", badge: doc.status, badgeTone: "amber",
        title: doc.title, detail: `${doc.category} · expires ${formatDate(doc.expiryDate)}`,
      })),
    ];
    return items;
  }, [derived, reminders.data]);

  const attentionSources = [docs, reminders, requests, family, emergency];
  const attentionError = attentionSources.find((source) => source.error)?.error;
  const retryAttention = () => attentionSources.forEach((source) => source.error && source.reload());

  const security = emergency.data && [
    { done: Boolean(user?.emailVerified), title: "Verify your email", detail: "Open the link we emailed you. Needed for requests, family and emergency access" },
    { done: Boolean(user?.twoFactorEnabled), title: "Turn on two-step login", detail: "Use an authenticator app when you log in", to: "/settings", cta: "Set up" },
    { done: emergency.data.contacts.length > 0, title: "Add an emergency contact", detail: "Someone who can ask for access if you can't", to: "/emergency", cta: "Add" },
    { done: Boolean(emergency.data.card), title: "Fill in your emergency card", detail: "Blood group, allergies and who to call", to: "/emergency", cta: "Fill in" },
  ];
  const securityDone = security ? security.filter((item) => item.done).length : 0;
  const aiAvailable = health.data?.ai;

  // Quick actions most useful for this person come first
  const quickActions = [
    { to: "/documents/add", icon: FilePlus2, tone: "indigo", label: t("addDocument"), weight: 10 },
    { to: "/checklists", icon: ListChecks, tone: "purple", label: "Checklists", weight: me.profile?.goals.length ? 9 : 3 },
    { to: "/family", icon: UserPlus, tone: "pink", label: t("addFamilyMember"), weight: me.hasFamily ? 8 : 2 },
    { to: "/reminders", icon: BellPlus, tone: "amber", label: "Add a reminder", weight: me.profile?.lifeStage === "retired" ? 8 : 5 },
    { to: "/requests/new", icon: Send, tone: "blue", label: "Request a document", weight: ["working", "self_employed"].includes(me.profile?.lifeStage) ? 6 : 4 },
    { to: "/life-events/add", icon: CalendarPlus, tone: "emerald", label: "Add life event", weight: 4 },
  ].sort((a, b) => b.weight - a.weight);
  // Documents they said they have but haven't uploaded, to start an empty vault
  const starters = (personal.data?.recommendations || []).filter((item) => item.kind === "upload" || item.kind === "missing").slice(0, 3);

  return (
    <div className="space-y-6">
      <PersonalHero name={firstName} phrase={me.phrase} personal={personal} profile={me.profile} addLabel={t("addDocument")} />

      {personal.data && !personal.data.completed && <SetupCard />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Documents" value={statValue(docs, documents.length)} hint={docs.error ? "Couldn't load" : `${new Set(documents.map((doc) => doc.category)).size} categories`} icon={FileText} tone="indigo" to="/documents" />
        <StatCard
          title="Need renewal"
          value={statValue(docs, derived.expired.length + derived.expiring.length)}
          hint={derived.expired.length ? `${derived.expired.length} already expired` : "Expired or due within 60 days"}
          icon={AlarmClock}
          tone={derived.expired.length ? "red" : "amber"}
          to="/reminders"
        />
        <StatCard title="Pending requests" value={statValue(requests, derived.pendingRequests.length)} hint="Waiting for your consent" icon={Inbox} tone="blue" to="/consents" />
        <StatCard title="Active share links" value={statValue(shares, derived.activeShares.length)} hint="Links that still open" icon={Link2} tone="emerald" to="/history" />
        <StatCard
          title="Family members"
          value={statValue(family, derived.members.length)}
          hint={family.data ? `${derived.members.filter((member) => member.status === "Active").length} joined · ${derived.members.filter((member) => member.status === "Invited").length} invited` : "People you share with"}
          icon={Users}
          tone="pink"
          to="/family"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ForYou source={personal} />
          <GoalRings source={personal} />
          <SectionCard
            title="Needs your attention"
            description="Expired documents, due reminders and requests waiting for you"
            action={attention.length > 0 && <CardLink to="/reminders">All reminders</CardLink>}
            loading={attentionSources.some((source) => source.loading)}
            error={attentionError}
            onRetry={retryAttention}
            isEmpty={attention.length === 0}
            empty={<MiniEmpty icon={CheckCircle2} title="You're all caught up" description="Nothing has expired and no one is waiting for you." />}
          >
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {attention.slice(0, 6).map(({ key, ...item }) => <ListRow key={key} {...item} />)}
            </ul>
            {attention.length > 6 && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">and {attention.length - 6} more…</p>}
          </SectionCard>

          <SectionCard
            title={t("recentDocuments")}
            action={documents.length > 0 && <CardLink to="/documents" />}
            loading={docs.loading}
            error={docs.error}
            onRetry={docs.reload}
            rows={4}
            isEmpty={documents.length === 0}
            empty={
              <MiniEmpty
                icon={FileText}
                title="Your vault is empty"
                description={starters.length ? "Start with the documents you told us you have. Each one is encrypted before it is stored." : "Add your first document, such as an ID card or passport. It's encrypted before it is stored."}
                action={
                  starters.length ? (
                    <div className="flex flex-wrap justify-center gap-2">
                      {starters.map((item) => <Link key={item.id} to={item.action.to} className={buttonClass("soft", "sm")}><FilePlus2 size={15} /> {item.title.replace(/^Add (your )?/, "")}</Link>)}
                    </div>
                  ) : <Link to="/documents/add" className={buttonClass("primary", "sm")}><FilePlus2 size={15} /> {t("addDocument")}</Link>
                }
              />
            }
          >
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {documents.slice(0, 6).map((doc) => {
                const [icon, tone] = categoryIcon[doc.category] || [FileText, "indigo"];
                return (
                  <ListRow
                    key={doc.id}
                    to={`/documents/${doc.id}`}
                    icon={icon}
                    tone={tone}
                    title={doc.title}
                    detail={`${doc.category}${doc.expiryDate ? ` · expires ${formatDate(doc.expiryDate)}` : ""}`}
                    badge={doc.status === "No expiry" ? null : doc.status}
                    badgeTone={statusTone(doc.status)}
                  />
                );
              })}
            </ul>
          </SectionCard>

          {/* Hidden until there is something to chart */}
          {(docs.loading || events.loading || documents.length > 0 || (events.data?.events || []).length > 0) && (
            <SectionCard
              title="Your vault at a glance"
              description="What you keep, and when it happened"
              loading={docs.loading || events.loading}
              error={docs.error || events.error}
              onRetry={() => { if (docs.error) docs.reload(); if (events.error) events.reload(); }}
              isEmpty={documents.length === 0 && (events.data?.events || []).length === 0}
              empty={<MiniEmpty icon={BarChart3} title="Nothing to chart yet" description="Charts appear once you add documents or life events." />}
            >
              <VaultChart documents={documents} events={events.data?.events || []} />
            </SectionCard>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Quick actions">
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => <ActionTile key={action.to} to={action.to} icon={action.icon} tone={action.tone} label={action.label} />)}
            </div>
          </Card>

          <SectionCard
            title={t("upcomingRemindersTitle")}
            action={derived.openReminders.length > 0 && <CardLink to="/reminders" />}
            loading={reminders.loading}
            error={reminders.error}
            onRetry={reminders.reload}
            isEmpty={derived.openReminders.length === 0}
            empty={
              <MiniEmpty
                icon={Bell}
                title="No reminders due"
                description="Expiry reminders appear automatically 90 days before a document expires."
                action={<Link to="/reminders" className={buttonClass("soft", "sm")}><BellPlus size={15} /> Add a reminder</Link>}
              />
            }
          >
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {derived.openReminders.slice(0, 5).map((item) => (
                <ListRow
                  key={item.id}
                  to={item.documentId ? `/documents/${item.documentId}` : "/reminders"}
                  aside={<DateLeaf date={item.date} tone={item.status === "Overdue" ? "red" : item.status === "Urgent" ? "amber" : "slate"} />}
                  title={item.title}
                  detail={item.group}
                  badge={item.status}
                  badgeTone={reminderTone[item.status]}
                />
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            title="Recent access"
            description="Who opened your documents, and when"
            action={(history.data?.history || []).length > 0 && <CardLink to="/history" />}
            loading={history.loading}
            error={history.error}
            onRetry={history.reload}
            isEmpty={(history.data?.history || []).length === 0}
            empty={
              <MiniEmpty
                icon={Eye}
                title="No one has opened your documents"
                description="Each time a share link is opened, or family opens a document, it's recorded here."
                action={documents.length > 0 && <Link to="/documents" className={buttonClass("soft", "sm")}><Link2 size={15} /> Share a document</Link>}
              />
            }
          >
            <ol className="relative space-y-4 border-l border-slate-200 pl-5 dark:border-slate-800">
              {(history.data?.history || []).slice(0, 5).map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-slate-900" aria-hidden="true" />
                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-white">{entry.viewer || entry.recipient || "Someone"}</span>{" "}
                    {actionText[entry.action] || "opened"} <span className="font-semibold text-slate-900 dark:text-white">{entry.documentTitle}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400" title={formatTime(entry.at)}>{timeAgo(entry.at)}{entry.purpose ? ` · ${entry.purpose}` : ""}</p>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard
            title="Account protection"
            description={security ? `${securityDone} of ${security.length} steps done` : undefined}
            loading={emergency.loading}
            error={emergency.error}
            onRetry={emergency.reload}
            rows={4}
          >
            {security && (
              <>
                <div className="flex items-center gap-3">
                  <IconTile icon={securityDone === security.length ? ShieldCheck : LifeBuoy} tone={securityDone === security.length ? "emerald" : "amber"} size="sm" />
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={security.length} aria-valuenow={securityDone} aria-label="Account protection progress">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(securityDone / security.length) * 100}%` }} />
                  </div>
                </div>
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800/70">
                  {security.map((item) => <CheckRow key={item.title} {...item} />)}
                </ul>
                {aiAvailable !== undefined && (
                  <div className="mt-3 flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <Sparkles size={16} className="mt-0.5 shrink-0 text-indigo-500" />
                    <p>
                      {!aiAvailable
                        ? "AI document reading is not set up on this server."
                        : user?.preferences?.aiEnabled
                          ? "AI document reading is on. Files are only sent when you ask."
                          : <>AI document reading is off. <Link to="/settings" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Turn it on in Settings</Link> to fill in forms from a scan.</>}
                    </p>
                  </div>
                )}
              </>
            )}
          </SectionCard>

          <Link
            to="/emergency"
            className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-900"
          >
            <IconTile icon={ClipboardList} tone="red" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">Emergency card</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {emergency.data?.cardLink ? "Public card is on. Print the QR code for your wallet." : "Share medical basics through a QR code"}
              </span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
