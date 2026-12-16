import { UploadCloud } from "lucide-react";
import { useId, useRef, useState } from "react";

/**
 * Drag-and-drop or click-to-choose file area with a pulsing ring while a file hovers over it.
 * @param {{
 *   onFiles: (files: File[]) => void, accept?: string, multiple?: boolean, disabled?: boolean,
 *   title?: React.ReactNode, hint?: React.ReactNode, icon?: React.ComponentType<{size?: number}>,
 *   capture?: string, className?: string, children?: React.ReactNode,
 * }} props
 */
export default function UploadDropzone({
  onFiles, accept, multiple = false, disabled = false, capture,
  title = "Drop a file here or click to choose", hint = "PDF, JPG or PNG", icon: Icon = UploadCloud,
  className = "", children,
}) {
  const id = useId();
  const input = useRef(null);
  const depth = useRef(0); // dragenter/leave fire for every child, so count them
  const [over, setOver] = useState(false);

  const send = (list) => {
    const files = Array.from(list || []);
    if (files.length && !disabled) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <div
      onDragEnter={(event) => { event.preventDefault(); depth.current++; setOver(true); }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setOver(false); }}
      onDrop={(event) => { event.preventDefault(); depth.current = 0; setOver(false); send(event.dataTransfer.files); }}
      className={`group relative rounded-2xl border-2 border-dashed transition duration-200 ${
        over
          ? "scale-[1.01] border-indigo-500 bg-indigo-50/80 dark:border-indigo-400 dark:bg-indigo-950/40"
          : "border-slate-300 bg-white/60 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/20"
      } ${disabled ? "pointer-events-none opacity-60" : ""} ${className}`}
    >
      <label htmlFor={id} className="flex cursor-pointer flex-col items-center px-6 py-10 text-center">
        <span className="relative grid h-14 w-14 place-items-center">
          {over && <span className="animate-pulse-ring absolute inset-0 rounded-2xl bg-indigo-400/40" aria-hidden="true" />}
          <span className={`relative grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 transition duration-300 ${over ? "-translate-y-1 scale-110" : "group-hover:-translate-y-0.5"}`}>
            <Icon size={26} />
          </span>
        </span>
        <span className="mt-4 font-semibold text-slate-900 dark:text-white">{over ? "Release to upload" : title}</span>
        {hint && <span className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</span>}
        {children}
      </label>
      <input
        ref={input}
        id={id}
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        capture={capture}
        disabled={disabled}
        onChange={(event) => { send(event.target.files); event.target.value = ""; }}
      />
    </div>
  );
}
