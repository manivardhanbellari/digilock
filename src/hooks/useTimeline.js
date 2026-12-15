import { useMemo } from "react";
import { buildTimeline } from "../data/timeline";
import { useDocuments } from "./useDocuments";
import { useLoad } from "./useLoad";

export function useTimeline() {
  const documents = useDocuments();
  const events = useLoad("/life-events");
  const timeline = useMemo(() => buildTimeline(documents.documents, events.data?.events || []), [documents.documents, events.data]);
  return { timeline, loading: documents.loading || events.loading, error: documents.error || events.error, reload: events.reload };
}
