const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

// Module-level variable — ek hi baar io banega server start hote waqt,
// uske baad har controller isi instance ko getIO() se use karega.
// (Express me alag-alag files me "app" ko jaise import karte ho, socket
// ke liye bhi wahi pattern hai — bas yaha module-level singleton se.)
let io = null;

/**
 * server.js se ek hi baar call hota hai (http server ke saath).
 * Isme 2 kaam ho rahe hain:
 *   1. Har naye socket connection ko JWT se authenticate karna — same
 *      token jo REST API ke liye use hota hai (login pe milta hai),
 *      taaki koi bhi random client hamare sockets se judd na sake.
 *   2. Connection ko uske role ke hisaab se ek "room" me daalna:
 *        - admin  -> "admins" room
 *        - user   -> "user:<userId>" room (future me kaam aa sakta hai,
 *                    jaise "aapko admin ne message bheja" type features)
 */
function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: (process.env.FRONTEND_URL || "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean)
        .concat(["http://localhost:5173"]),
      credentials: true,
    },
  });

  // Middleware-jaisa hi hota hai — har connection attempt yaha se
  // guzarta hai pehle "connection" event fire hone se.
  io.use((socket, next) => {
    try {
      // Frontend token ko socket.io ke `auth` option me bhejega:
      //   io(URL, { auth: { token: "Bearer <jwt>" } })
      const raw = socket.handshake.auth?.token || "";
      const token = raw.startsWith("Bearer ") ? raw.split(" ")[1] : raw;

      if (!token) return next(new Error("No token provided"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: decoded.id, role: decoded.role };
      next();
    } catch (err) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const { id, role } = socket.user;

    if (role === "admin") {
      // Sabhi admins isi ek room me — attendance.controller.js jab
      // bhi checkin/checkout/screenshot event emit karega, seedha
      // "admins" room me broadcast hoga, jitne bhi admin dashboard
      // tab open kiye baithe hain sabko mil jaayega real-time.
      socket.join("admins");
      console.log(`🟢 Admin connected via socket: ${id}`);
    } else {
      // Har user ka apna room — abhi directly use nahi ho raha, lekin
      // aage "admin se live message/nudge" jaisa feature chahiye to
      // isi room pe emit kar sakte ho: io.to(`user:${id}`).emit(...)
      socket.join(`user:${id}`);
      console.log(`🟢 User connected via socket: ${id}`);
    }

    socket.on("disconnect", () => {
      console.log(`🔴 Socket disconnected: ${id} (${role})`);
    });
  });

  return io;
}

/**
 * Controllers me isko call karke io.to("admins").emit(...) karte hain.
 * initSocket() se pehle call hua to error throw karega — isse bug
 * jaldi pakda jaata hai (silent fail nahi hota).
 */
function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized. Call initSocket(server) first in server.js");
  }
  return io;
}

module.exports = { initSocket, getIO };
