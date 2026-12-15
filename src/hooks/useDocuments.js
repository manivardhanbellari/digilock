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

/** Share links the user made for one document (newest first). */
export function useDocumentShares(documentId, enabled = true) {
  const { data, ...rest } = useLoad(enabled ? "/shares" : null);
  const shares = useMemo(() => (data ? data.shares.filter((share) => share.documentId === documentId) : []), [data, documentId]);
  return { shares, ...rest };
}

/**
 * Whether the server has AI set up (GET /health) and the user turned it on.
 * `server` is null until the check finishes.
 */
export function useAiStatus(user) {
  const { data } = useLoad("/health");
  const server = data ? Boolean(data.ai) : null;
  const enabled = Boolean(user?.preferences?.aiEnabled);
  return { server, enabled, ready: server === true && enabled };
}
