import { Check } from "lucide-react";
import { Reveal } from "../motion/Reveal";
import { Parallax } from "./FloatCard";
import Photo from "./Photo";

/**
 * A feature told with a photo: text on one side, picture (plus a floating product card) on the other.
 * @param {{ eyebrow: string, title: string, text: string, points: string[], photo: string, alt: string, flip?: boolean, card?: React.ReactNode, portrait?: boolean }} props
 */
export default function Spotlight({ eyebrow, title, text, points, photo, alt, flip = false, card, portrait = false }) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <Reveal className={flip ? "lg:order-2" : ""}>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{eyebrow}</p>
        <h3 className="mt-3 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">{title}</h3>
        <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
        <ul className="mt-7 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex gap-3 text-slate-700 dark:text-slate-200">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-600/10 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300"><Check size={14} strokeWidth={3} /></span>
              {point}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={120} className={flip ? "lg:order-1" : ""}>
        <Parallax className="relative mx-auto max-w-lg px-3 sm:px-6">
          <div className={`relative overflow-hidden rounded-[2rem] shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 dark:shadow-black/40 dark:ring-white/10 ${portrait ? "aspect-[4/5]" : "aspect-[4/3]"}`}>
            <Photo name={photo} alt={alt} sizes="(min-width: 1024px) 34rem, 90vw" />
          </div>
          {card}
        </Parallax>
      </Reveal>
    </div>
  );
}
