// `npm start`: runs the whole site on one port. The backend serves the API and the
// frontend built by `npm run build`. Set PORT, CLIENT_ORIGIN etc. in backend/.env.
import { existsSync } from "node:fs";

process.env.NODE_ENV ||= "production";
if (!existsSync(new URL("../dist/index.html", import.meta.url))) {
  console.error("Build the frontend first: npm run build");
  process.exit(1);
}
process.env.SERVE_FRONTEND ||= "true";
await import("../backend/server.js");
