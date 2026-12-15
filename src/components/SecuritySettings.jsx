import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { clearOffline } from "../lib/offlineVault";
import { api, LONG_TIMEOUT } from "../services/api";
import LoadState from "./LoadState";
import { Button, Card, Field, formatTime, formData, Notice } from "./ui";

const preferences = [
  ["accessAlerts", "Email me when someone opens a shared document"],
  ["reminderEmails", "Email me expiry reminders"],
  ["aiEnabled", "Allow AI features (you still agree each time before a document is sent to Anthropic's Claude)"],
];

const Password = (props) => <Field label="Your password" name="password" type="password" required autoComplete="current-password" {...props} />;

export default function SecuritySettings() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Preferences />
      <TwoFactor />
      <Sessions />
      <ChangePassword />
      <YourData />
    </div>
  );
}

function Preferences() {
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <Card title="Email and privacy">
      <div className="space-y-4">
        {!user.emailVerified && (
          <Notice tone="info">
            Your email isn't verified. You need this for family, requests and emergency access.
            <Button tone="soft" className="mt-3" disabled={busy || sent} onClick={() => run(async () => { await api.post("/auth/resend-verification"); setSent(true); })}>{sent ? "Email sent" : "Send verification email"}</Button>
          </Notice>
        )}
        {preferences.map(([key, label]) => (
          <label key={key} className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-indigo-600" disabled={busy} checked={user.preferences[key]} onChange={(event) => { const { checked } = event.target; run(async () => setUser((await api.patch("/account/preferences", { [key]: checked })).user)); }} /> {label}</label>
        ))}
        <Notice>{error}</Notice>
      </div>
    </Card>
  );
}

function TwoFactor() {
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const start = (event) => { const body = formData(event); run(async () => setSetup(await api.post("/account/two-factor/setup", body))); };
  const enable = (event) => {
    const body = formData(event);
    run(async () => {
      const result = await api.post("/account/two-factor/enable", body);
      setRecoveryCodes(result.recoveryCodes);
      setSetup(null);
      setUser(result.user);
    });
  };
  const disable = (event) => { const body = formData(event); run(async () => { setUser((await api.post("/account/two-factor/disable", body)).user); setRecoveryCodes(null); }); };
  return (
    <Card title={`Two-step login: ${user.twoFactorEnabled ? "on" : "off"}`}>
      <div className="space-y-4">
        <Notice>{error}</Notice>
        {recoveryCodes && <Notice tone="success">Save these recovery codes somewhere safe. Each works once if you lose your phone.<code className="mt-3 grid grid-cols-2 gap-2">{recoveryCodes.map((code) => <span key={code}>{code}</span>)}</code></Notice>}
        {user.twoFactorEnabled ? (
          <form key="off" onSubmit={disable} className="space-y-4"><Password /><Button type="submit" tone="danger" disabled={busy}>Turn off</Button></form>
        ) : setup ? (
          <form key="enable" onSubmit={enable} className="space-y-4">
            <p>Scan this with an authenticator app, then enter the code it shows.</p>
            <img src={setup.qrCode} alt="QR code for your authenticator app" className="rounded-xl" />
            <p className="break-all text-sm">Or enter this key: <code>{setup.secret}</code></p>
            <Field label="6-digit code" name="code" required inputMode="numeric" autoComplete="one-time-code" />
            <Button type="submit" disabled={busy}>Turn on</Button>
          </form>
        ) : (
          <form key="start" onSubmit={start} className="space-y-4"><p>Ask for a code from your phone at login and before sharing or deleting.</p><Password /><Button type="submit" disabled={busy}>Set up</Button></form>
        )}
      </div>
    </Card>
  );
}

function Sessions() {
  const { data, loading, error: loadError, reload } = useLoad("/account/sessions");
  const { busy, error, run } = useAction();
  const end = (path) => run(async () => { await api.delete(path); reload(); });
  return (
    <Card title="Logged-in devices">
      {loading || loadError ? <LoadState error={loadError} /> : (
        <div className="space-y-4">
          {data.sessions.map((session) => (
            <div key={session.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 text-sm dark:border-slate-800">
              <span className="min-w-0"><b>{session.current ? "This device" : "Other device"}</b><span className="block break-words text-slate-500 dark:text-slate-400">{session.userAgent}</span>Last used {formatTime(session.lastUsedAt)}, IP {session.ip}</span>
              {!session.current && <Button tone="danger" disabled={busy} onClick={() => end(`/account/sessions/${session.id}`)}>Log out</Button>}
            </div>
          ))}
          <Notice>{error}</Notice>
          {data.sessions.length > 1 && <Button tone="danger" disabled={busy} onClick={() => end("/account/sessions")}>Log out all other devices</Button>}
        </div>
      )}
    </Card>
  );
}

function ChangePassword() {
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const submit = (event) => {
    const form = event.currentTarget;
    const body = formData(event);
    setDone(false);
    run(async () => { await api.post("/account/password", body); form.reset(); setDone(true); });
  };
  return (
    <Card title="Change password">
      <form onSubmit={submit} className="space-y-4">
        <Password label="Current password" />
        <Field label="New password" name="newPassword" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" />
        <Notice>{error}</Notice>
        {done && <Notice tone="success">Password changed. Other devices were logged out.</Notice>}
        <Button type="submit" disabled={busy}>Change password</Button>
      </form>
    </Card>
  );
}

function YourData() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { busy, error, run } = useAction();
  const download = () => run(async () => {
    const url = URL.createObjectURL(await api.get("/account/export", { responseType: "blob", timeout: LONG_TIMEOUT }));
    Object.assign(document.createElement("a"), { href: url, download: "diginest-export.zip" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const remove = (event) => {
    const body = formData(event);
    run(async () => {
      await api.delete("/account", { data: body });
      await clearOffline().catch(() => {});
      navigate("/");
      setUser(null);
    });
  };
  return (
    <Card title="Your data">
      <div className="space-y-4">
        <p>Download everything, including all files, as a ZIP. It isn't encrypted, so store it safely.</p>
        <Button tone="soft" disabled={busy} onClick={download}>Download my data</Button>
        <details className="rounded-2xl border border-red-200 p-4 dark:border-red-900">
          <summary className="cursor-pointer font-semibold text-red-700 dark:text-red-300">Delete my account</summary>
          <form onSubmit={remove} className="mt-4 space-y-4">
            <p>This permanently deletes your documents, files, shares and history.</p>
            <Password />
            <Field label="Type DELETE to confirm" name="confirm" required autoComplete="off" />
            <Button type="submit" tone="danger" disabled={busy}>Delete everything</Button>
          </form>
        </details>
        <Notice>{error}</Notice>
      </div>
    </Card>
  );
}
