import { useEffect, useState } from "react";
import { documentService } from "../services/documents";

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
    <a href={url} target="_blank" rel="noreferrer" className="flex h-full max-h-96 w-full min-w-0 flex-col items-center justify-center gap-3 p-4">
      {blob.type.startsWith("image/") && <img src={url} alt={name} className="min-h-0 flex-1 object-contain" />}
      <span className="max-w-full break-all font-semibold text-indigo-700 underline dark:text-indigo-300">Open {name}</span>
    </a>
  );
}

// The file needs the login session, so it can't be loaded with a plain image or link URL
export default function FilePreview({ id, file }) {
  const [blob, setBlob] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    documentService.getFile(id).then((result) => active && setBlob(result)).catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [id]);
  if (error) return <p role="alert" className="p-4 text-sm text-red-600 dark:text-red-400">{error}</p>;
  if (!blob) return <p className="text-slate-500 dark:text-slate-300">Loading file...</p>;
  return <BlobPreview blob={blob} name={file.name} />;
}
