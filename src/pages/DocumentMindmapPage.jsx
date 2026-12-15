import { Link } from "react-router-dom";
import DocumentMindmap from "../components/DocumentMindmap";
import LoadState from "../components/LoadState";
import { Empty, PageHeader } from "../components/ui";
import { useDocuments } from "../hooks/useDocuments";

export default function DocumentMindmapPage() {
  const { documents, loading, error } = useDocuments();
  if (loading || error) return <LoadState error={error} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Document Mindmap" description="Your documents grouped by category. Choose a group to see what is in it." />
      {documents.length ? <DocumentMindmap documents={documents} /> : <Empty>No documents yet. <Link className="font-semibold text-indigo-600 underline dark:text-indigo-300" to="/documents/add">Add your first document</Link></Empty>}
    </div>
  );
}
