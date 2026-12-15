import { Check, Copy, Download, KeyRound, Laptop, LogOut, MonitorSmartphone, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { confirmAction, toast } from "../../lib/dialogs";
import { api } from "../../services/api";
import LoadState from "../LoadState";
import { Badge, Button, Field, formatTime, Modal, Notice } from "../ui";
import { Row, Section } from "./parts";

const PasswordField = (props) => <Field label="Your password" name="password" type="password" required autoComplete="current-password" {...props} />;

export function PasswordSection({ onChanged }) {
  const { busy, error, run } = useAction();
  const [mismatch, setMismatch] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { password, newPassword, repeat } = Object.fromEntries(new FormData(form));
    setMismatch(newPassword !== repeat);
    if (newPassword !== repeat) return;
    run(async () => {
      await api.post("/account/password", { password, newPassword });
      form.reset();
      toast("Password changed. Other devices were logged out.");
      onChanged?.();
    });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 p-5 sm:px-6 md:grid-cols-3">
      <div className="md:col-span-3">
        <p className="font-medium text-slate-900 dark:text-white">Change password</p>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Changing it logs you out on every other device.</p>
      </div>
      <PasswordField label="Current password" />
      <Field label="New password" name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" hint="At least 8 characters" />
      <Field label="Repeat new password" name="repeat" type="password" required minLength={8} maxLength={72} autoComplete="new-password" onChange={() => setMismatch(false)} />
      <div className="space-y-3 md:col-span-3">
        {mismatch && <Notice>The new passwords don't match.</Notice>}
        <Notice>{error}</Notice>
        <Button type="submit" loading={busy}><KeyRound size={16} /> Change password</Button>
      </div>
    </form>
  );
}

function CopyButton({ text, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 2000); },
      () => toast("Couldn't copy. Please select the text and copy it.", "error"),
    );
  return <Button tone="outline" size="sm" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : label}</Button>;
}

function RecoveryCodes({ codes, onClose }) {
  const text = `DigiNest recovery codes\nEach code works once. Keep them somewhere safe.\n\n${codes.join("\n")}\n`;
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "diginest-recovery-codes.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <Modal title="Save your recovery codes" description="If you lose your phone, each of these codes lets you log in once. They won't be shown again." onClose={onClose}>
      <ul className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-4 font-mono text-sm tracking-wider text-slate-800 dark:bg-slate-950 dark:text-slate-200">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <CopyButton text={codes.join("\n")} label="Copy all" />
        <Button tone="outline" size="sm" onClick={download}><Download size={14} /> Download .txt</Button>
      </div>
      <div className="mt-6 flex justify-end"><Button onClick={onClose}>I've saved them</Button></div>
    </Modal>
  );
}

export function TwoFactorSection() {
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [step, setStep] = useState("idle"); // idle | password | scan | disable
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const reset = () => { setStep("idle"); setSetup(null); };

  const start = (event) => {
    event.preventDefault();
    const { password } = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => { setSetup(await api.post("/account/two-factor/setup", { password })); setStep("scan"); });
  };
  const enable = (event) => {
    event.preventDefault();
    const { code } = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      const result = await api.post("/account/two-factor/enable", { code });
      setUser(result.user);
      setRecoveryCodes(result.recoveryCodes);
      reset();
      toast("Two-step login is on");
    });
  };
  const disable = async (event) => {
    event.preventDefault();
    const { password } = Object.fromEntries(new FormData(event.currentTarget));
    const ok = await confirmAction({ title: "Turn off two-step login?", message: "Your account will only be protected by your password. Your recovery codes will stop working.", confirmLabel: "Turn off", tone: "danger" });
    if (!ok) return;
    run(async () => {
      setUser((await api.post("/account/two-factor/disable", { password })).user);
      reset();
      toast("Two-step login is off", "info");
    });
  };

  const enabled = user.twoFactorEnabled;
  return (
    <>
      <Row
        title={<span className="inline-flex flex-wrap items-center gap-2">Two-step login {enabled ? <Badge tone="green" icon={ShieldCheck}>On</Badge> : <Badge tone="slate">Off</Badge>}</span>}
        description={enabled ? "You enter a code from your authenticator app when you log in, and before sensitive actions like sharing or deleting." : "Ask for a code from an authenticator app (such as Google Authenticator or Microsoft Authenticator) when you log in."}
      >
        {step === "idle" && (enabled ? <Button tone="danger" onClick={() => setStep("disable")}>Turn off</Button> : <Button onClick={() => setStep("password")}><ShieldCheck size={16} /> Set up</Button>)}
      </Row>

      {step === "password" && (
        <form onSubmit={start} className="space-y-4 bg-slate-50/60 p-5 sm:px-6 dark:bg-slate-950/40">
          <p className="text-sm text-slate-600 dark:text-slate-300">Enter your password to start setting up two-step login.</p>
          <div className="max-w-sm"><PasswordField autoFocus /></div>
          <Notice>{error}</Notice>
          <div className="flex gap-2"><Button type="submit" loading={busy}>Continue</Button><Button tone="ghost" onClick={reset}>Cancel</Button></div>
        </form>
      )}

      {step === "scan" && setup && (
        <form onSubmit={enable} className="grid gap-6 bg-slate-50/60 p-5 sm:px-6 md:grid-cols-[auto_1fr] dark:bg-slate-950/40">
          <div className="mx-auto">
            <img src={setup.qrCode} alt="QR code to scan with your authenticator app" className="h-44 w-44 rounded-xl bg-white p-2 ring-1 ring-slate-200 dark:ring-slate-700" />
          </div>
          <div className="space-y-4">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              <li>Open your authenticator app and scan the QR code.</li>
              <li>Can't scan? Enter this key by hand instead.</li>
              <li>Type the 6-digit code the app shows.</li>
            </ol>
            <div className="flex flex-wrap items-center gap-2">
              <code className="break-all rounded-lg bg-white px-3 py-1.5 font-mono text-sm tracking-wider text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">{setup.secret.match(/.{1,4}/g).join(" ")}</code>
              <CopyButton text={setup.secret} label="Copy key" />
            </div>
            <div className="max-w-[12rem]">
              <Field label="6-digit code" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\s*\d{3}\s?\d{3}\s*" maxLength={7} placeholder="123456" autoFocus />
            </div>
            <Notice>{error}</Notice>
            <div className="flex gap-2"><Button type="submit" loading={busy}>Turn on</Button><Button tone="ghost" onClick={reset}>Cancel</Button></div>
          </div>
        </form>
      )}

      {step === "disable" && (
        <form onSubmit={disable} className="space-y-4 bg-slate-50/60 p-5 sm:px-6 dark:bg-slate-950/40">
          <p className="text-sm text-slate-600 dark:text-slate-300">Enter your password to turn off two-step login. You may also be asked for a code from your app.</p>
          <div className="max-w-sm"><PasswordField autoFocus /></div>
          <Notice>{error}</Notice>
          <div className="flex gap-2"><Button type="submit" tone="solidDanger" loading={busy}>Turn off two-step login</Button><Button tone="ghost" onClick={reset}>Cancel</Button></div>
        </form>
      )}

      {recoveryCodes && <RecoveryCodes codes={recoveryCodes} onClose={() => setRecoveryCodes(null)} />}
    </>
  );
}

export function SecuritySection({ onPasswordChanged }) {
  return (
    <Section id="security" icon={ShieldCheck} title="Security" description="Protect your account with a strong password and two-step login.">
      <PasswordSection onChanged={onPasswordChanged} />
      <TwoFactorSection />
    </Section>
  );
}

// Friendly name for a browser's user agent string, such as "Chrome on Windows"
function describeDevice(agent = "") {
  const browser = [[/Edg\//, "Edge"], [/OPR\/|Opera/, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/Chrome\//, "Chrome"], [/Firefox\//, "Firefox"], [/Safari\//, "Safari"], [/curl/i, "Command line"]].find(([pattern]) => pattern.test(agent))?.[1];
  const system = [[/Windows/, "Windows"], [/Android/, "Android"], [/iPhone|iPad|iPod/, "iOS"], [/Mac OS X|Macintosh/, "macOS"], [/CrOS/, "ChromeOS"], [/Linux/, "Linux"]].find(([pattern]) => pattern.test(agent))?.[1];
  const name = browser && system ? `${browser} on ${system}` : browser || system || "Unknown device";
  return { name, mobile: /Mobi|Android|iPhone|iPod/.test(agent) };
}

export function SessionsSection({ version = 0 }) {
  const { data, loading, error, reload } = useLoad(`/account/sessions?v=${version}`);
  const [busyId, setBusyId] = useState(null);

  async function end(session) {
    const all = !session;
    const ok = await confirmAction(
      all
        ? { title: "Log out all other devices?", message: "Every other browser and phone will need to log in again.", confirmLabel: "Log out others", tone: "danger" }
        : { title: "Log out this device?", message: `${describeDevice(session.userAgent).name} will need to log in again.`, confirmLabel: "Log out", tone: "danger" },
    );
    if (!ok) return;
    setBusyId(all ? "all" : session.id);
    try {
      await api.delete(all ? "/account/sessions" : `/account/sessions/${encodeURIComponent(session.id)}`);
      toast(all ? "Logged out of all other devices" : "Device logged out");
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  const others = data?.sessions.filter((session) => !session.current).length || 0;
  return (
    <Section id="sessions" icon={MonitorSmartphone} title="Logged-in devices" description="Where your account is logged in right now. Log out anything you don't recognise.">
      {loading || error ? (
        <div className="p-5 sm:px-6"><LoadState error={error} onRetry={reload} rows={2} /></div>
      ) : (
        <>
          {data.sessions.map((session) => {
            const { name, mobile } = describeDevice(session.userAgent);
            const Icon = mobile ? Smartphone : Laptop;
            return (
              <div key={session.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-5 sm:px-6">
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${session.current ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}><Icon size={19} /></div>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900 dark:text-white">{name}{session.current && <Badge tone="green">This device</Badge>}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Last active {formatTime(session.lastUsedAt)} · IP {session.ip || "unknown"}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Logged in {formatTime(session.createdAt)}</p>
                </div>
                {!session.current && <Button tone="danger" size="sm" loading={busyId === session.id} disabled={Boolean(busyId)} onClick={() => end(session)}><LogOut size={14} /> Log out</Button>}
              </div>
            );
          })}
          {others > 0 && (
            <div className="flex justify-end p-5 sm:px-6">
              <Button tone="danger" loading={busyId === "all"} disabled={Boolean(busyId)} onClick={() => end(null)}>Log out all other devices</Button>
            </div>
          )}
        </>
      )}
    </Section>
  );
}
