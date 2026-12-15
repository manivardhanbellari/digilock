import { Accessibility } from "lucide-react";
import { usePreferences } from "../context/PreferencesContext";

export default function ElderModeToggle() {
  const { elderMode: enabled, setElderMode } = usePreferences();

  return (
    <button
      type="button"
      onClick={() => setElderMode(!enabled)}
      className={`flex h-10 items-center gap-2 rounded-full border px-3 text-sm shadow-sm transition ${
        enabled
          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-200"
          : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      }`}
      title="Elder mode"
    >
      <Accessibility size={16} />
      <span className="hidden sm:inline">Elder</span>
    </button>
  );
}
