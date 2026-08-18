const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const isAdmin = require("../middleware/isAdmin.middleware");
const {
  getAllAttendance,
  getUserAttendanceHistory,
  getSessionDetails,
} = require("../controllers/admin/attendanceAdmin.controller");

router.use(protect, isAdmin);

router.get("/", getAllAttendance);
router.get("/:userId/history", getUserAttendanceHistory);
router.get("/session/:id", getSessionDetails);

module.exports = router;
