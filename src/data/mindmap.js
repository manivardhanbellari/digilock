const styles = {
  Identity: ["from-blue-600 to-cyan-500", "👤"], Education: ["from-purple-600 to-fuchsia-500", "📚"], Health: ["from-emerald-500 to-green-400", "❤️"],
  Finance: ["from-slate-600 to-gray-500", "💳"], Vehicle: ["from-orange-500 to-amber-500", "🚗"], Property: ["from-amber-700 to-yellow-600", "🏠"],
  Family: ["from-pink-500 to-rose-400", "👨‍👩‍👧"], Others: ["from-indigo-600 to-blue-500", "📄"],
};

// One branch per category that has documents, placed around the centre (positions in %)
export function buildBranches(documents) {
  const used = Object.entries(styles).filter(([category]) => documents.some((doc) => doc.category === category));
  return used.map(([category, [color, icon]], index) => {
    const angle = (index / used.length) * 2 * Math.PI - Math.PI / 2;
    return { category, color, icon, documents: documents.filter((doc) => doc.category === category), x: 50 + 37 * Math.cos(angle), y: 50 + 37 * Math.sin(angle) };
  });
}
