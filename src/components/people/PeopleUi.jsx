import { MailWarning } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { toast } from "../../lib/dialogs";
import { useAction } from "../../hooks/useAction";
import { api } from "../../services/api";
import { Button } from "../ui";

const avatarTones = [
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-200",
  "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-200",
  "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-200",
];

const initials = (name = "") =>
  name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "?";

/** Round initials avatar. The colour is stable for the same name. */
export function Avatar({ name, size = "md" }) {
  const hash = [...(name || "")].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base" };
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${sizes[size]} ${avatarTones[hash % avatarTones.length]}`}>
      {initials(name)}
    </span>
  );
}

/** Avatar with a name and a secondary line, truncating on small screens. */
export function Person({ name, detail, size }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} size={size} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900 dark:text-white">{name}</p>
        {detail && <p className="truncate text-sm text-slate-500 dark:text-slate-400">{detail}</p>}
      </div>
    </div>
  );
}

/** Label and value pair used inside list rows. */
export function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-700 dark:text-slate-200">{children}</dd>
    </div>
  );
}

/**
 * Explains why a feature needs a verified email, with a way to resend the
 * link and to refresh once it has been opened. Renders nothing when verified.
 */
export function VerifyEmailNotice({ feature }) {
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  if (!user || user.emailVerified) return null;

  const resend = () => run(async () => {
    await api.post("/auth/resend-verification");
    toast(`Verification email sent to ${user.email}`);
  });
  const refresh = () => run(async () => {
    const data = await api.get("/auth/me");
    setUser(data.user);
    toast(data.user.emailVerified ? "Email verified" : "Not verified yet. Open the link in the email first.", data.user.emailVerified ? "success" : "info");
  });

  return (
    <div role="status" className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-amber-900 dark:bg-amber-950/50">
      <div className="flex min-w-0 flex-1 gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200"><MailWarning size={20} /></span>
        <div className="min-w-0 text-sm text-amber-900 dark:text-amber-100">
          <p className="font-semibold">Verify your email to use {feature}</p>
          <p className="mt-0.5 text-amber-800 dark:text-amber-200">
            People are matched by email address, so DigiNest needs to know <b className="break-all">{user.email}</b> is yours. Open the link we emailed you.
          </p>
          {error && <p role="alert" className="mt-1 font-medium text-red-700 dark:text-red-300">{error}</p>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button size="sm" tone="outline" disabled={busy} onClick={refresh}>I've verified it</Button>
        <Button size="sm" disabled={busy} onClick={resend}>Resend email</Button>
      </div>
    </div>
  );
}
