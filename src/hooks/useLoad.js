import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

// Loads a path from the API. Results for an earlier path are never shown.
export function useLoad(path) {
  const [state, setState] = useState({ path: null, data: null, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!path) return undefined;
    api
      .get(path)
      .then((data) => active && setState({ path, data, error: "" }))
      .catch((err) => active && setState({ path, data: null, error: err.message, status: err.response?.status }));
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const current = state.path === path ? state : { data: null, error: "" };
  return { data: current.data, error: current.error, status: current.status, loading: Boolean(path) && state.path !== path, reload };
}
