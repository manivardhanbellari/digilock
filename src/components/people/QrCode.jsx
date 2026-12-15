import { useMemo } from "react";
import { encodeQr } from "./qr";

/** QR code drawn as SVG. Generated in the browser, so the link never leaves the device. */
export default function QrCode({ value, size = 176, label = "QR code", className = "" }) {
  const { path, count } = useMemo(() => {
    const modules = encodeQr(value);
    const commands = [];
    modules.forEach((row, y) => row.forEach((dark, x) => dark && commands.push(`M${x + 4} ${y + 4}h1v1h-1z`)));
    return { path: commands.join(""), count: modules.length + 8 };
  }, [value]);
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${count} ${count}`} width={size} height={size} shapeRendering="crispEdges" className={`rounded-xl bg-white ${className}`}>
      <rect width={count} height={count} fill="#fff" />
      <path d={path} fill="#0f172a" />
    </svg>
  );
}
