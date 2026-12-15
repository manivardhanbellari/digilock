import { AlertTriangle, CheckCircle2, Info, KeyRound, X, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { attachDialogHost } from "../lib/dialogs";
import { Button, inputClass, Modal } from "./ui";

const toastStyles = {
  success: ["border-emerald-200 dark:border-emerald-900", CheckCircle2, "text-emerald-600"],
  error: ["border-red-200 dark:border-red-900", XCircle, "text-red-600"],
  info: ["border-blue-200 dark:border-blue-900", Info, "text-blue-600"],
};

// Renders confirmations, two-step code prompts and toasts requested through lib/dialogs.
export default function DialogHost() {
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((item) => item.id !== id)), []);

  useEffect(
    () =>
      attachDialogHost({
        confirm: (options) => new Promise((resolve) => setDialog({ kind: "confirm", options, resolve })),
        askCode: (options) => new Promise((resolve) => setDialog({ kind: "code", options, resolve })),
        toast: (message, tone) => {
          const id = ++nextId.current;
          setToasts((list) => [...list.slice(-3), { id, message, tone }]);
          setTimeout(() => dismiss(id), tone === "error" ? 6000 : 3500);
        },
      }),
    [dismiss],
  );

  const finish = (value) => {
    dialog.resolve(value);
    setDialog(null);
  };

  return (
    <>
      {dialog?.kind === "confirm" && <ConfirmDialog options={dialog.options} onDone={finish} />}
      {dialog?.kind === "code" && <CodeDialog options={dialog.options} onDone={finish} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end" aria-live="polite">
        {toasts.map(({ id, message, tone }) => {
          const [border, Icon, color] = toastStyles[tone] || toastStyles.info;
          return (
            <div key={id} role={tone === "error" ? "alert" : "status"} className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-4 text-sm font-medium text-slate-800 shadow-lg animate-toast-in dark:bg-slate-900 dark:text-slate-100 ${border}`}>
              <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} />
              <p className="flex-1">{message}</p>
              <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss" className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </>
  );
}

function ConfirmDialog({ options, onDone }) {
  const { title, message, confirmLabel = "Confirm", tone = "danger" } = options;
  return (
    <Modal title={title} onClose={() => onDone(false)} size="sm">
      <div className="flex gap-3">
        {tone === "danger" && (
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300"><AlertTriangle size={20} /></div>
        )}
        {message && <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button tone="outline" onClick={() => onDone(false)}>Cancel</Button>
        <Button tone={tone === "danger" ? "solidDanger" : "primary"} onClick={() => onDone(true)} autoFocus>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

function CodeDialog({ options, onDone }) {
  const [code, setCode] = useState("");
  const { title = "Confirm it's you", message = "Enter the 6-digit code from your authenticator app, or one of your recovery codes, to continue." } = options;
  return (
    <Modal title={title} onClose={() => onDone("")} size="sm">
      <form onSubmit={(event) => { event.preventDefault(); onDone(code.trim()); }}>
        <div className="flex gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><KeyRound size={20} /></div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
        </div>
        <input
          autoFocus
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="text"
          autoComplete="one-time-code"
          aria-label="Code"
          placeholder="123 456"
          className={`mt-5 text-center font-mono text-xl tracking-[0.3em] ${inputClass}`}
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button tone="outline" onClick={() => onDone("")}>Cancel</Button>
          <Button type="submit" disabled={!code.trim()}>Continue</Button>
        </div>
      </form>
    </Modal>
  );
}
