// Shared helpers for showing what was read from a scan

export const confidenceTone = (value = 0) => (value >= 0.85 ? "green" : value >= 0.6 ? "amber" : "red");
export const percent = (value = 0) => `${Math.round(value * 100)}%`;

/** Ring that highlights a field filled from the scan; `order` staggers the fill-in flash. */
export const scannedClass = (order = 0) =>
  `dn-fill dn-d${Math.min(order, 9)} rounded-xl bg-purple-50/70 p-2 -m-2 ring-1 ring-purple-200 dark:bg-purple-950/30 dark:ring-purple-900`;
