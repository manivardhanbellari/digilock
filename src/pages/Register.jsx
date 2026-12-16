import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { Button, Field, Notice, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { PasswordField, PasswordStrength } from "./EmailLinks";

const linkClass = "font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-300 dark:hover:text-indigo-200";

export default function Register() {
  const navigate = useNavigate();
  const { user, loading, register } = useAuth();
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [mismatch, setMismatch] = useState(false);
  const [created, setCreated] = useState(false);

  if (loading) return <div className="grid min-h-screen place-items-center bg-white dark:bg-slate-950"><Spinner size={28} /></div>;
  // A new account goes on to the setup questions; someone already logged in goes home
  if (user && !busy) return <Navigate to={created ? "/onboarding" : "/dashboard"} replace />;

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (key === "confirm" || key === "password") setMismatch(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (form.password !== form.confirm) return setMismatch(true);
    run(async () => {
      await register(form.name.trim(), form.email, form.password);
      setCreated(true);
      navigate("/onboarding", { replace: true });
    });
  };

  return (
    <AuthCard title="Create your account" description="Free and private. We'll send a link to verify your email.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Notice>{error}</Notice>
        <Field label="Full name" required autoFocus maxLength={100} autoComplete="name" placeholder="Your name" value={form.name} onChange={update("name")} />
        <Field label="Email" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={update("email")} />
        <PasswordField label="Password" required minLength={8} autoComplete="new-password" value={form.password} onChange={update("password")} />
        <PasswordStrength password={form.password} />
        <PasswordField
          label="Confirm password"
          required
          minLength={8}
          autoComplete="new-password"
          value={form.confirm}
          onChange={update("confirm")}
          aria-invalid={mismatch || undefined}
          hint={mismatch ? <span className="text-red-600 dark:text-red-400">The passwords don't match.</span> : null}
        />
        <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
      </form>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">Your documents are encrypted before they are stored. Only you, and the people you choose, can see them.</p>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">Already have an account? <Link className={linkClass} to="/login">Log in</Link></p>
    </AuthCard>
  );
}
