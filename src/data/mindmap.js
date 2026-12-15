import { CATEGORIES } from "../components/documents/categories";

// One branch per category that has documents, placed around the centre (positions in %)
export function buildBranches(documents) {
  const used = CATEGORIES.filter((category) => documents.some((doc) => doc.category === category));
  return used.map((category, index) => {
    const angle = (index / used.length) * 2 * Math.PI - Math.PI / 2;
    return { category, documents: documents.filter((doc) => doc.category === category), x: 50 + 36 * Math.cos(angle), y: 50 + 36 * Math.sin(angle) };
  });
}
