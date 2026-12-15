import { BellRing, Landmark, Lock, Share2 } from "lucide-react";
import { Link } from "react-router-dom";

const highlights = [
  [Lock, "Encrypted vault", "Every document and file is encrypted before it is stored."],
  [Share2, "Share on your terms", "Time-limited links, chosen fields only, and a full access history."],
  [BellRing, "Never miss a renewal", "Reminders before passports, licences and policies expire."],
];

export default function AuthCard({ title, description, children }) {
  return (
    <div className="grid min-h-screen bg-white text-slate-900 lg:grid-cols-[1fr_1.1fr] dark:bg-slate-950 dark:text-slate-100">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-emerald-600 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(255,255,255,0.18),transparent_40%),radial-gradient(circle_at_10%_90%,rgba(16,185,129,0.35),transparent_45%)]" />
        <Link to="/" className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><Landmark size={22} /></div>
          <span className="text-xl font-bold tracking-tight">DigiNest</span>
        </Link>
        <div className="relative mt-auto max-w-md">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">All your important documents, safe and ready when you need them.</h2>
          <ul className="mt-10 space-y-6">
            {highlights.map(([Icon, heading, text]) => (
              <li key={heading} className="flex gap-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20"><Icon size={18} /></div>
                <div>
                  <p className="font-semibold">{heading}</p>
                  <p className="mt-0.5 text-sm text-indigo-100">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-12 text-xs text-indigo-200">© {new Date().getFullYear()} DigiNest · Privacy first, always.</p>
      </aside>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <main className="w-full max-w-md">
          <Link to="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white"><Landmark size={20} /></div>
            <span className="text-lg font-bold tracking-tight">DigiNest</span>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{title}</h1>
          {description && <p className="mt-2 text-slate-500 dark:text-slate-400">{description}</p>}
          <div className="mt-8 space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
