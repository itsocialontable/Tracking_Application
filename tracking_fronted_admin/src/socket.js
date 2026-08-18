import { io } from "socket.io-client";
import { TOKEN_KEY } from "./api/client.js";

// Same backend origin as the REST API, but WITHOUT the /api suffix —
// socket.io has its own path (default /socket.io), it isn't an /api route.
const rawBase = import.meta.env.VITE_API_BASE_URL || "";
const SOCKET_URL = rawBase.replace(/\/$/, "") || undefined; // undefined = same origin (dev proxy case)

let socket = null;

function createSocket() {
  return io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    auth: (cb) => cb({ token: localStorage.getItem(TOKEN_KEY) }),
    // Same free-ngrok issue as api/client.js: the initial polling handshake
    // is a plain browser request, so without this header ngrok can serve it
    // the HTML warning page instead of letting it reach the backend.
    extraHeaders: { "ngrok-skip-browser-warning": "true" },
  });
}

// Returns the single shared socket instance (creates it once).
export function getSocket() {
  if (!socket) socket = createSocket();
  return socket;
}

// Call after login / on app bootstrap when a valid token exists.
export function connectSocket() {
  const s = getSocket();
  // refresh the token in case it changed since the socket was created
  s.auth = { token: localStorage.getItem(TOKEN_KEY) };
  if (!s.connected) s.connect();
  return s;
}

// Call on logout so the server drops this admin's connection immediately.
export function disconnectSocket() {
  if (socket?.connected) socket.disconnect();
}
