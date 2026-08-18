const dayjs = require("dayjs");
const ActivityLog = require("../../models/activityLog.model");
const IdempotencyKey = require("../../models/idempotencyKey.model");
const { toIST } = require("../../utils/istTime.util");

const VALID_TYPES = ["app_switch", "idle_start", "idle_end", "heartbeat"];

function dateStrOf(d) {
  return dayjs(d).format("YYYY-MM-DD");
}

// POST /api/activity/logs
// Body: { logs: [ { type, appName, windowTitle, startedAt, endedAt,
//                    durationSeconds, idleSeconds, at } ] }
// Optional header: Idempotency-Key — retry-safe batch upload.
exports.uploadActivityLogs = async (req, res) => {
  try {
    const userId = req.user.id;
    const { logs } = req.body;

    if (!Array.isArray(logs) || logs.length === 0) {
      return res.status(400).json({ success: false, msg: "logs must be a non-empty array" });
    }

    // Idempotency-Key diya gaya hai to pehle check karo ki ye batch
    // pehle already process ho chuka hai kya (retry case). Agar haan,
    // to dobara insert kiye bina seedha success bhej do.
    const idempotencyKey = req.headers["idempotency-key"];
    if (idempotencyKey) {
      try {
        await IdempotencyKey.create({ key: idempotencyKey, user: userId, insertedCount: logs.length });
      } catch (err) {
        if (err.code === 11000) {
          return res.status(200).json({
            success: true,
            msg: "Already processed (idempotent replay)",
            data: { inserted: 0, duplicate: true },
          });
        }
        throw err;
      }
    }

    // Har log entry validate karke DB document shape me convert karte hain.
    const docs = [];
    for (const log of logs) {
      if (!VALID_TYPES.includes(log.type)) {
        return res.status(400).json({
          success: false,
          msg: `type must be one of: ${VALID_TYPES.join(", ")}`,
        });
      }

      const at = log.at ? new Date(log.at) : log.startedAt ? new Date(log.startedAt) : new Date();

      docs.push({
        user: userId,
        type: log.type,
        appName: log.appName || "",
        windowTitle: log.windowTitle || "",
        startedAt: log.startedAt ? new Date(log.startedAt) : undefined,
        endedAt: log.endedAt ? new Date(log.endedAt) : undefined,
        durationSeconds: Number(log.durationSeconds) || 0,
        idleSeconds: Number(log.idleSeconds) || 0,
        at,
        date: dateStrOf(at),
      });
    }

    const inserted = await ActivityLog.insertMany(docs);

    return res.status(201).json({
      success: true,
      msg: "Activity logs uploaded successfully",
      data: { inserted: inserted.length },
    });
  } catch (error) {
    console.error("UPLOAD ACTIVITY LOGS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/activity/app-usage?date=YYYY-MM-DD
// Per-app total usage duration — for the Activity screen's bar chart.
//
// IMPORTANT: hum client ke bheje "durationSeconds" pe trust nahi karte
// (agent usually app-switch hote hi event log kar deta hai, jab tak
// dusra switch na ho tab tak usko pata hi nahi hota duration kitna
// hoga — isliye wo hamesha 0 bhejta hai). Iske bajaye hum khud consecutive
// events ke "at" timestamps ke beech ka gap nikaal ke duration calculate
// karte hain — ye hamesha sahi rehta hai, Flutter side kuch bheje ya na
// bheje.
exports.getAppUsage = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = req.query.date || dayjs().format("YYYY-MM-DD");

    const logs = await ActivityLog.find({ user: userId, date })
      .sort({ at: 1 })
      .select("type appName at");

    const usageMap = {};

    for (let i = 0; i < logs.length - 1; i++) {
      const current = logs[i];
      const next = logs[i + 1];

      // Sirf "app_switch" event se shuru hone wala gap hi kisi app ka
      // active usage time maana jaata hai. idle_start/idle_end/heartbeat
      // sirf timeline ke boundary markers hain, khud koi app usage
      // represent nahi karte.
      if (current.type !== "app_switch" || !current.appName) continue;

      const seconds = Math.max(0, Math.round((next.at - current.at) / 1000));
      usageMap[current.appName] = (usageMap[current.appName] || 0) + seconds;
    }

    const data = Object.entries(usageMap)
      .map(([appName, totalSeconds]) => ({ appName, totalSeconds }))
      .sort((a, b) => b.totalSeconds - a.totalSeconds);

    return res.status(200).json({ success: true, date, data });
  } catch (error) {
    console.error("GET APP USAGE ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/activity/logs?date=YYYY-MM-DD
// Raw timeline entries for a given day.
exports.getActivityLogsByDate = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = req.query.date || dayjs().format("YYYY-MM-DD");

    const logs = await ActivityLog.find({ user: userId, date }).sort({ at: 1 });

    const data = logs.map((l) => {
      const obj = l.toObject();
      obj.atIST = toIST(obj.at);
      obj.startedAtIST = toIST(obj.startedAt);
      obj.endedAtIST = toIST(obj.endedAt);
      return obj;
    });

    return res.status(200).json({ success: true, date, count: data.length, data });
  } catch (error) {
    console.error("GET ACTIVITY LOGS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
