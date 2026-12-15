import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { Button, Field, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";

const linkClass = "font-semibold text-indigo-600 dark:text-indigo-300";

export default function Login() {
  const navigate = useNavigate();
  const { login, error: sessionError } = useAuth();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      if (await login(email, password, code || undefined)) navigate("/dashboard");
      else setNeedsCode(true);
    });
  };

  return (
    <AuthCard title="Welcome back" description="Login to your DigiNest account">
      <Notice>{error || sessionError}</Notice>
      <form onSubmit={handleSubmit} className="space-y-4">
        {needsCode ? (
          <Field key="code" label="Two-step code" hint="From your authenticator app, or use a recovery code" required autoFocus autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
        ) : (
          <>
            <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </>
        )}
        <Button type="submit" disabled={busy} className="w-full">{busy ? "Logging in..." : "Login"}</Button>
      </form>
      <p className="text-center text-sm"><Link className={linkClass} to="/forgot-password">Forgot password?</Link></p>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">New to DigiNest? <Link className={linkClass} to="/register">Create an account</Link></p>
      <p className="text-center text-sm"><Link className={linkClass} to="/offline">Open offline documents</Link></p>
    </AuthCard>
  );
}
