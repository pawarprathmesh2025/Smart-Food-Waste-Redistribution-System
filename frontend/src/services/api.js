import axios from "axios";
import { TOKEN_KEY, USER_KEY } from "../utils/constants";

// VITE_API_URL can be "http://localhost:5000" or "http://localhost:5000/api"
const RAW = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api")
  .replace(/\/+$/, "");
export const API_BASE_URL = RAW.endsWith("/api") ? RAW : `${RAW}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = error.config?.url?.startsWith("/auth/login") || error.config?.url?.startsWith("/auth/register");

    // Token expired / invalid -> log out and go to the login page
    if (status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }

    const message =
      error.response?.data?.message ||
      (error.code === "ERR_NETWORK"
        ? "Cannot reach the server. Is the backend running on port 5000?"
        : error.message) ||
      "Something went wrong";

    const wrapped = new Error(message);
    wrapped.status = status;
    wrapped.details = error.response?.data;
    return Promise.reject(wrapped);
  }
);

export default api;
