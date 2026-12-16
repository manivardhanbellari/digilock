import { BellRing, CheckCircle2, Landmark, Lock, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { FloatCard, Parallax } from "./landing/FloatCard";
import Photo from "./landing/Photo";
import Aurora from "./motion/Aurora";

const highlights = [
  [Lock, "Encrypted vault", "Documents and files are encrypted before they're stored."],
  [Share2, "Share on your terms", "Time-limited links with only the fields you choose."],
  [BellRing, "Never miss a renewal", "Reminders before passports, licences and policies expire."],
];

export default function AuthCard({ title, description, children }) {
  return (
    <div className="grid min-h-screen bg-white text-slate-900 lg:grid-cols-[1fr_1.05fr] dark:bg-[#0b1020] dark:text-slate-100">
      <aside className="relative isolate hidden overflow-hidden bg-[#1e1b6b] p-10 text-white lg:flex lg:flex-col xl:p-12">
        <Aurora variant="panel" grain />
        <Link to="/" className="relative flex w-fit items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-white/40">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><Landmark size={22} /></span>
          <span className="text-xl font-bold tracking-tight">DigiNest</span>
        </Link>

        <Parallax className="relative mx-auto my-10 w-full max-w-sm flex-1">
          <div className="relative mx-auto aspect-[4/5] max-h-[46vh] overflow-hidden rounded-[2rem] shadow-2xl shadow-indigo-950/40 ring-1 ring-white/30">
            <Photo name="woman-phone" priority sizes="24rem" alt="A woman in a sari smiling at her phone" />
          </div>
          <FloatCard depth={1.2} className="-left-8 top-8" cardClassName="flex items-center gap-3 pr-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"><BellRing size={16} /></span>
            <span>
              <span className="block text-sm font-semibold">Licence renewal</span>
              <span className="block text-xs text-slate-600 dark:text-slate-300">Due in 30 days</span>
            </span>
          </FloatCard>
          <FloatCard depth={-1} delay={2} className="-right-8 bottom-10" cardClassName="flex items-center gap-2.5 pr-4">
            <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-semibold">Aadhaar saved safely</span>
          </FloatCard>
        </Parallax>

        <div className="relative max-w-md">
          <h2 className="text-balance text-3xl font-bold leading-tight tracking-tight">Every important document, safe and ready when life needs it.</h2>
          <ul className="mt-7 space-y-4">
            {highlights.map(([Icon, heading, text]) => (
              <li key={heading} className="flex gap-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20 backdrop-blur"><Icon size={17} /></span>
                <span>
                  <span className="block font-semibold">{heading}</span>
                  <span className="block text-sm text-indigo-100">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="relative isolate flex items-center justify-center overflow-hidden px-4 py-10 sm:px-8">
        {/* A soft wash of colour on phones, where the brand panel is hidden */}
        <Aurora variant="subtle" />
        <main className="relative w-full max-w-md animate-page-in">
          <Link to="/" className="mb-10 flex w-fit items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25"><Landmark size={20} /></span>
            <span className="text-lg font-bold tracking-tight">DigiNest</span>
          </Link>
          <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{title}</h1>
          {description && <p className="mt-2 text-pretty text-slate-600 dark:text-slate-400">{description}</p>}
          <div className="mt-8 space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
