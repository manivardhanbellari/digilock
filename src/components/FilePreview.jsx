import { ExternalLink, FileWarning } from "lucide-react";
import { useEffect, useState } from "react";
import { documentService } from "../services/documents";
import { Spinner } from "./ui";

/** Shows an image or PDF held in memory, with a link to open it in a new tab. */
export function BlobPreview({ blob, name }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL must be created and released together
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);
  if (!url) return null;
  return (
    <div className="flex h-full w-full min-w-0 flex-col items-center justify-center gap-3 p-3">
      {blob.type.startsWith("image/") && <img src={url} alt={name} className="max-h-80 min-h-0 w-auto max-w-full flex-1 rounded-lg object-contain" />}
      {blob.type === "application/pdf" && <iframe src={url} title={name} className="h-80 w-full flex-1 rounded-lg border-0 bg-white" />}
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 break-all text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300">
        <ExternalLink size={15} className="shrink-0" aria-hidden="true" /> Open {name}
      </a>
    </div>
  );
}

// The file needs the login session, so it can't be loaded with a plain image or link URL
export default function FilePreview({ id, file }) {
  const [state, setState] = useState({ id: null, blob: null, error: "" });
  useEffect(() => {
    let active = true;
    documentService
      .getFile(id)
      .then((blob) => active && setState({ id, blob, error: "" }))
      .catch((err) => active && setState({ id, blob: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [id]);

  if (state.id !== id) {
    return (
      <div className="flex flex-col items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Spinner /> Decrypting file…
      </div>
    );
  }
  if (state.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 p-4 text-center text-sm text-red-700 dark:text-red-300">
        <FileWarning size={28} aria-hidden="true" /> {state.error}
      </div>
    );
  }
  return <BlobPreview blob={state.blob} name={file.name} />;
}
