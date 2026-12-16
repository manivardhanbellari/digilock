// Softly moving colour background. Place inside a `relative` parent; it fills it and ignores the pointer.
// Colours stay in one family (indigo, sky, violet) with a small warm touch, so it never looks busy.

const palettes = {
  // Landing hero and big sections
  hero: [
    { c: "rgb(99 102 241 / 0.7)", size: "55vmax", top: "-30%", left: "-15%", d: "22s" },
    { c: "rgb(56 189 248 / 0.6)", size: "48vmax", top: "-20%", left: "40%", d: "26s", delay: "-6s", x1: "-10%", y1: "10%" },
    { c: "rgb(192 132 252 / 0.55)", size: "45vmax", top: "25%", left: "62%", d: "24s", delay: "-12s", x1: "-8%", y1: "-10%" },
    { c: "rgb(251 191 36 / 0.35)", size: "38vmax", top: "40%", left: "-10%", d: "28s", delay: "-3s", x1: "14%", y1: "-6%" },
    { c: "rgb(244 114 182 / 0.25)", size: "30vmax", top: "55%", left: "35%", d: "30s", delay: "-18s", x1: "-10%", y1: "-8%" },
  ],
  // Section backgrounds: colour at the edges, calm in the middle where the text is
  soft: [
    { c: "rgb(99 102 241 / 0.22)", size: "45vmax", top: "-10%", left: "-25%", d: "30s" },
    { c: "rgb(56 189 248 / 0.2)", size: "40vmax", top: "40%", left: "70%", d: "34s", delay: "-10s", x1: "-10%", y1: "-6%" },
    { c: "rgb(192 132 252 / 0.16)", size: "35vmax", top: "75%", left: "-10%", d: "32s", delay: "-20s", x1: "10%", y1: "-10%" },
  ],
  // Coloured brand panels (auth screens, call-to-action)
  panel: [
    { c: "rgb(129 140 248 / 0.9)", size: "70vmax", top: "-30%", left: "-30%", d: "20s" },
    { c: "rgb(56 189 248 / 0.6)", size: "55vmax", top: "40%", left: "30%", d: "24s", delay: "-8s", x1: "-12%", y1: "-6%" },
    { c: "rgb(192 132 252 / 0.6)", size: "50vmax", top: "-10%", left: "50%", d: "22s", delay: "-4s", x1: "-8%", y1: "10%" },
    { c: "rgb(251 191 36 / 0.25)", size: "40vmax", top: "70%", left: "-10%", d: "28s", delay: "-14s" },
  ],
  // Inside the app: barely there
  subtle: [
    { c: "rgb(99 102 241 / 0.16)", size: "40vmax", top: "-40%", left: "-5%", d: "30s" },
    { c: "rgb(56 189 248 / 0.12)", size: "35vmax", top: "-45%", left: "45%", d: "34s", delay: "-10s", x1: "-8%" },
    { c: "rgb(167 139 250 / 0.12)", size: "30vmax", top: "-35%", left: "75%", d: "32s", delay: "-18s", x1: "-12%", y1: "6%" },
  ],
};

/** @param {{ variant?: "hero"|"panel"|"subtle", grain?: boolean, className?: string }} props */
export default function Aurora({ variant = "hero", grain = false, className = "" }) {
  return (
    <div className={`aurora ${className}`} aria-hidden="true">
      {palettes[variant].map(({ c, size, top, left, d, delay, x1, y1 }, index) => (
        <span
          key={index}
          className="aurora__blob"
          style={{ "--c": c, "--size": size, "--d": d, "--delay": delay, "--x1": x1, "--y1": y1, top, left }}
        />
      ))}
      {grain && <span className="aurora__grain" />}
    </div>
  );
}
