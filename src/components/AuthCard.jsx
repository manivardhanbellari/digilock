import { ShieldCheck } from "lucide-react";

export default function AuthCard({ title, description, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-blue-50 via-white to-emerald-50 px-4 py-8 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-slate-100">
      <main className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white"><ShieldCheck size={28} /></div>
        <h1 className="mt-5 text-center text-3xl font-bold text-slate-950 dark:text-white">{title}</h1>
        {description && <p className="mt-2 text-center text-slate-500 dark:text-slate-400">{description}</p>}
        <div className="mt-6 space-y-4">{children}</div>
      </main>
    </div>
  );
}
