import { FolderOpen, Network, Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import DocumentMindmap from "../components/DocumentMindmap";
import LoadState from "../components/LoadState";
import { buttonClass, EmptyState, PageHeader } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { useDocuments } from "../hooks/useDocuments";

export default function DocumentMindmapPage() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const { documents, loading, error, reload } = useDocuments();
  const focus = params.get("focus") || "";
  const select = (category) => setParams(category ? { focus: category } : {}, { replace: true });

  return (
    <div className="space-y-6">
      <PageHeader icon={Network} title={t("documentMindmap")} description="Your documents grouped by category. Choose a category to see what's in it.">
        <Link to="/documents" className={buttonClass("outline")}><FolderOpen size={18} /> All documents</Link>
      </PageHeader>
      {loading || error ? (
        <LoadState error={error} onRetry={reload} rows={4} />
      ) : documents.length ? (
        <DocumentMindmap documents={documents} selected={documents.some((doc) => doc.category === focus) ? focus : ""} onSelect={select} />
      ) : (
        <EmptyState
          icon={Network}
          title="Nothing to map yet"
          description="Add documents and they'll appear here, grouped by category."
          action={<Link to="/documents/add" className={buttonClass()}><Plus size={18} /> Add document</Link>}
        />
      )}
    </div>
  );
}
