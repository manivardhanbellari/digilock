import { useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LoadState from "../components/LoadState";
import { Button, Card, Empty, Field, PageHeader } from "../components/ui";
import { countByYear } from "../data/timeline";
import { useTimeline } from "../hooks/useTimeline";

const filters = [["all", "All"], ["identity", "Identity"], ["education", "Education"], ["career", "Career"], ["health", "Health"], ["finance", "Finance"], ["property", "Property"], ["family", "Family"], ["other", "Other"]];

export default function LifeGraph() {
  const { timeline, loading, error } = useTimeline();
  const [filter, setFilter] = useState("all");
  const [year, setYear] = useState(null);
  if (loading || error) return <LoadState error={error} />;
  const years = countByYear(timeline.filter((item) => filter === "all" || item.category === filter));
  const selected = years.find((item) => item.year === year) || years.at(-1);

  return (
    <div className="space-y-6">
      <PageHeader title="Life graph" description="Your documents and life events, year by year." />
      <div className="flex flex-wrap gap-2">{filters.map(([id, label]) => <Button key={id} tone={filter === id ? "primary" : "soft"} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</Button>)}</div>
      {!selected ? <Empty>Nothing to show here yet</Empty> : (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Card className="h-[430px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={years}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Items" fill="#4f46e5" radius={[12, 12, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <Field label="Year" as="select" value={selected.year} onChange={(event) => setYear(Number(event.target.value))}>{years.map((item) => <option key={item.year}>{item.year}</option>)}</Field>
            <ul className="mt-5 space-y-3">
              {selected.items.map((item) => (
                <li key={item.id}><Link to={item.source === "document" ? `/documents/${item.id}` : "/life-events"} className="block rounded-2xl bg-indigo-50 p-4 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{item.title}</Link></li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
