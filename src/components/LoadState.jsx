export default function LoadState({ error }) {
  if (error) {
    return (
      <p role="alert" className="rounded-2xl bg-red-50 p-4 font-medium text-red-700 dark:bg-red-950 dark:text-red-200">
        {error}
      </p>
    );
  }
  return <p role="status" className="p-4 text-slate-500 dark:text-slate-400">Loading...</p>;
}
