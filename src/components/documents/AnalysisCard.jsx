import { AlertTriangle, CheckCircle2, Info, Lightbulb, RefreshCw, ScanText, ServerCog, Sparkles, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmAction, toast } from "../../lib/dialogs";
import { documentService } from "../../services/documents";
import { Badge, Button, Card, formatTime, Notice, Skeleton } from "../ui";
import { confidenceTone, percent } from "./scan";

const SEVERITY = {
  danger: { icon: XCircle, tone: "red", label: "Action needed", className: "text-red-600 dark:text-red-400" },
  warning: { icon: AlertTriangle, tone: "amber", label: "Check", className: "text-amber-600 dark:text-amber-400" },
  info: { icon: Info, tone: "blue", label: "Note", className: "text-blue-600 dark:text-blue-400" },
  success: { icon: CheckCircle2, tone: "green", label: "OK", className: "text-emerald-600 dark:text-emerald-400" },
};
const POLL_MS = 2000;

const showValue = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value || "") ? new Date(`${value}T00:00`).toLocaleDateString(undefined, { dateStyle: "medium" }) : value);

/** What was read from the document's file, checked against the saved details. */
export default function AnalysisCard({ document, canRerun, aiReady }) {
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const reload = () => setTick((value) => value + 1);

  useEffect(() => {
    let active = true;
    documentService.getAnalysis(document.id).then(
      ({ analysis: next }) => active && (setAnalysis(next), setError("")),
      (err) => active && setError(err.message),
    );
    return () => {
      active = false;
    };
  }, [document.id, tick]);

  // Check again while the file is still being read
  const pending = analysis?.status === "pending";
  useEffect(() => {
    if (!pending) return undefined;
    const timer = setTimeout(reload, POLL_MS);
    return () => clearTimeout(timer);
  }, [pending, tick]);

  async function rerun({ ai = false } = {}) {
    if (ai) {
      const agreed = await confirmAction({
        title: "Analyse with Claude AI?",
        message: "This sends the file to Anthropic's Claude AI service to read it. It is not used to train models.",
        confirmLabel: "Send and analyse",
        tone: "primary",
      });
      if (!agreed) return;
    }
    setBusy(true);
    try {
      await documentService.analyse(document.id, ai ? { consent: true } : {});
      setAnalysis((current) => ({ ...current, status: "pending" }));
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (!analysis && !error) {
    return <Card title="Analysis"><div className="space-y-3"><Skeleton className="h-5 w-1/2" /><Skeleton className="h-16 w-full" /></div></Card>;
  }
  if (analysis?.status === "none") return null;

  return (
    <Card
      title="Analysis"
      description="What we read from the file, checked against the saved details and your other documents."
      className="dn-rise"
      action={canRerun && !pending && analysis && (
        <Button tone="soft" size="sm" onClick={() => rerun()} loading={busy}><RefreshCw size={15} /> Re-analyse</Button>
      )}
    >
      <Notice>{error}</Notice>
      {pending && (
        <div role="status" className="flex items-center gap-3 rounded-xl bg-indigo-50/70 p-4 text-sm text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-indigo-600 ring-1 ring-indigo-100 dark:bg-slate-900 dark:text-indigo-300 dark:ring-indigo-900">
            <ScanText size={20} aria-hidden="true" />
            <span className="dn-scanline" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">Reading the file…</p>
            <p className="text-indigo-800/80 dark:text-indigo-200/80">This usually takes a few seconds. You can leave this page.</p>
          </div>
        </div>
      )}
      {analysis?.status === "failed" && (
        <Notice tone="warning">{analysis.error || "The file couldn't be read."}</Notice>
      )}
      {analysis?.status === "done" && <AnalysisBody analysis={analysis} />}
      {canRerun && aiReady && analysis?.status !== "pending" && analysis?.engine !== "claude" && (
        <button type="button" onClick={() => rerun({ ai: true })} disabled={busy} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:underline disabled:opacity-50 dark:text-purple-300">
          <Sparkles size={15} aria-hidden="true" /> Analyse with Claude AI for better accuracy
        </button>
      )}
    </Card>
  );
}

function AnalysisBody({ analysis }) {
  const known = analysis.documentType !== "other";
  const local = analysis.engine === "local";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-900 dark:text-white">{known ? analysis.documentTypeLabel : "Unrecognised document"}</span>
        {known && <Badge tone={confidenceTone(analysis.typeConfidence)}>{percent(analysis.typeConfidence)} sure</Badge>}
        <Badge tone={local ? "slate" : "purple"} icon={local ? ServerCog : Sparkles}>{local ? (analysis.method === "pdf-text" ? "PDF text" : "On-server OCR") : "Claude AI"}</Badge>
        {analysis.analysedAt && <span className="text-xs text-slate-500 dark:text-slate-400">{formatTime(analysis.analysedAt)}</span>}
      </div>

      {analysis.checks.length > 0 && (
        <ul className="space-y-2">
          {analysis.checks.map((check, index) => {
            const meta = SEVERITY[check.severity];
            return (
              <li key={check.id} className={`dn-rise dn-d${Math.min(index, 9)} flex gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60`}>
                <meta.icon size={18} className={`mt-0.5 shrink-0 ${meta.className}`} aria-hidden="true" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    {check.title} <Badge tone={meta.tone}>{meta.label}</Badge>
                  </p>
                  {check.detail && <p className="mt-0.5 text-slate-600 dark:text-slate-300">{check.detail}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {analysis.fields.length > 0 && (
        <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-800">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="sr-only">Details read from the file compared with the saved details</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr><th className="px-3 py-2 font-medium">Detail</th><th className="px-3 py-2 font-medium">From scan</th><th className="px-3 py-2 font-medium">Saved</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {analysis.fields.map((field) => (
                <tr key={field.key}>
                  <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{field.label}</td>
                  <td className="px-3 py-2">
                    <span className={`font-medium text-slate-900 dark:text-white ${field.key === "number" ? "font-mono" : ""}`}>{showValue(field.value)}</span>
                    <span className={`ml-2 text-xs ${field.confidence < 0.6 ? "text-amber-600 dark:text-amber-400" : "text-slate-400"}`}>{percent(field.confidence)}</span>
                  </td>
                  <td className="px-3 py-2">
                    {field.saved == null ? (
                      <span className="text-slate-400">Not saved</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        {field.matches ? <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" aria-label="Matches" /> : <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400" aria-label="Differs" />}
                        <span className={field.key === "number" ? "font-mono" : ""}>{showValue(field.saved)}</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {analysis.insights.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {analysis.insights.map((insight) => (
            <li key={insight.title} className="flex gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-sm dark:border-indigo-900 dark:bg-indigo-950/30">
              <Lightbulb size={16} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
              <div><p className="font-semibold text-slate-900 dark:text-white">{insight.title}</p><p className="text-slate-600 dark:text-slate-300">{insight.detail}</p></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
