import { BellRing, CheckCircle2, Clock3, ScanText, Share2 } from "lucide-react";
import { FloatCard, Parallax } from "./FloatCard";
import Photo from "./Photo";

// The hero photo with a few product moments floating around it. Decorative; the text says it all.
export default function HeroVisual() {
  return (
    <Parallax className="relative mx-auto w-full max-w-[34rem] px-3 sm:px-8 lg:max-w-none lg:px-6">
      <div className="relative">
        <div className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-tr from-indigo-500/30 via-sky-400/20 to-violet-400/30 blur-2xl dark:from-indigo-500/30 dark:to-violet-500/20" aria-hidden="true" />
        <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-2xl shadow-indigo-950/20 ring-1 ring-white/70 sm:aspect-[5/4] lg:aspect-[1/1] dark:ring-white/10">
          <Photo name="family-hero" priority sizes="(min-width: 1024px) 40vw, 90vw" alt="Three generations of a family hugging and smiling together" className="object-[55%_30%]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/40 to-transparent" aria-hidden="true" />
        </div>

        <FloatCard depth={1.4} delay={0} className="-left-3 top-6 sm:-left-10 sm:top-10" cardClassName="flex items-center gap-3 pr-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"><BellRing size={18} /></span>
          <span>
            <span className="block text-sm font-semibold">Passport renewal</span>
            <span className="block text-xs text-slate-600 dark:text-slate-300">Due in 45 days</span>
          </span>
        </FloatCard>

        <FloatCard depth={-1.1} delay={1.5} className="-right-3 top-[38%] hidden min-[420px]:block sm:-right-10" cardClassName="w-52">
          <span className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300"><ScanText size={14} /> Scan read</span>
          <span className="mt-1.5 block text-sm font-semibold">PAN card</span>
          <span className="mt-2 flex flex-col gap-1.5">
            {["Name", "PAN number", "Date of birth"].map((field) => (
              <span key={field} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300"><CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" /> {field}</span>
            ))}
          </span>
        </FloatCard>

        <FloatCard depth={0.9} delay={3} className="-left-3 bottom-6 sm:-left-12 sm:bottom-12" cardClassName="w-60">
          <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><Share2 size={14} /> Shared with the visa office</span>
          <span className="mt-2 flex flex-wrap gap-1">
            {["Passport no.", "Expiry date"].map((field) => <span key={field} className="rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[11px] font-medium dark:bg-white/10">{field}</span>)}
          </span>
          <span className="mt-2 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300"><Clock3 size={12} /> Link ends in 7 days</span>
        </FloatCard>
      </div>
    </Parallax>
  );
}
