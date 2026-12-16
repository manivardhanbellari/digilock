import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted fonts. The Indic fonts only download when Hindi or Telugu text is on screen (unicode-range).
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/noto-sans-telugu";
import "./index.css";
import App from "./App.jsx";

// Earlier versions kept tokens and plain-text passwords here. Remove any that remain.
for (const key of ["diginest.localUsers", "token", "user"]) localStorage.removeItem(key);

// Development builds change constantly, so only the finished site works offline
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch((error) => console.error("Offline support failed:", error));
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
