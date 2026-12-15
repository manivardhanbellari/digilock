// Document categories mapped to the life event categories used on the timeline
const roadmapCategories = { Identity: "identity", Education: "education", Health: "health", Finance: "finance", Property: "property", Family: "family" };

// Documents (by issue date) and life events on one timeline, oldest first
export function buildTimeline(documents, events) {
  const byId = new Map(documents.map((doc) => [doc.id, doc]));
  const asLink = (doc) => ({ id: doc.id, name: doc.title, type: doc.category });
  return [
    ...documents.map((doc) => ({
      id: doc.id, title: doc.title, date: doc.issueDate, description: `${doc.category} document issued. Status: ${doc.status}.`, category: roadmapCategories[doc.category] || "other",
      source: "document", importance: "important", documents: [asLink(doc)],
    })),
    ...events.map(({ documentIds, ...event }) => ({ ...event, source: "user", documents: documentIds.map((id) => byId.get(id)).filter(Boolean).map(asLink) })),
  ]
    .filter((item) => /^\d{4}/.test(item.date || ""))
    .map((item) => ({ ...item, year: Number(item.date.slice(0, 4)) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// One entry per year that has something on it, with documents and events counted apart
export function countByYear(items) {
  const years = new Map();
  for (const item of items) years.set(item.year, [...(years.get(item.year) || []), item]);
  return [...years]
    .sort(([a], [b]) => a - b)
    .map(([year, entries]) => {
      const documents = entries.filter((item) => item.source === "document").length;
      return { year, count: entries.length, documents, events: entries.length - documents, items: entries };
    });
}
