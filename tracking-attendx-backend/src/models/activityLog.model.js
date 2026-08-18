const mongoose = require("mongoose");

// Ek single activity event — desktop/Flutter agent batch me bhejta hai
// (POST /api/activity/logs), hum unhe yahan individual documents ke
// roop me save karte hain taaki baad me easily query/aggregate ho sakein
// (per-app usage chart, raw timeline, etc.)
const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    type: {
      type: String,
      enum: ["app_switch", "idle_start", "idle_end", "heartbeat"],
      required: true,
    },

    appName: { type: String, trim: true },
    windowTitle: { type: String, trim: true },

    startedAt: { type: Date },
    endedAt: { type: Date },
    durationSeconds: { type: Number, default: 0 },
    idleSeconds: { type: Number, default: 0 },

    // Event kab record hua client-side — agar client na bheje to
    // startedAt (ya server time) fallback ban jaata hai.
    at: { type: Date, required: true },

    // YYYY-MM-DD (IST date) — isi se "day-wise" queries (app-usage,
    // raw logs by date) fast aur simple rehti hain, alag se timezone
    // conversion baar-baar nahi karni padti.
    date: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

// Same user + same date pe baar-baar query hoti hai (app-usage, logs) —
// compound index isko fast banata hai.
activityLogSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
