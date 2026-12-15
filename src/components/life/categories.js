import { Award, BookOpen, Briefcase, Coins, Heart, Home, ShieldPlus, Sparkles } from "lucide-react";

// Life event categories accepted by the backend, with how each one is drawn.
// `badge` is a Badge tone; `chip` styles round icon tiles; `dot` colors markers.
export const LIFE_CATEGORIES = [
  { id: "identity", label: "Identity", icon: Award, badge: "indigo", chip: "bg-indigo-100 text-indigo-700 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-800", dot: "bg-indigo-500" },
  { id: "education", label: "Education", icon: BookOpen, badge: "blue", chip: "bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800", dot: "bg-blue-500" },
  { id: "career", label: "Career", icon: Briefcase, badge: "amber", chip: "bg-orange-100 text-orange-700 ring-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:ring-orange-800", dot: "bg-orange-500" },
  { id: "health", label: "Health", icon: ShieldPlus, badge: "green", chip: "bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800", dot: "bg-emerald-500" },
  { id: "finance", label: "Finance", icon: Coins, badge: "amber", chip: "bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800", dot: "bg-amber-500" },
  { id: "property", label: "Property", icon: Home, badge: "slate", chip: "bg-teal-100 text-teal-700 ring-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:ring-teal-800", dot: "bg-teal-500" },
  { id: "family", label: "Family", icon: Heart, badge: "pink", chip: "bg-pink-100 text-pink-700 ring-pink-200 dark:bg-pink-950 dark:text-pink-300 dark:ring-pink-800", dot: "bg-pink-500" },
  { id: "other", label: "Other", icon: Sparkles, badge: "purple", chip: "bg-purple-100 text-purple-700 ring-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:ring-purple-800", dot: "bg-purple-500" },
];

const byId = new Map(LIFE_CATEGORIES.map((category) => [category.id, category]));
export const lifeCategory = (id) => byId.get(id) || byId.get("other");

export const IMPORTANCE = [
  { id: "small", label: "Small moment", hint: "Worth remembering" },
  { id: "important", label: "Important", hint: "A notable step" },
  { id: "major", label: "Major milestone", hint: "Life-changing" },
];
export const importanceLabel = (id) => IMPORTANCE.find((item) => item.id === id)?.label || id;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2020" stays "2020"; "2023-04-10" becomes "10 Apr 2023" (no time zone shifts). */
export function formatLifeDate(date = "") {
  const [year, month, day] = date.split("-");
  return month ? `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}` : year;
}
