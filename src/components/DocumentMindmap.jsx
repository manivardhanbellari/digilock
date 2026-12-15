import { useState } from "react";
import { Link } from "react-router-dom";
import { buildBranches } from "../data/mindmap";
import { maskNumber } from "../services/documents";
import { Modal } from "./ui";

export default function DocumentMindmap({ documents }) {
  const [selected, setSelected] = useState(null);
  const branches = buildBranches(documents);
  return (
    <>
      <div className="relative h-[min(600px,110vw)] overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 dark:border-slate-700 dark:from-slate-900 dark:to-slate-800">
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {branches.map((branch) => <line key={branch.category} x1="50%" y1="50%" x2={`${branch.x}%`} y2={`${branch.y}%`} stroke="#94a3b8" strokeWidth="2" strokeDasharray="5,5" />)}
        </svg>
        <div className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-center text-xs font-bold text-white shadow-xl">My records</div>
        {branches.map((branch) => (
          <button key={branch.category} type="button" onClick={() => setSelected(branch)} style={{ left: `${branch.x}%`, top: `${branch.y}%` }} className={`absolute grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-gradient-to-br text-center text-white shadow-lg transition hover:scale-110 sm:h-24 sm:w-24 ${branch.color}`}>
            <span aria-hidden="true" className="text-2xl">{branch.icon}</span>
            <span className="text-xs font-bold">{branch.category} ({branch.documents.length})</span>
          </button>
        ))}
      </div>
      {selected && (
        <Modal title={selected.category} onClose={() => setSelected(null)}>
          <ul className="space-y-3">
            {selected.documents.map((doc) => (
              <li key={doc.id}><Link to={`/documents/${doc.id}`} className="block rounded-2xl bg-slate-50 p-4 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700"><b>{doc.title}</b><span className="block text-sm text-slate-500 dark:text-slate-400">{maskNumber(doc.number)}, {doc.status}</span></Link></li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
