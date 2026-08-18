import axios from "axios";

// VITE_API_BASE_URL should be the backend origin, e.g. http://localhost:4000
// The doc's routes all live under /api, so we append that here.
const rawBase = import.meta.env.VITE_API_BASE_URL || "";
const API_BASE_URL = `${rawBase.replace(/\/$/, "")}/api`;

export const TOKEN_KEY = "attendx_admin_token";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    // Your backend is on a free ngrok URL (*.ngrok-free.dev). Free ngrok
    // tunnels show an HTML "visit site" interstitial page to any request
    // that looks like it's coming from a browser, instead of forwarding it
    // to your backend. That HTML gets returned instead of JSON, which is
    // exactly why /users and /attendance calls fail (and why a freshly
    // created employee never shows up — the "create" call succeeds, but
    // the follow-up list refetch silently gets the warning page back).
    // This header tells ngrok to skip that page and forward the request.
    "ngrok-skip-browser-warning": "true",
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      // Session expired / invalid token — force back to login.
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Every endpoint in the API doc wraps its payload as either
// `{ data: {...} }` or returns the object directly. This normalizes both.
export function unwrap(res) {
  return res?.data?.data ?? res?.data;
}

// Pull a human-readable message out of a failed axios call.
export function apiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    (typeof err?.response?.data === "string" ? err.response.data : null) ||
    err?.message ||
    fallback
  );
}

export default client;
