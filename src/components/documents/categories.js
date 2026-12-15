import { Car, FileText, GraduationCap, HeartPulse, Home, IdCard, Landmark, Users } from "lucide-react";

// Must match CATEGORIES in backend/models/index.js
export const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];

// Category colours are subtle accents only: icon tiles, badges and mindmap nodes
const meta = {
  Identity: { icon: IdCard, tone: "blue", tile: "bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-900", stroke: "#3b82f6" },
  Education: { icon: GraduationCap, tone: "purple", tile: "bg-purple-50 text-purple-600 ring-purple-100 dark:bg-purple-950 dark:text-purple-300 dark:ring-purple-900", stroke: "#a855f7" },
  Health: { icon: HeartPulse, tone: "green", tile: "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900", stroke: "#10b981" },
  Finance: { icon: Landmark, tone: "indigo", tile: "bg-indigo-50 text-indigo-600 ring-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900", stroke: "#6366f1" },
  Vehicle: { icon: Car, tone: "amber", tile: "bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900", stroke: "#f59e0b" },
  Property: { icon: Home, tone: "slate", tile: "bg-stone-100 text-stone-600 ring-stone-200 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-800", stroke: "#78716c" },
  Family: { icon: Users, tone: "pink", tile: "bg-pink-50 text-pink-600 ring-pink-100 dark:bg-pink-950 dark:text-pink-300 dark:ring-pink-900", stroke: "#ec4899" },
  Others: { icon: FileText, tone: "slate", tile: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700", stroke: "#64748b" },
};

export const categoryMeta = (category) => meta[category] || meta.Others;

export const canManage = (role) => role === "owner" || role === "manage";
export const canAdd = (role) => role === "owner" || role === "manage" || role === "add";

export const ROLE_LABELS = { owner: "Owner", manage: "Can manage", add: "Can add", view: "View only" };

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Downloads a Blob under the given file name. */
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(window.document.createElement("a"), { href: url, download: name || "document" });
  window.document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
