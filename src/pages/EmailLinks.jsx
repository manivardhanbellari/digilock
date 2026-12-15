import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { Button, buttonClass, Field, formData, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { api } from "../services/api";

// Tokens are in the part of the address after #, which browsers never send to servers
const useToken = () => useLocation().hash.slice(1);

export function ForgotPassword() {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  const submit = (event) => {
    const { email } = formData(event);
    run(async () => {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    });
  };
  return (
    <AuthCard title="Reset password">
      <Notice>{error}</Notice>
      {sent ? <Notice tone="success">If that email has an account, a reset link is on its way. It works for 1 hour.</Notice> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Button type="submit" disabled={busy} className="w-full">Send reset link</Button>
        </form>
      )}
      <Link to="/login" className={`${buttonClass("soft")} w-full`}>Back to login</Link>
    </AuthCard>
  );
}

export function ResetPassword() {
  const token = useToken();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const submit = (event) => {
    const { password } = formData(event);
    run(async () => {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    });
  };
  return (
    <AuthCard title="Choose a new password">
      <Notice>{error}</Notice>
      {done ? (
        <>
          <Notice tone="success">Your password was changed and all devices were logged out.</Notice>
          <Link to="/login" className={`${buttonClass()} w-full`}>Login</Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" />
          <Button type="submit" disabled={busy} className="w-full">Change password</Button>
        </form>
      )}
    </AuthCard>
  );
}

export function VerifyEmail() {
  const token = useToken();
  const { user, setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  // A button, because email scanners open links and would use up the token
  const verify = () =>
    run(async () => {
      await api.post("/auth/verify-email", { token });
      setDone(true);
      if (user) setUser((await api.get("/auth/me")).user);
    });
  return (
    <AuthCard title="Verify your email">
      <Notice>{error}</Notice>
      {done ? <Notice tone="success">Your email address is verified.</Notice> : <Button onClick={verify} disabled={busy} className="w-full">Verify email</Button>}
      <Link to={user ? "/dashboard" : "/login"} className={`${buttonClass("soft")} w-full`}>Continue</Link>
    </AuthCard>
  );
}
