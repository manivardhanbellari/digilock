import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Earlier versions stored plain-text passwords here. Remove any that remain.
localStorage.removeItem("diginest.localUsers");

const api = axios.create({
  baseURL: `${API_URL}/auth`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

function saveSession({ token, user }) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Give every failure a message that can be shown to the user
api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.message = error.response
      ? error.response.data?.error || "Something went wrong. Please try again."
      : "Can't reach the server. Check that the backend is running, then try again.";
    return Promise.reject(error);
  },
);

export const authService = {
  register: async (name, email, password) => {
    const { data } = await api.post("/register", { name, email, password });
    saveSession(data);
    return data;
  },

  login: async (email, password) => {
    const { data } = await api.post("/login", { email, password });
    saveSession(data);
    return data;
  },

  logout: clearSession,

  getToken: () => localStorage.getItem("token"),

  // Throws if the server can't confirm the token. Only a rejected token is
  // deleted, so a temporary outage doesn't discard a valid session.
  verifyToken: async () => {
    try {
      const { data } = await api.post("/verify");
      return data;
    } catch (error) {
      if (error.response?.status === 401) {
        clearSession();
        return null;
      }
      throw error;
    }
  },
};
