import { ArrowLeft, HardDriveDownload, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import SuccessCheck from "../components/motion/SuccessCheck";
import { Button, Field, Notice, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { PasswordField } from "./EmailLinks";

const linkClass = "font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-300 dark:hover:text-indigo-200";

// Where to go after login: the page that sent the person here, if it is inside the app
function useReturnPath() {
  const from = useLocation().state?.from;
  const path = typeof from === "string" ? from : from ? `${from.pathname || ""}${from.search || ""}${from.hash || ""}` : "";
  return path.startsWith("/") && !path.startsWith("//") && path !== "/login" ? path : "/dashboard";
}

export default function Login() {
  const navigate = useNavigate();
  const returnPath = useReturnPath();
  const { user, loading, login, error: sessionError } = useAuth();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const emailInvalid = emailTouched && email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // Let the success tick play for a moment before opening the app
  useEffect(() => {
    if (!signedIn) return undefined;
    const timer = setTimeout(() => navigate(returnPath, { replace: true }), 700);
    return () => clearTimeout(timer);
  }, [signedIn, navigate, returnPath]);

  if (loading) return <div className="grid min-h-screen place-items-center bg-white dark:bg-[#0b1020]"><Spinner size={28} /></div>;
  if (user && !busy && !signedIn) return <Navigate to={returnPath} replace />;

  if (signedIn) {
    return (
      <AuthCard title="You're in" description="Opening your document vault…">
        <div className="grid place-items-center py-10"><SuccessCheck size={88} label="Logged in" /></div>
      </AuthCard>
    );
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      if (await login(email, password, needsCode ? code : undefined)) setSignedIn(true);
      else setNeedsCode(true);
    });
  };

  const startOver = () => {
    setNeedsCode(false);
    setCode("");
    setPassword("");
  };

  if (needsCode) {
    return (
      <AuthCard title="Two-step verification" description="Your account is protected with two-step login. Enter the 6-digit code from your authenticator app.">
        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-sm text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100">
          <ShieldCheck size={18} className="shrink-0" />
          <span className="min-w-0 truncate">Signing in as <strong>{email}</strong></span>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Notice>{error}</Notice>
          <Field
            label="Authentication code"
            hint="Lost your phone? Enter one of your recovery codes instead. Each one works once."
            required
            autoFocus
            autoComplete="one-time-code"
            inputMode="text"
            spellCheck={false}
            maxLength={40}
            placeholder="123 456"
            className="[&_input]:text-center [&_input]:font-mono [&_input]:text-lg [&_input]:tracking-[0.3em]"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Button type="submit" size="lg" loading={busy} className="w-full">Verify and log in</Button>
        </form>
        <Button tone="ghost" className="w-full" onClick={startOver}><ArrowLeft size={16} /> Use a different account</Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Welcome back" description="Log in to open your document vault.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Notice>{error || sessionError}</Notice>
        <Field
          label="Email"
          type="email"
          required
          autoFocus
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setEmailTouched(true)}
          aria-invalid={emailInvalid || undefined}
          hint={emailInvalid ? <span className="text-red-600 dark:text-red-400">Enter a full email address, like name@example.com.</span> : null}
        />
        <PasswordField
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aside={<Link className={linkClass} to="/forgot-password">Forgot password?</Link>}
        />
        <Button type="submit" size="lg" loading={busy} className="w-full">Log in</Button>
      </form>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">New to DigiNest? <Link className={linkClass} to="/register">Create a free account</Link></p>
      <div className="relative py-2 text-center text-xs uppercase tracking-wide text-slate-400 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-slate-200 dark:before:bg-slate-800">
        <span className="relative bg-white px-3 dark:bg-[#0b1020]">No internet?</span>
      </div>
      <Link to="/offline" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/30">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><HardDriveDownload size={18} /></span>
        <span>
          <span className="block font-semibold text-slate-800 dark:text-slate-100">Open offline documents</span>
          <span className="block text-slate-500 dark:text-slate-400">Copies you saved on this device</span>
        </span>
      </Link>
    </AuthCard>
  );
}
