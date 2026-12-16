import { CheckCircle2, Eye, EyeOff, MailCheck, XCircle } from "lucide-react";
import { useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import SuccessCheck from "../components/motion/SuccessCheck";
import { Button, buttonClass, Field, formData, inputClass, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { toast } from "../lib/dialogs";
import { api } from "../services/api";

const authLinkClass = "font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-300 dark:hover:text-indigo-200";

// Tokens are in the part of the address after #, which browsers never send to servers
const useToken = () => useLocation().hash.slice(1);

/** Password input with a show/hide button. `aside` sits to the right of the label. */
export function PasswordField({ label, hint, aside, className = "", ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
          {props.required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
        </label>
        {aside && <span className="text-sm">{aside}</span>}
      </div>
      <div className="relative mt-1.5">
        <input id={id} type={visible ? "text" : "password"} className={`${inputClass} pr-11`} {...props} />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          title={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-slate-400 transition hover:text-slate-700 focus-visible:text-indigo-600 focus-visible:outline-none dark:hover:text-slate-200"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </div>
  );
}

const strengthLevels = [
  ["Too short", "bg-red-500", "text-red-600 dark:text-red-400"],
  ["Weak", "bg-red-500", "text-red-600 dark:text-red-400"],
  ["Fair", "bg-amber-500", "text-amber-600 dark:text-amber-400"],
  ["Good", "bg-emerald-500", "text-emerald-600 dark:text-emerald-400"],
  ["Strong", "bg-emerald-600", "text-emerald-700 dark:text-emerald-400"],
];

/** Four-bar strength hint. The server only requires 8 characters; the rest is advice. */
export function PasswordStrength({ password }) {
  if (!password) return <p className="text-xs text-slate-500 dark:text-slate-400">Use at least 8 characters. A longer phrase is stronger.</p>;
  let score = 0;
  if (password.length >= 8) {
    score = 1;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
    if (password.length >= 16) score = Math.max(score, 3);
  }
  const [label, bar, text] = strengthLevels[score];
  return (
    <div aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full transition-colors ${score >= step ? bar : "bg-slate-200 dark:bg-slate-800"}`} />
        ))}
      </div>
      <p className={`mt-1.5 text-xs font-medium ${text}`}>
        Password strength: {label}
        {score === 0 && <span className="font-normal text-slate-500 dark:text-slate-400"> (at least 8 characters)</span>}
      </p>
    </div>
  );
}

function ResultPanel({ tone, title, children }) {
  const success = tone === "success";
  const Icon = success ? CheckCircle2 : XCircle;
  return (
    <div role={success ? "status" : "alert"} className="flex flex-col items-center rounded-2xl border border-slate-200/70 bg-slate-50/80 px-6 py-8 text-center animate-page-in dark:border-white/10 dark:bg-white/[0.04]">
      {success ? (
        <SuccessCheck size={64} label={title} />
      ) : (
        <div className="grid h-14 w-14 animate-pop-in place-items-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300">
          <Icon size={28} />
        </div>
      )}
      <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{children}</p>
    </div>
  );
}

const MissingLink = ({ what, retryTo, retryLabel }) => (
  <>
    <ResultPanel tone="error" title="This link is incomplete">
      The {what} link is missing its security code. Open the link from your email again, making sure the whole address was copied.
    </ResultPanel>
    {retryTo && <Link to={retryTo} className={`${buttonClass()} w-full`}>{retryLabel}</Link>}
  </>
);

export function ForgotPassword() {
  const { busy, error, run } = useAction();
  const [sentTo, setSentTo] = useState("");
  const submit = (event) => {
    const { email } = formData(event);
    run(async () => {
      await api.post("/auth/forgot-password", { email });
      setSentTo(email);
    });
  };
  return (
    <AuthCard title="Forgot your password?" description="Enter the email you registered with and we'll send you a link to choose a new one.">
      {sentTo ? (
        <>
          <div className="flex flex-col items-center rounded-2xl border border-slate-200/70 bg-slate-50/80 px-6 py-8 text-center animate-page-in dark:border-white/10 dark:bg-white/[0.04]" role="status">
            <div className="grid h-14 w-14 animate-pop-in place-items-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><MailCheck size={28} /></div>
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">Check your inbox</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              If <span className="font-medium text-slate-700 dark:text-slate-200">{sentTo}</span> has an account, a reset link is on its way. It works for 1 hour. Check your spam folder if you don't see it.
            </p>
          </div>
          <Button tone="outline" className="w-full" onClick={() => setSentTo("")}>Use a different email</Button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Notice>{error}</Notice>
          <Field label="Email" name="email" type="email" required autoFocus autoComplete="email" placeholder="you@example.com" />
          <Button type="submit" loading={busy} size="lg" className="w-full">Send reset link</Button>
        </form>
      )}
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">Remembered it? <Link to="/login" className={authLinkClass}>Back to login</Link></p>
    </AuthCard>
  );
}

export function ResetPassword() {
  const token = useToken();
  const { setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const [done, setDone] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    if (password !== confirm) return setMismatch(true);
    run(async () => {
      await api.post("/auth/reset-password", { token, password });
      setUser(null); // the server logged out every device, including this one
      setDone(true);
    });
  };

  if (!token) {
    return (
      <AuthCard title="Choose a new password">
        <MissingLink what="password reset" retryTo="/forgot-password" retryLabel="Request a new link" />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" description={done ? undefined : "Pick a password you don't use anywhere else."}>
      {done ? (
        <>
          <ResultPanel tone="success" title="Password changed">For your safety, every device was logged out. Log in again with your new password.</ResultPanel>
          <Link to="/login" className={`${buttonClass("primary", "lg")} w-full`}>Go to login</Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Notice>{error}</Notice>
          {error && <p className="text-sm text-slate-500 dark:text-slate-400">Link expired? <Link to="/forgot-password" className={authLinkClass}>Request a new one</Link></p>}
          <PasswordField label="New password" required minLength={8} autoFocus autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <PasswordStrength password={password} />
          <PasswordField
            label="Confirm new password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setMismatch(false); }}
            aria-invalid={mismatch || undefined}
            hint={mismatch ? <span className="text-red-600 dark:text-red-400">The passwords don't match.</span> : null}
          />
          <Button type="submit" loading={busy} size="lg" className="w-full">Change password</Button>
        </form>
      )}
    </AuthCard>
  );
}

export function VerifyEmail() {
  const token = useToken();
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  const resend = useAction();
  const [done, setDone] = useState(false);
  const continueTo = user ? "/dashboard" : "/login";

  // A button, because email scanners open links and would use up the token
  const verify = () =>
    run(async () => {
      await api.post("/auth/verify-email", { token });
      setDone(true);
      if (user) setUser((await api.get("/auth/me")).user);
    });

  const resendLink = () =>
    resend.run(async () => {
      await api.post("/auth/resend-verification");
      toast("A new verification link is on its way");
    });

  if (user?.emailVerified && !done) {
    return (
      <AuthCard title="Verify your email">
        <ResultPanel tone="success" title="Already verified">{user.email} is already verified. You're all set.</ResultPanel>
        <Link to="/dashboard" className={`${buttonClass("primary", "lg")} w-full`}>Go to dashboard</Link>
      </AuthCard>
    );
  }

  if (!token) {
    return (
      <AuthCard title="Verify your email">
        <MissingLink what="verification" retryTo={continueTo} retryLabel={user ? "Back to dashboard" : "Go to login"} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Verify your email" description={done ? undefined : "Confirm this email address belongs to you. Verified addresses can receive document requests, family invitations and emergency access."}>
      {done ? (
        <>
          <ResultPanel tone="success" title="Email verified">Thanks! Your email address is now verified.</ResultPanel>
          <Link to={continueTo} className={`${buttonClass("primary", "lg")} w-full`}>{user ? "Go to dashboard" : "Log in"}</Link>
        </>
      ) : error ? (
        <>
          <ResultPanel tone="error" title="Couldn't verify">{error}</ResultPanel>
          {user ? (
            <Button size="lg" className="w-full" loading={resend.busy} onClick={resendLink}>Send a new link</Button>
          ) : (
            <p className="text-center text-sm text-slate-500 dark:text-slate-400">Log in to send yourself a new verification link from the banner at the top of the app.</p>
          )}
          <Notice>{resend.error}</Notice>
          <Link to={continueTo} className={`${buttonClass("outline")} w-full`}>{user ? "Back to dashboard" : "Go to login"}</Link>
        </>
      ) : (
        <Button size="lg" onClick={verify} loading={busy} className="w-full"><MailCheck size={18} /> Verify my email</Button>
      )}
    </AuthCard>
  );
}
