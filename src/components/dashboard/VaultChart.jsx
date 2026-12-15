import { useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tabs } from "../ui";

const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];
const SERIES = { documents: ["Documents", "#6366f1"], events: ["Life events", "#10b981"] };
const tick = { fill: "currentColor", fontSize: 12 };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">{label}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          {SERIES[item.dataKey][0]}: <span className="font-semibold text-slate-900 dark:text-white">{item.value}</span>
        </p>
      ))}
    </div>
  );
}

/** Documents by category, or documents and life events by year. */
export default function VaultChart({ documents, events }) {
  const [view, setView] = useState("category");

  const byCategory = useMemo(
    () => CATEGORIES.map((name) => ({ name, documents: documents.filter((doc) => doc.category === name).length })).filter((row) => row.documents > 0),
    [documents],
  );

  const byYear = useMemo(() => {
    const years = new Map();
    const add = (date, key) => {
      const year = Number(String(date).slice(0, 4));
      if (!year) return;
      const row = years.get(year) || { name: String(year), documents: 0, events: 0 };
      row[key]++;
      years.set(year, row);
    };
    documents.forEach((doc) => add(doc.issueDate, "documents"));
    events.forEach((event) => add(event.date, "events"));
    return [...years.entries()].sort(([a], [b]) => a - b).slice(-12).map(([, row]) => row);
  }, [documents, events]);

  const height = view === "category" ? Math.max(160, byCategory.length * 40) : 240;

  return (
    <div>
      <Tabs className="mb-5" value={view} onChange={setView} tabs={[["category", "By category"], ["year", "By year"]]} />
      <div className="text-slate-500 dark:text-slate-400" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 480, height: 240 }}>
          {view === "category" ? (
            <BarChart data={byCategory} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={8}>
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis type="category" dataKey="name" width={80} tick={tick} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "rgba(99,102,241,0.08)" }} content={<ChartTooltip />} />
              <Bar dataKey="documents" fill={SERIES.documents[1]} radius={[0, 6, 6, 0]} maxBarSize={24} label={{ position: "right", fill: "currentColor", fontSize: 12 }} />
            </BarChart>
          ) : (
            <BarChart data={byYear} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
              <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "rgba(99,102,241,0.08)" }} content={<ChartTooltip />} />
              <Bar dataKey="documents" stackId="year" fill={SERIES.documents[1]} maxBarSize={32} />
              <Bar dataKey="events" stackId="year" fill={SERIES.events[1]} radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      {view === "year" && (
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          {Object.values(SERIES).map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />{label}</span>
          ))}
        </div>
      )}
    </div>
  );
}
