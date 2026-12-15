import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  withCredentials: true, // the login session is a cookie that scripts can't read
  headers: { "X-Requested-With": "DigiNest" },
});

export const LONG_TIMEOUT = 120000;

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const { response, config } = error;
    let data = response?.data;
    if (data instanceof Blob) data = await data.text().then(JSON.parse).catch(() => null);

    // Sensitive action with two-step login on: ask for a code, then try again once
    if (data?.code === "CONFIRM_REQUIRED" && !config.confirmed) {
      const code = window.prompt("Enter the 6-digit code from your authenticator app to continue");
      if (code) {
        await api.post("/auth/confirm", { code });
        return api({ ...config, confirmed: true });
      }
    }
    if (response?.status === 401) window.dispatchEvent(new Event("session-ended"));

    error.code = data?.code ?? error.code;
    error.message = response
      ? data?.error || "Something went wrong. Please try again."
      : "Can't reach the server. Check your connection and that the backend is running, then try again.";
    throw error;
  },
);
