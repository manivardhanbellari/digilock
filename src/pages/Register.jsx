import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import { Button, Field, formData, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { busy, error, run } = useAction();

  const handleSubmit = (event) => {
    const { name, email, password } = formData(event);
    run(async () => {
      await register(name, email, password);
      navigate("/dashboard");
    });
  };

  return (
    <AuthCard title="Create your nest" description="Keep your important documents private and organised.">
      <Notice>{error}</Notice>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" name="name" required maxLength={100} autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" />
        <Button type="submit" disabled={busy} className="w-full">{busy ? "Creating account..." : "Register"}</Button>
      </form>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">Already registered? <Link className="font-semibold text-indigo-600 dark:text-indigo-300" to="/login">Login</Link></p>
    </AuthCard>
  );
}
