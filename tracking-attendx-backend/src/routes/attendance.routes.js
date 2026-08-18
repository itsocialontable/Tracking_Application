const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");
const {
  checkIn,
  checkOut,
  breakStart,
  breakEnd,
  getMyTodayStatus,
  uploadScreenshot,
  getMyHistory,
  getMySessionDetails,
} = require("../controllers/attendance/attendance.controller");

router.use(protect); // saari routes ke liye login zaroori hai

router.post("/checkin", checkIn);
router.post("/checkout", checkOut);
router.post("/breakstart", breakStart);
router.post("/breakend", breakEnd);
router.get("/today", getMyTodayStatus); // aaj ka status — checked in hai ya nahi
router.post("/screenshot", upload.single("screenshot"), uploadScreenshot);
router.get("/history", getMyHistory);
router.get("/session/:id", getMySessionDetails);

module.exports = router;
