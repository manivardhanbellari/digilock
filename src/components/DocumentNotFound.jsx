import { FileQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonClass, EmptyState } from "./ui";

export default function DocumentNotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="Document not found"
      description="This document doesn't exist, was deleted, or you no longer have access to it."
      action={<Link to="/documents" className={buttonClass()}>Back to documents</Link>}
      className="mx-auto max-w-lg"
    />
  );
}
