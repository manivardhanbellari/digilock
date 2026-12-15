import { AlertCircle } from "lucide-react";
import { SkeletonList } from "./ui";

/** Shows a load error with an optional retry, or a skeleton while loading. */
export default function LoadState({ error, onRetry, rows = 3 }) {
  if (error) {
    return (
      <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
        <p className="flex-1 font-medium">{error}</p>
        {onRetry && <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">Try again</button>}
      </div>
    );
  }
  return <SkeletonList rows={rows} />;
}
