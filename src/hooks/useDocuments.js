import { useMemo } from "react";
import { toViewDocument } from "../services/documents";
import { useLoad } from "./useLoad";

export function useDocuments(ownerId) {
  const { data, ...rest } = useLoad(ownerId ? `/documents?owner=${encodeURIComponent(ownerId)}` : "/documents");
  const documents = useMemo(() => (data ? data.documents.map(toViewDocument) : []), [data]);
  return { documents, ...rest };
}

export function useDocument(id) {
  const { data, error, status, ...rest } = useLoad(id && `/documents/${encodeURIComponent(id)}`);
  const document = useMemo(() => (data ? toViewDocument(data.document) : null), [data]);
  return { document, error: status === 404 ? "" : error, ...rest };
}
