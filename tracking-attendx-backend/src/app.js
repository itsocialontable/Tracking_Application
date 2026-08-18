const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const adminAuthRoutes = require("./routes/adminAuth.routes");
const userManagementRoutes = require("./routes/userManagement.routes");
const userAuthRoutes = require("./routes/userAuth.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const adminAttendanceRoutes = require("./routes/adminAttendance.routes");
const activityRoutes = require("./routes/activity.routes");
const settingsRoutes = require("./routes/settings.routes");
const syncRoutes = require("./routes/sync.routes");

const app = express();

// Admin website aur User app dono alag origins (URLs) se aa sakte
// hain, isliye ek single FRONTEND_URL kaafi nahi hai — FRONTEND_URL
// me comma-separated multiple URLs diye ja sakte hain (.env dekho).
// http://localhost:5173 (Vite dev server) hamesha allow rakha hai
// taaki local frontend development me CORS block na ho.
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (!allowedOrigins.includes("http://localhost:5173")) {
  allowedOrigins.push("http://localhost:5173");
}

app.use(
  cors({
    origin: function (origin, callback) {
      // origin undefined hota hai jab request browser se nahi (jaise
      // Postman/server-to-server) aati hai — usko allow rehne dete hain.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS: " + origin));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ success: true, msg: "Attendance backend is running" });
});

app.use("/api/admin", adminAuthRoutes);
app.use("/api/admin/users", userManagementRoutes);
app.use("/api/admin/attendance", adminAttendanceRoutes);
app.use("/api/auth", userAuthRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/sync", syncRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, msg: "Route not found" });
});

// Global error handler (safety net)
app.use((err, req, res, next) => {
  console.error("UNHANDLED ERROR:", err);
  res.status(500).json({ success: false, msg: "Internal server error" });
});

module.exports = app;
