// Keyframes for the upload and analysis animations. All are switched off for people who prefer reduced motion.
const css = `
@keyframes dn-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgb(99 102 241 / 0.35); transform: scale(1); } 50% { box-shadow: 0 0 0 10px rgb(99 102 241 / 0); transform: scale(1.01); } }
@keyframes dn-scanline { 0% { top: -10%; } 100% { top: 100%; } }
@keyframes dn-bar { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
@keyframes dn-fill { 0% { background-color: rgb(196 181 253 / 0.9); box-shadow: 0 0 0 4px rgb(167 139 250 / 0.45); } 100% { } }
@keyframes dn-pop { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes dn-rise { 0% { transform: translateY(12px); opacity: 0; } 100% { transform: none; opacity: 1; } }
.dn-pulse { animation: dn-pulse 1.2s ease-in-out infinite; }
.dn-scanline { position: absolute; left: 0; right: 0; height: 18%; background: linear-gradient(to bottom, transparent, rgb(129 140 248 / 0.55), transparent); border-bottom: 2px solid rgb(99 102 241); animation: dn-scanline 1.3s ease-in-out infinite alternate; }
.dn-bar { animation: dn-bar 1.4s ease-in-out infinite; }
.dn-fill { animation: dn-fill 1.1s ease-out both; }
${Array.from({ length: 10 }, (_, i) => `.dn-d${i} { animation-delay: ${i * 120}ms; }`).join("\n")}
.dn-pop { animation: dn-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.dn-rise { animation: dn-rise 0.4s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  .dn-pulse, .dn-scanline, .dn-bar, .dn-fill, .dn-pop, .dn-rise { animation: none !important; }
  .dn-scanline { top: 40%; }
}
`;

export default function MotionStyles() {
  return <style>{css}</style>;
}
