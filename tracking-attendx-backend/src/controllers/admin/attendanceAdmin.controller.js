const Attendance = require("../../models/attendance.model");
const User = require("../../models/user.model");
const { attachISTTimes } = require("../../utils/istTime.util");

// GET /api/admin/attendance?date=YYYY-MM-DD&department=&userId=
// Admin ke liye ek overview — kisi bhi din, kisi bhi department/user
// ke saath filter kiya ja sakta hai. Default: aaj ka din.
exports.getAllAttendance = async (req, res) => {
  try {
    const dayjs = require("dayjs");
    const { date, department, userId } = req.query;

    const query = { date: date || dayjs().format("YYYY-MM-DD") };
    if (userId) query.user = userId;

    let records = await Attendance.find(query)
      .select("-screenshots")
      .populate("user", "name email department")
      .sort({ checkInAt: -1 });

    if (department) {
      records = records.filter(r => r.user && r.user.department === department);
    }

    return res.status(200).json({ success: true, count: records.length, data: records.map(attachISTTimes) });
  } catch (error) {
    console.error("ADMIN GET ALL ATTENDANCE ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/admin/attendance/:userId/history?from=&to=
exports.getUserAttendanceHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { from, to } = req.query;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, msg: "User not found" });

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
      user: { id: user._id, name: user.name, email: user.email, department: user.department },
      count: records.length,
      data: records.map(attachISTTimes),
    });
  } catch (error) {
    console.error("ADMIN GET USER HISTORY ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};

// GET /api/admin/attendance/session/:id
// Ek particular session ki poori detail — screenshots ke
// saath, kisi bhi user ki (admin ke liye koi restriction nahi).
exports.getSessionDetails = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id).populate(
      "user",
      "name email department"
    );

    if (!attendance) {
      return res.status(404).json({ success: false, msg: "Attendance session not found" });
    }

    return res.status(200).json({ success: true, data: attachISTTimes(attendance) });
  } catch (error) {
    console.error("ADMIN GET SESSION DETAILS ERROR:", error);
    return res.status(500).json({ success: false, msg: error.message });
  }
};
