import { AlertTriangle, Check, RotateCcw, ScanText, ServerCog, Sparkles, Undo2, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Button } from "../ui";
import { confidenceTone, percent } from "./scan";

/** Small "from scan" marker shown next to a field the scan filled in. */
export function ScanBadge({ confidence }) {
  const low = confidence < 0.6;
  return (
    <Badge tone={confidenceTone(confidence)} icon={ScanText} className="ml-2 align-middle">
      from scan · {low ? "please check" : percent(confidence)}
    </Badge>
  );
}

const STEPS = ["Straightening and sharpening the image", "Reading the text", "Looking for names, numbers and dates", "Checking number formats"];

function ReadingState({ ai }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((value) => Math.min(value + 1, STEPS.length - 1)), 1400);
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" className="overflow-hidden rounded-xl border border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900 dark:bg-indigo-950/30">
      <div className="flex items-center gap-3 p-4">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100 dark:bg-slate-900 dark:text-indigo-300 dark:ring-indigo-900">
          <ScanText size={20} className="animate-pulse" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-slate-900 dark:text-white">Reading your document…</p>
          <p className="text-slate-600 dark:text-slate-300">{ai ? "Claude AI is reading the file" : STEPS[step]}</p>
        </div>
      </div>
      <div className="h-1 w-full bg-indigo-100 dark:bg-indigo-950">
        <div className="dn-bar h-full w-1/3 rounded-full bg-indigo-500" />
      </div>
    </div>
  );
}

const FIELD_LABELS = { title: "Title", category: "Category", number: "Document number", issueDate: "Issue date", expiryDate: "Expiry date" };

/**
 * The scan panel on the document form: progress, then what was found.
 * scan: { status, suggestion, filled, conflicts, added, undone, error, ai }
 */
export function ScanReview({ scan, aiReady, onUndo, onReapply, onUseConflict, onRetry, onUseAi }) {
  if (!scan) return null;
  if (scan.status === "reading") return <ReadingState ai={scan.ai} />;
  if (scan.status === "error") {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
        <p className="flex-1">{scan.error || "The file couldn't be read."} You can still type the details below.</p>
        <Button tone="outline" size="sm" onClick={onRetry}><RotateCcw size={15} /> Try again</Button>
      </div>
    );
  }

  const { suggestion: s, filled, conflicts, added, undone } = scan;
  const filledCount = Object.keys(filled).length + added.length;
  const known = s.documentType !== "other";
  const local = s.engine === "local";
  return (
    <div className="dn-rise space-y-3 rounded-xl border border-purple-200/70 bg-gradient-to-br from-purple-50/80 to-indigo-50/60 p-4 dark:border-purple-900 dark:from-purple-950/30 dark:to-indigo-950/30">
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-purple-600 shadow-sm ring-1 ring-purple-100 dark:bg-slate-900 dark:text-purple-300 dark:ring-purple-900">
          <Wand2 size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-slate-900 dark:text-white">
            {known ? <>Looks like a <span className="text-purple-700 dark:text-purple-300">{s.documentTypeLabel}</span></> : "We couldn't tell what kind of document this is"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {known && <Badge tone={confidenceTone(s.confidence.documentType)}>{percent(s.confidence.documentType)} sure</Badge>}
            <Badge tone={local ? "slate" : "purple"} icon={local ? ServerCog : Sparkles}>{local ? "Read on our server" : "Read by Claude AI"}</Badge>
          </div>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            {undone
              ? "Scan details removed from the form."
              : filledCount
                ? <>Filled in <b>{filledCount}</b> {filledCount === 1 ? "field" : "fields"} marked <i>from scan</i>. Please check them before saving.</>
                : "Nothing new to fill in. Your entries were kept."}
            {local && " Your file wasn't sent to any outside service."}
          </p>
        </div>
        {filledCount > 0 && (undone
          ? <Button tone="outline" size="sm" onClick={onReapply}><Check size={15} /> Fill in again</Button>
          : <Button tone="outline" size="sm" onClick={onUndo}><Undo2 size={15} /> Undo</Button>)}
      </div>

      {s.warnings.length > 0 && (
        <ul className="space-y-1.5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/50 dark:text-amber-100 dark:ring-amber-900">
          {s.warnings.map((warning) => (
            <li key={warning} className="flex gap-2"><AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> {warning}</li>
          ))}
        </ul>
      )}

      {!undone && Object.entries(conflicts).length > 0 && (
        <div className="space-y-2 rounded-lg bg-white/70 p-3 text-sm ring-1 ring-inset ring-slate-200 dark:bg-slate-900/60 dark:ring-slate-700">
          <p className="font-semibold text-slate-800 dark:text-slate-100">The scan shows something different</p>
          {Object.entries(conflicts).map(([key, { value }]) => (
            <div key={key} className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 text-slate-600 dark:text-slate-300">{FIELD_LABELS[key]}: <b className="break-all font-mono text-slate-900 dark:text-white">{value}</b></span>
              <Button tone="soft" size="sm" onClick={() => onUseConflict(key)}>Use this</Button>
            </div>
          ))}
        </div>
      )}

      {aiReady && local && (
        <button type="button" onClick={onUseAi} className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:underline dark:text-purple-300">
          <Sparkles size={15} aria-hidden="true" /> Not right? Read it with Claude AI instead
        </button>
      )}
    </div>
  );
}
