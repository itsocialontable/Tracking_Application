const dayjs = require("dayjs");
const Attendance = require("../../models/attendance.model");
const uploadToCloudinary = require("../../utils/uploadToCloudinary.util");
const { cleanupTempFile } = require("../../utils/cleanupTempFiles.util");
const { attachISTTimes, toIST } = require("../../utils/istTime.util");
const { getIO } = require("../../config/socket");

function todayStr() {
  return dayjs().format("YYYY-MM-DD");
}

// POST /api/attendance/checkin
exports.checkIn = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    const existing = await Attendance.findOne({ user: userId, date, status: "checked_in" });
    if (existing) {
      return res.status(409).json({
        success: false,
        msg: "You are already checked in today",
        data: attachISTTimes(existing),
      });
    }

    const attendance = await Attendance.create({
      user: userId,
      date,
      checkInAt: new Date(),
      status: "checked_in",
    });

    // Admin dashboard ko turant pata chal jaaye ki ye user ab online/
    // checked-in hai — koi refresh/polling ki zaroorat nahi.
    getIO()
      .to("admins")
      .emit("attendance:checkin", { userId, attendanceId: attendance._id, checkInAt: attendance.checkInAt });

    return res.status(201).json({
      success: true,
      msg: "Checked in successfully. Screen monitoring has started.",
      data: attachISTTimes(attendance),
    });
  } catch (error) {
    console.error("CHECK-IN ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/attendance/checkout
exports.checkOut = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    const attendance = await Attendance.findOne({ user: userId, date, status: "checked_in" });
    if (!attendance) {
      return res.status(400).json({ success: false, msg: "You are not currently checked in" });
    }

    const openBreak = attendance.breaks.find((b) => !b.endedAt);
    if (openBreak) {
      return res.status(400).json({
        success: false,
        msg: "You are currently on a break. Please end your break before checking out.",
      });
    }

    const checkOutAt = new Date();
    const workingMinutes = Math.round((checkOutAt - attendance.checkInAt) / 60000);

    attendance.checkOutAt = checkOutAt;
    attendance.workingMinutes = workingMinutes;
    attendance.status = "checked_out";
    await attendance.save();

    const hours = Math.floor(workingMinutes / 60);
    const minutes = workingMinutes % 60;

    getIO()
      .to("admins")
      .emit("attendance:checkout", { userId, attendanceId: attendance._id, checkOutAt: attendance.checkOutAt });

    return res.status(200).json({
      success: true,
      msg: `Checked out successfully. Total working time: ${hours}h ${minutes}m. Screen monitoring has stopped.`,
      data: attachISTTimes(attendance),
    });
  } catch (error) {
    console.error("CHECK-OUT ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/attendance/breakstart
// User sirf tabhi break start kar sakta hai jab wo abhi "checked_in"
// ho, aur pehle se koi break already open na ho (double-start rokne
// ke liye).
exports.breakStart = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    const attendance = await Attendance.findOne({ user: userId, date, status: "checked_in" });
    if (!attendance) {
      return res.status(400).json({ success: false, msg: "You must be checked in to start a break" });
    }

    const openBreak = attendance.breaks.find((b) => !b.endedAt);
    if (openBreak) {
      return res.status(409).json({ success: false, msg: "You are already on a break" });
    }

    attendance.breaks.push({ startedAt: new Date() });
    await attendance.save();

    return res.status(201).json({
      success: true,
      msg: "Break started",
      data: attachISTTimes(attendance),
    });
  } catch (error) {
    console.error("BREAK START ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/attendance/breakend
// Sabse latest open break (endedAt null) ko close karta hai aur
// uski duration calculate karta hai.
exports.breakEnd = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    const attendance = await Attendance.findOne({ user: userId, date, status: "checked_in" });
    if (!attendance) {
      return res.status(400).json({ success: false, msg: "You must be checked in to end a break" });
    }

    const openBreak = attendance.breaks.find((b) => !b.endedAt);
    if (!openBreak) {
      return res.status(400).json({ success: false, msg: "You are not currently on a break" });
    }

    const endedAt = new Date();
    openBreak.endedAt = endedAt;
    openBreak.durationMinutes = Math.round((endedAt - openBreak.startedAt) / 60000);
    await attendance.save();

    return res.status(200).json({
      success: true,
      msg: `Break ended. Duration: ${openBreak.durationMinutes} minute(s).`,
      data: attachISTTimes(attendance),
    });
  } catch (error) {
    console.error("BREAK END ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/attendance/today
// Aaj ka current status — checked in hai ya nahi, kab se, etc.
exports.getMyTodayStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    const attendance = await Attendance.findOne({ user: userId, date }).select(
      "-screenshots" // list halka rakho, screenshots alag endpoint se milenge
    );

    return res.status(200).json({
      success: true,
      data: attendance ? attachISTTimes(attendance) : null,
    });
  } catch (error) {
    console.error("GET TODAY STATUS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// POST /api/attendance/screenshot
// multipart/form-data, field name: "screenshot"
// Sirf tabhi accept hota hai jab user abhi "checked_in" ho — isse
// accidental ya galat-session uploads rukte hain.
exports.uploadScreenshot = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = todayStr();

    if (!req.file) {
      return res.status(400).json({ success: false, msg: "screenshot file is required" });
    }

    const attendance = await Attendance.findOne({ user: userId, date, status: "checked_in" });
    if (!attendance) {
      cleanupTempFile(req.file.path);
      return res.status(400).json({
        success: false,
        msg: "You must be checked in to upload a screenshot",
      });
    }

    // const result = await uploadToCloudinary(req.file.path, req.file.mimetype, "attendance/screenshots");
 const result = await uploadToCloudinary(req.file.path, req.file.mimetype, "track-attendx/screenshots");

    const takenAt = new Date();
    attendance.screenshots.push({
      url: result.secure_url,
      publicId: result.public_id,
      takenAt,
    });
    await attendance.save();

    // Yahi asli real-time cheez hai — jaise hi screenshot Cloudinary
    // par upload ho kar DB me save hota hai, admins room me connected
    // saare admin dashboards ko turant push kar dete hain. Admin side
    // ko refresh/poll nahi karna padta, socket khud UI update kar dega.
    getIO().to("admins").emit("screenshot:new", {
      userId,
      attendanceId: attendance._id,
      url: result.secure_url,
      takenAt,
      takenAtIST: toIST(takenAt),
    });

    return res.status(201).json({
      success: true,
      msg: "Screenshot uploaded successfully",
      data: { url: result.secure_url, takenAt, takenAtIST: toIST(takenAt) },
    });
  } catch (error) {
    if (req.file) cleanupTempFile(req.file.path);
    console.error("UPLOAD SCREENSHOT ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/attendance/history?from=YYYY-MM-DD&to=YYYY-MM-DD
// Logged-in user ki apni attendance history (screenshots
// ke bina — halka response; details ke liye getSessionDetails use karo)
exports.getMyHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { from, to } = req.query;

    const query = { user: userId };
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = from;
      if (to) query.date.$lte = to;
    }

    const records = await Attendance.find(query)
      .select("-screenshots")
      .sort({ date: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: records.map(attachISTTimes),
    });
  } catch (error) {
    console.error("GET MY HISTORY ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/attendance/session/:id
// Ek specific din/session ki poori detail — screenshots ke
// saath. User sirf apna hi session dekh sakta hai (admin
// version alag controller me hai, jo kisi ka bhi dekh sakta hai).
exports.getMySessionDetails = async (req, res) => {
  try {
    const attendance = await Attendance.findOne({ _id: req.params.id, user: req.user.id });
    if (!attendance) {
      return res.status(404).json({ success: false, msg: "Attendance session not found" });
    }

    return res.status(200).json({ success: true, data: attachISTTimes(attendance) });
  } catch (error) {
    console.error("GET MY SESSION DETAILS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
