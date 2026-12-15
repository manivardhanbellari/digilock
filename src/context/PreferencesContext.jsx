/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";

const PreferencesContext = createContext();
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

// "theme" and "elderMode" are shared by the top bar and the Settings page.
export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme");
    return ["light", "dark", "system"].includes(saved) ? saved : "light";
  });
  const [systemDark, setSystemDark] = useState(darkQuery.matches);
  const [elderMode, setElderMode] = useState(() => localStorage.getItem("elderMode") === "true");

  const isDark = theme === "dark" || (theme === "system" && systemDark);

  useEffect(() => {
    const update = (event) => setSystemDark(event.matches);
    darkQuery.addEventListener("change", update);
    return () => darkQuery.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("theme", theme);
  }, [isDark, theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("elder-mode", elderMode);
    localStorage.setItem("elderMode", String(elderMode));
  }, [elderMode]);

  return (
    <PreferencesContext.Provider value={{ theme, setTheme, isDark, elderMode, setElderMode }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
