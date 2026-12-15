/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const endSession = () => setUser(null);
    window.addEventListener("session-ended", endSession);
    api
      .get("/auth/me")
      .then((data) => setUser(data.user))
      .catch((err) => err.response?.status !== 401 && setError(err.message))
      .finally(() => setLoading(false));
    return () => window.removeEventListener("session-ended", endSession);
  }, []);

  // Resolves to false when the account also needs a two-step code
  const login = async (email, password, code) => {
    const data = await api.post("/auth/login", { email, password, code });
    if (data.twoFactorRequired) return false;
    setError("");
    setUser(data.user);
    return true;
  };

  const register = async (name, email, password) => {
    const data = await api.post("/auth/register", { name, email, password });
    setError("");
    setUser(data.user);
  };

  const logout = async () => {
    await api.post("/auth/logout").catch((err) => {
      // Already logged out is fine; anything else means the session is still open
      if (err.response?.status !== 401) throw err;
    });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, isAuthenticated: Boolean(user), error, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
